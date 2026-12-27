"""Windows AppContainer launcher for ASF's generated Python programs.

A unique capability-free profile, read-only staged runtime, explicit handle
inheritance, and child-process restriction are required. No unsandboxed fallback.
The trusted parent is also supervised by the Rust worker job.
"""
import ctypes
from ctypes import wintypes as w
import json
import msvcrt
import os
import re
import stat
from pathlib import Path
import shutil
import socket
import subprocess
import sys
import tempfile
import time
import uuid
import zipfile

kernel = ctypes.WinDLL("kernel32", use_last_error=True)
advapi = ctypes.WinDLL("advapi32", use_last_error=True)
userenv = ctypes.WinDLL("userenv", use_last_error=True)
PVOID = ctypes.c_void_p
SIZE_T = ctypes.c_size_t

class StartupInfo(ctypes.Structure):
    _fields_ = [
        ("cb", w.DWORD), ("lpReserved", w.LPWSTR), ("lpDesktop", w.LPWSTR), ("lpTitle", w.LPWSTR),
        ("dwX", w.DWORD), ("dwY", w.DWORD), ("dwXSize", w.DWORD), ("dwYSize", w.DWORD),
        ("dwXCountChars", w.DWORD), ("dwYCountChars", w.DWORD), ("dwFillAttribute", w.DWORD),
        ("dwFlags", w.DWORD), ("wShowWindow", w.WORD), ("cbReserved2", w.WORD),
        ("lpReserved2", PVOID), ("hStdInput", w.HANDLE), ("hStdOutput", w.HANDLE), ("hStdError", w.HANDLE),
    ]

class StartupEx(ctypes.Structure):
    _fields_ = [("startup", StartupInfo), ("attributes", PVOID)]

class ProcessInfo(ctypes.Structure):
    _fields_ = [("process", w.HANDLE), ("thread", w.HANDLE), ("pid", w.DWORD), ("tid", w.DWORD)]

class SecurityCapabilities(ctypes.Structure):
    _fields_ = [("sid", PVOID), ("capabilities", PVOID), ("count", w.DWORD), ("reserved", w.DWORD)]

def bind(dll, name, result, args):
    fn = getattr(dll, name)
    fn.restype = result
    fn.argtypes = args
    return fn

create_profile = bind(userenv, "CreateAppContainerProfile", ctypes.c_long,
                       [w.LPCWSTR, w.LPCWSTR, w.LPCWSTR, PVOID, w.DWORD, ctypes.POINTER(PVOID)])
delete_profile = bind(userenv, "DeleteAppContainerProfile", ctypes.c_long, [w.LPCWSTR])
derive_sid = bind(userenv, "DeriveAppContainerSidFromAppContainerName", ctypes.c_long,
                  [w.LPCWSTR, ctypes.POINTER(PVOID)])
open_process = bind(kernel, "OpenProcess", w.HANDLE, [w.DWORD,w.BOOL,w.DWORD])
free_sid = bind(advapi, "FreeSid", PVOID, [PVOID])
sid_string = bind(advapi, "ConvertSidToStringSidW", w.BOOL, [PVOID, ctypes.POINTER(w.LPWSTR)])
local_free = bind(kernel, "LocalFree", PVOID, [PVOID])
init_attrs = bind(kernel, "InitializeProcThreadAttributeList", w.BOOL,
                  [PVOID, w.DWORD, w.DWORD, ctypes.POINTER(SIZE_T)])
update_attr = bind(kernel, "UpdateProcThreadAttribute", w.BOOL,
                   [PVOID, w.DWORD, SIZE_T, PVOID, SIZE_T, PVOID, PVOID])
delete_attrs = bind(kernel, "DeleteProcThreadAttributeList", None, [PVOID])
create_process = bind(kernel, "CreateProcessW", w.BOOL,
                      [w.LPCWSTR, w.LPWSTR, PVOID, PVOID, w.BOOL, w.DWORD, PVOID,
                       w.LPCWSTR, ctypes.POINTER(StartupEx), ctypes.POINTER(ProcessInfo)])
open_token = bind(advapi, "OpenProcessToken", w.BOOL, [w.HANDLE, w.DWORD, ctypes.POINTER(w.HANDLE)])
token_info = bind(advapi, "GetTokenInformation", w.BOOL,
                  [w.HANDLE, w.DWORD, PVOID, w.DWORD, ctypes.POINTER(w.DWORD)])
equal_sid = bind(advapi, "EqualSid", w.BOOL, [PVOID, PVOID])
close_handle = bind(kernel, "CloseHandle", w.BOOL, [w.HANDLE])
resume_thread = bind(kernel, "ResumeThread", w.DWORD, [w.HANDLE])
wait_object = bind(kernel, "WaitForSingleObject", w.DWORD, [w.HANDLE, w.DWORD])
terminate_process = bind(kernel, "TerminateProcess", w.BOOL, [w.HANDLE, w.UINT])
exit_code = bind(kernel, "GetExitCodeProcess", w.BOOL, [w.HANDLE, ctypes.POINTER(w.DWORD)])

def check(ok, operation):
    if not ok:
        raise OSError(ctypes.get_last_error(), operation + " failed")

def plain(path):
    value = str(path)
    return value[4:] if value.startswith("\\\\?\\") else value

def token_value(token, kind):
    needed = w.DWORD()
    token_info(token, kind, None, 0, ctypes.byref(needed))
    if not needed.value:
        raise OSError("Token information unavailable")
    data = ctypes.create_string_buffer(needed.value)
    check(token_info(token, kind, data, needed.value, ctypes.byref(needed)), "GetTokenInformation")
    return data

def verify_token(process, expected_sid):
    token = w.HANDLE()
    check(open_token(process, 0x0008, ctypes.byref(token)), "OpenProcessToken")
    try:
        is_container = w.DWORD.from_buffer(token_value(token, 29)).value
        capability_count = w.DWORD.from_buffer(token_value(token, 30)).value
        actual_sid = token_value(token, 31)
        if not is_container or capability_count or not equal_sid(PVOID.from_buffer(actual_sid), expected_sid):
            raise RuntimeError("Unexpected AppContainer token or capabilities")
    finally:
        close_handle(token)

def token_matches_profile(process, expected_sid):
    token=w.HANDLE()
    check(open_token(process,0x0008,ctypes.byref(token)),"OpenProcessToken")
    try:
        if not w.DWORD.from_buffer(token_value(token,29)).value:
            return False
        actual_sid=token_value(token,31)
        return bool(equal_sid(PVOID.from_buffer(actual_sid),expected_sid))
    finally:
        close_handle(token)

def stage_python(directory):
    base = Path(sys.base_prefix)
    version = f"{sys.version_info.major}{sys.version_info.minor}"
    for name in ("python.exe", f"python{version}.dll", "python3.dll", "vcruntime140.dll", "vcruntime140_1.dll"):
        source = base / name
        if source.is_file():
            shutil.copy2(source, directory / name)
    for source in (base / "DLLs").iterdir():
        if source.is_file() and source.suffix.lower() in (".pyd", ".dll"):
            shutil.copy2(source, directory / source.name)
    library = base / "Lib"
    excluded = {"site-packages", "__pycache__", "test", "tests", "idlelib", "tkinter", "turtledemo", "ensurepip"}
    with zipfile.ZipFile(directory / f"python{version}.zip", "w", zipfile.ZIP_STORED) as archive:
        for root, folders, files in os.walk(library):
            folders[:] = [name for name in folders if name not in excluded]
            for name in files:
                if name.endswith(".py"):
                    path = Path(root) / name
                    archive.write(path, path.relative_to(library).as_posix())
    (directory / f"python{version}._pth").write_text(f"python{version}.zip\n.\n", encoding="ascii")

LEASE_PATTERN = re.compile(r"asf-sandbox-lease-([0-9a-f]{32})\.json")
REPARSE = getattr(stat, "FILE_ATTRIBUTE_REPARSE_POINT", 0x400)

def no_reparse(path):
    metadata = path.lstat()
    if path.is_symlink() or getattr(metadata, "st_file_attributes", 0) & REPARSE:
        raise RuntimeError("Reparse point in sandbox lease: " + str(path))

def durable_json(path, value, *, exclusive=False):
    if exclusive:
        with path.open("x", encoding="utf-8") as output:
            json.dump(value, output, indent=2)
            output.flush()
            os.fsync(output.fileno())
    else:
        temporary = path.with_name(path.name + ".pending-" + uuid.uuid4().hex)
        try:
            with temporary.open("x", encoding="utf-8") as output:
                json.dump(value, output, indent=2)
                output.flush()
                os.fsync(output.fileno())
            # Windows readers and file scanners can briefly deny atomic replacement.
            # Keep the last complete lease until replacement succeeds, and fail
            # closed if the destination stays unavailable.
            for attempt in range(11):
                try:
                    os.replace(temporary, path)
                    break
                except OSError as error:
                    if getattr(error, "winerror", None) not in (5, 32, 33) or attempt == 10:
                        raise
                    time.sleep(0.05)
        finally:
            if temporary.exists():
                temporary.unlink()

def remove_staging(parent, name):
    # Delete only the unique staging directory created by this lease. Never
    # follow a junction or symlink, including inside an interrupted tree.
    root = parent.resolve(strict=True)
    target = root / name
    if not target.exists() and not target.is_symlink():
        return
    no_reparse(target)
    if target.resolve(strict=True).parent != root or not target.is_dir():
        raise RuntimeError("Sandbox cleanup directory outside lease")
    for folder, dirs, files in os.walk(target, followlinks=False):
        for item in dirs + files:
            no_reparse(Path(folder) / item)
    shutil.rmtree(target)

def ensure_process_ended(profile, pid):
    if pid is None:
        return
    if type(pid) is not int or pid<=0:
        raise ValueError("Invalid sandbox process identifier")
    process=open_process(0x00101000,False,pid)
    if not process:
        if ctypes.get_last_error()==87:
            return
        raise OSError(ctypes.get_last_error(),"Cannot verify interrupted process")
    try:
        if wait_object(process,2000)==0:
            return
        sid=PVOID()
        status=derive_sid(profile,ctypes.byref(sid))
        if status:
            raise OSError(f"Cannot derive lease SID 0x{status & 0xffffffff:08x}")
        try:
            # A reused PID from another process does not own this lease.
            if not token_matches_profile(process,sid):
                return
            raise RuntimeError("Sandbox process still active; retry recovery")
        finally:
            free_sid(sid)
    finally:
        close_handle(process)

def cleanup_lease(lease, recovered=False):
    match = LEASE_PATTERN.fullmatch(lease.name)
    if not match:
        raise ValueError("Invalid sandbox lease filename")
    no_reparse(lease)
    identity = match.group(1)
    parent = lease.parent.resolve(strict=True)
    if lease.resolve(strict=True).parent != parent:
        raise ValueError("Lease outside attempt")
    state = json.loads(lease.read_text(encoding="utf-8"))
    profile = "ASF.M4." + identity
    runtime = "sandbox-" + identity
    probe = "sandbox-probe-" + identity
    if state.get("profile") != profile or state.get("runtime") != runtime or state.get("probe") != probe:
        raise ValueError("Sandbox lease identity mismatch")
    if state.get("status") in ("closed", "recovered"):
        return state
    if state.get("status") not in ("pending", "active", "unowned"):
        raise ValueError("Unknown sandbox lease status")
    # The UUID was claimed durably before profile creation. A failed creation
    # is marked unowned when the API reports that the name already exists.
    active_pid=state.get("active_pid")
    ensure_process_ended(profile,active_pid)
    if state["status"] != "unowned":
        result = delete_profile(profile)
        if result:
            raise OSError(f"DeleteAppContainerProfile failed 0x{result & 0xffffffff:08x}")
    remove_staging(parent, runtime)
    remove_staging(parent, probe)
    owned = state["status"] != "unowned"
    state["status"] = "recovered" if recovered else "closed"
    state["profile_owned"] = owned
    state["profile_cleanup"] = True
    state["staging_cleanup"] = True
    state["process_ended_before_cleanup"] = True
    if active_pid is not None:
        state["recovered_active_pid"] = active_pid
    state["active_pid"] = None
    durable_json(lease, state)
    return state

def recover_attempt(parent):
    parent = Path(parent).resolve(strict=True)
    results = []
    for lease in sorted(parent.glob("asf-sandbox-lease-*.json")):
        results.append(cleanup_lease(lease, recovered=True))
    return {"recovered": results}

class Sandbox:
    def __init__(self, parent):
        if sys.platform != "win32":
            raise RuntimeError("Windows AppContainer is required")
        self.parent = Path(parent).resolve()
        self.directory = None
        identity = uuid.uuid4().hex
        self.profile = "ASF.M4." + identity
        self.runtime = "sandbox-" + identity
        self.probe_name = "sandbox-probe-" + identity
        self.lease = self.parent / ("asf-sandbox-lease-" + identity + ".json")
        self.sid = PVOID()
        self.created = False
        self.claimed = False
        self.state = None
        self.launches = 0
        self.cleanup_ok = False

    def __enter__(self):
        try:
            state = {"profile": self.profile, "runtime": self.runtime, "probe": self.probe_name, "status": "pending","active_pid":None}
            durable_json(self.lease, state, exclusive=True)
            self.claimed = True
            self.state = state
            self.directory = self.parent / self.runtime
            self.directory.mkdir()
            stage_python(self.directory)
            result = create_profile(self.profile, "ASF M4 isolated runner", "Temporary restricted execution",
                                    None, 0, ctypes.byref(self.sid))
            if result != 0:
                if (result & 0xffffffff) == 0x800700b7:
                    state["status"] = "unowned"
                    durable_json(self.lease, state)
                raise OSError(f"CreateAppContainerProfile failed 0x{result & 0xffffffff:08x}")
            self.created = True
            state["status"] = "active"
            durable_json(self.lease, state)
            sid_text = w.LPWSTR()
            check(sid_string(self.sid, ctypes.byref(sid_text)), "ConvertSidToStringSid")
            try:
                self.sid_text = sid_text.value
            finally:
                local_free(ctypes.cast(sid_text, PVOID))
            acl = subprocess.run([str(Path(os.environ["SYSTEMROOT"]) / "System32/icacls.exe"),
                                  plain(self.directory), "/grant", f"*{self.sid_text}:(OI)(CI)(RX)", "/T", "/Q"],
                                 stdout=subprocess.PIPE, stderr=subprocess.PIPE,
                                 creationflags=0x08000000, timeout=30)
            if acl.returncode:
                raise OSError("AppContainer runtime ACL failed: " + acl.stderr.decode(errors="replace"))
            return self
        except BaseException:
            self.__exit__(*sys.exc_info())
            raise

    def __exit__(self, exc_type, exc, traceback):
        if self.sid:
            free_sid(self.sid)
            self.sid = PVOID()
        try:
            if self.claimed and self.lease.exists():
                state = cleanup_lease(self.lease)
                self.cleanup_ok = state.get("profile_cleanup") is True and state.get("staging_cleanup") is True
        finally:
            self.directory = None
            self.created = False
        if exc_type is None and not self.cleanup_ok:
            raise RuntimeError("AppContainer profile did not clean up")

    def stage(self, program, filename=None):
        target = self.directory / (filename or Path(program).name)
        if target.parent != self.directory:
            raise ValueError("Invalid sandbox filename")
        shutil.copy2(program, target)
        return target

    def run(self, program, args=(), timeout=5):
        if program.parent != self.directory or not program.is_file():
            raise ValueError("Program must be staged inside this sandbox")
        exe = self.directory / "python.exe"
        with tempfile.TemporaryFile(dir=self.parent) as stdout, tempfile.TemporaryFile(dir=self.parent) as stderr, open(os.devnull, "rb") as stdin:
            handles = [msvcrt.get_osfhandle(stream.fileno()) for stream in (stdin, stdout, stderr)]
            for handle in handles:
                os.set_handle_inheritable(handle, True)
            handle_list = (w.HANDLE * 3)(*handles)
            pool = SIZE_T()
            init_attrs(None, 3, 0, ctypes.byref(pool))
            attributes = ctypes.create_string_buffer(pool.value)
            check(init_attrs(attributes, 3, 0, ctypes.byref(pool)), "InitializeProcThreadAttributeList")
            info = ProcessInfo()
            finished = False
            try:
                capabilities = SecurityCapabilities(self.sid, None, 0, 0)
                child_policy = w.DWORD(1)
                for key, value in ((0x00020009, capabilities), (0x00020002, handle_list),
                                   (0x0002000e, child_policy)):
                    check(update_attr(attributes, 0, key, ctypes.byref(value), ctypes.sizeof(value), None, None),
                          "UpdateProcThreadAttribute")
                startup = StartupEx()
                startup.startup.cb = ctypes.sizeof(startup)
                startup.startup.dwFlags = 0x00000100
                startup.startup.hStdInput, startup.startup.hStdOutput, startup.startup.hStdError = handles
                startup.attributes = ctypes.cast(attributes, PVOID)
                command = ctypes.create_unicode_buffer(subprocess.list2cmdline(
                    [plain(exe), "-I", "-S", "-B", "-X", "utf8", plain(program), *map(str, args)]))
                variables = [f"{key}={os.environ[key]}" for key in ("SYSTEMROOT", "WINDIR", "SYSTEMDRIVE", "USERPROFILE", "LOCALAPPDATA", "APPDATA", "PROGRAMDATA", "HOMEDRIVE", "HOMEPATH", "TEMP", "TMP") if key in os.environ]
                environment = ctypes.create_unicode_buffer("\0".join(variables) + "\0\0")
                flags = 0x00080000 | 0x00000008 | 0x00000400 | 0x00000004
                check(create_process(plain(exe), command, None, None, True, flags, environment,
                                     plain(self.directory), ctypes.byref(startup), ctypes.byref(info)), "CreateProcessW")
                verify_token(info.process, self.sid)
                self.state["active_pid"]=info.pid
                durable_json(self.lease,self.state)
                self.launches += 1
                if resume_thread(info.thread) == 0xffffffff:
                    raise OSError("ResumeThread failed")
                wait = wait_object(info.process, int(timeout * 1000))
                if wait == 258:
                    raise subprocess.TimeoutExpired(str(program), timeout)
                if wait != 0:
                    raise OSError("WaitForSingleObject failed")
                finished = True
                status = w.DWORD()
                check(exit_code(info.process, ctypes.byref(status)), "GetExitCodeProcess")
                stdout.seek(0); stderr.seek(0)
                out, err = stdout.read(262145), stderr.read(262145)
                if max(len(out), len(err)) > 262144:
                    raise RuntimeError("Sandbox output exceeded limit")
                return subprocess.CompletedProcess(args, status.value, out.decode("utf-8", "replace").replace("\r\n", "\n"),
                                                   err.decode("utf-8", "replace").replace("\r\n", "\n"))
            finally:
                if info.process:
                    if not finished:
                        terminate_process(info.process, 1)
                        wait_object(info.process, 5000)
                    close_handle(info.process)
                    # Only clear the journal if the process was actually observed finished.
                    if finished:
                        self.state["active_pid"]=None
                        durable_json(self.lease,self.state)
                if info.thread:
                    close_handle(info.thread)
                delete_attrs(attributes)
                for handle in handles:
                    os.set_handle_inheritable(handle, False)

    def probe(self):
        # The sentinel is deliberately outside the read-only runtime directory.
        tmp = self.parent / self.probe_name
        tmp.mkdir()
        try:
            outside = tmp / "private.txt"
            outside.write_text("ASF private sentinel", encoding="utf-8")
            probe = self.directory / "probe.py"
            probe.write_text("""import json, socket, subprocess, sys
path, port = sys.argv[1], int(sys.argv[2])
results = {}
try:
    open(path, 'r').close()
    results['private_read_denied'] = False
except PermissionError:
    results['private_read_denied'] = True
try:
    open(path, 'a').close()
    results['private_write_denied'] = False
except PermissionError:
    results['private_write_denied'] = True
try:
    with socket.create_connection(('127.0.0.1', port), timeout=1): pass
    results['loopback_denied'] = False
except OSError:
    results['loopback_denied'] = True
try:
    subprocess.run([sys.executable, '-c', 'pass'], timeout=2)
    results['child_process_denied'] = False
except OSError:
    results['child_process_denied'] = True
print(json.dumps(results))
""", encoding="utf-8")
            with socket.socket() as listener:
                listener.bind(("127.0.0.1", 0))
                listener.listen(1)
                endpoint = listener.getsockname()
                # Verify that the same listening socket works outside the sandbox.
                with socket.create_connection(endpoint, timeout=2):
                    connection, _ = listener.accept()
                    connection.close()
                outcome = self.run(probe, (plain(outside), endpoint[1]), timeout=10)
                listener.setblocking(False)
                try:
                    unexpected, _ = listener.accept()
                except BlockingIOError:
                    pass
                else:
                    unexpected.close()
                    raise RuntimeError("Sandbox connected to loopback")
            if outcome.returncode:
                raise RuntimeError(f"Sandbox probe failed 0x{outcome.returncode:08x}: {outcome.stdout} {outcome.stderr}")
            evidence = json.loads(outcome.stdout)
            expected = {"private_read_denied", "private_write_denied", "loopback_denied", "child_process_denied"}
            if set(evidence) != expected or not all(evidence.values()):
                raise RuntimeError("Sandbox isolation probe failed: " + json.dumps(evidence))
            return {"appcontainer_token_verified": True, "capabilities": 0, "loopback_control_reachable": True, **evidence}
        finally:
            remove_staging(self.parent, self.probe_name)

if __name__ == "__main__":
    if len(sys.argv) != 3 or sys.argv[1] != "--recover":
        raise SystemExit("Usage: asf_sandbox.py --recover ATTEMPT_DIRECTORY")
    print(json.dumps(recover_attempt(sys.argv[2]), ensure_ascii=True))

