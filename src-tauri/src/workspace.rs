//! Runtime workspaces are independent of the bundled application and source tree.
use std::{ffi::OsString, fs, io, path::{Component, Path, PathBuf}};

const MARKER: &str = "asf-workspace.json";
const MARKER_CONTENT: &[u8] = b"{\"schema\":1,\"kind\":\"asf-workspace\"}\n";
const FOLDERS: [&str; 6] = ["Projects", "Models", "Tools", "Skills", "Knowledge", "Releases"];

fn error(e: impl std::fmt::Display) -> String {
    e.to_string()
}

fn checked_dir(parent: &Path, name: &str, create: bool) -> Result<PathBuf, String> {
    let path = parent.join(name);
    if create {
        match fs::create_dir(&path) {
            Ok(()) => {},
            Err(e) if e.kind() == io::ErrorKind::AlreadyExists => {},
            Err(e) => return Err(error(e)),
        }
    }
    let metadata = fs::symlink_metadata(&path).map_err(error)?;
    if !metadata.is_dir() || metadata.file_type().is_symlink() || path.canonicalize().map_err(error)? != path {
        return Err(format!("Invalid workspace directory: {name}"));
    }
    Ok(path)
}

fn checked_file(path: &Path) -> Result<(), String> {
    let metadata = fs::symlink_metadata(path).map_err(error)?;
    if !metadata.is_file() || metadata.file_type().is_symlink() || path.canonicalize().map_err(error)? != path {
        return Err("Invalid workspace file".into());
    }
    Ok(())
}

fn absolute(root: &Path) -> Result<(), String> {
    if !root.is_absolute() || root.components().any(|part| matches!(part, Component::ParentDir | Component::CurDir)) {
        return Err("Workspace must be an absolute path without relative components".into());
    }
    Ok(())
}

pub(super) fn resolve(root: PathBuf) -> Result<PathBuf, String> {
    absolute(&root)?;
    let root = root.canonicalize().map_err(error)?;
    let projects = checked_dir(&root, "Projects", false)?;
    let studio = checked_dir(&projects, "Studio", false)?;
    checked_file(&studio.join("studio.sqlite3"))?;
    Ok(root)
}

/// Initialize only a new/empty directory or an interrupted ASF initialization.
/// Existing project databases are opened without rewriting the workspace.
pub(super) fn prepare(root: PathBuf) -> Result<PathBuf, String> {
    absolute(&root)?;
    if root.join("Projects/Studio/studio.sqlite3").exists() {
        return resolve(root);
    }
    fs::create_dir_all(&root).map_err(error)?;
    let root = root.canonicalize().map_err(error)?;
    let marker = root.join(MARKER);
    match fs::symlink_metadata(&marker) {
        Ok(_) => {
            checked_file(&marker)?;
            if fs::read(&marker).map_err(error)? != MARKER_CONTENT {
                return Err("Unrecognized workspace marker".into());
            }
            // A previous interrupted initialization may have created only the
            // directories belonging to the initial layout.
            for entry in fs::read_dir(&root).map_err(error)? {
                let entry = entry.map_err(error)?;
                let name = entry.file_name();
                if name != MARKER && !FOLDERS.iter().any(|folder| name == *folder) {
                    return Err("Incomplete workspace contains unrelated files".into());
                }
            }
        }
        Err(e) if e.kind() == io::ErrorKind::NotFound => {
            if fs::read_dir(&root).map_err(error)?.next().is_some() {
                return Err("New workspace must be an empty directory".into());
            }
            use std::io::Write;
            let mut file = fs::OpenOptions::new().write(true).create_new(true).open(&marker).map_err(error)?;
            file.write_all(MARKER_CONTENT).and_then(|_| file.sync_all()).map_err(error)?;
        }
        Err(e) => return Err(error(e)),
    }
    for name in FOLDERS {
        checked_dir(&root, name, true)?;
    }
    let projects = checked_dir(&root, "Projects", false)?;
    let studio = checked_dir(&projects, "Studio", true)?;
    let database = studio.join("studio.sqlite3");
    // Do not open a symlink or an unrelated file as a new database.
    match fs::symlink_metadata(&database) {
        Ok(_) => checked_file(&database)?,
        Err(e) if e.kind() == io::ErrorKind::NotFound => {
            if fs::read_dir(&studio).map_err(error)?.next().is_some() {
                return Err("Incomplete Studio directory contains unrelated files".into());
            }
            fs::OpenOptions::new().write(true).create_new(true).open(&database).map_err(error)?;
        }
        Err(e) => return Err(error(e)),
    }
    super::connect(&database)?;
    resolve(root)
}

pub(super) fn cli_workspace(args: impl IntoIterator<Item=OsString>) -> Result<Option<PathBuf>, String> {
    let mut args = args.into_iter();
    let Some(option) = args.next() else { return Ok(None); };
    if option != "--workspace" {
        return Err("Usage: studio.exe [--workspace ABSOLUTE_PATH]".into());
    }
    let path = args.next().ok_or("Missing --workspace path")?;
    if args.next().is_some() {
        return Err("Usage: studio.exe [--workspace ABSOLUTE_PATH]".into());
    }
    Ok(Some(path.into()))
}

pub(super) fn select(
    cli: Option<PathBuf>, configured: Option<PathBuf>, legacy: &Path, app_data: &Path,
) -> Result<PathBuf, String> {
    if let Some(root) = cli.or(configured) {
        return prepare(root);
    }
    if legacy.join("Projects/Studio/studio.sqlite3").exists() {
        return resolve(legacy.to_path_buf());
    }
    prepare(app_data.join("Workspace"))
}

#[cfg(test)]
mod tests {
    use super::*;
    fn temp(name: &str) -> PathBuf {
        std::env::temp_dir().join(format!("asf-m7-{name}-{}-{}",std::process::id(),
            std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).unwrap().as_nanos()))
    }
    #[test]
    fn prepare_new_and_reopen_without_source() {
        let root=temp("workspace");
        assert!(resolve(root.clone()).is_err());
        let resolved=prepare(root.clone()).unwrap();
        assert!(resolved.join("Projects/Studio/studio.sqlite3").is_file());
        assert!(!resolved.join("Projects/Studio/src-tauri").exists());
        let db=resolved.join("Projects/Studio/studio.sqlite3");
        super::super::create_at(&db,"Example".into(),"A calculator".into()).unwrap();
        let reopen=prepare(root.clone()).unwrap();
        assert_eq!(resolved,reopen);
        assert_eq!(super::super::list_at(&db).unwrap().len(),1);
        fs::remove_dir_all(&root).unwrap();
    }
    #[test]
    fn protect_unrelated_directory_and_resume_initialization() {
        let foreign=temp("foreign");
        fs::create_dir(&foreign).unwrap();
        fs::write(foreign.join("keep.txt"),b"keep").unwrap();
        assert!(prepare(foreign.clone()).is_err());
        assert_eq!(fs::read(foreign.join("keep.txt")).unwrap(),b"keep");
        assert!(!foreign.join(MARKER).exists());
        fs::remove_dir_all(&foreign).unwrap();
        let pending=temp("pending");
        fs::create_dir(&pending).unwrap();
        fs::write(pending.join(MARKER),MARKER_CONTENT).unwrap();
        fs::create_dir(pending.join("Projects")).unwrap();
        assert!(prepare(pending.clone()).is_ok());
        fs::remove_dir_all(&pending).unwrap();
    }
    #[test]
    fn workspace_selection_prefers_explicit_and_rejects_relative() {
        let explicit=temp("explicit");
        let configured=temp("configured");
        let legacy=temp("legacy");
        let app_data=temp("data");
        let result=select(Some(explicit.clone()),Some(configured.clone()),&legacy,&app_data).unwrap();
        assert_eq!(result,explicit.canonicalize().unwrap());
        assert!(!configured.exists() && !app_data.exists());
        assert!(prepare("relative".into()).is_err());
        let fallback=select(None,None,&legacy,&app_data).unwrap();
        assert_eq!(fallback,app_data.join("Workspace").canonicalize().unwrap());
        assert_eq!(cli_workspace(["--workspace".into(), explicit.clone().into_os_string()]).unwrap(),Some(explicit.clone()));
        assert!(cli_workspace(["--workspace".into()]).is_err());
        fs::remove_dir_all(&explicit).unwrap();
        fs::remove_dir_all(&app_data).unwrap();
    }
}
