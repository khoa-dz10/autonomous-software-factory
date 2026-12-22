"""ASF M3 profile contracts and sandboxed verification."""
import ast
import hashlib
import json
from pathlib import Path
import sys
import subprocess
import tempfile
import zipapp
import zipfile

# Python -I deliberately removes its script directory. Only the trusted
# worker's own directory is restored for the two application modules.
sys.path.insert(0, str(Path(__file__).resolve().parent))
from asf_calculator import extract, validate as validate_calculator, WRAPPER as CALCULATOR_WRAPPER, CASES as CALCULATOR_CASES, require
from asf_sandbox import Sandbox
from asf_report import verify_report, validate_analysis, validate_presentation, report_contract

CONVERTER_WRAPPER = '''
if __name__ == "__main__":
    import sys
    try:
        if len(sys.argv) != 3: raise ValueError("usage: temperature VALUE C|F")
        print(convert(float(sys.argv[1]), sys.argv[2]))
    except ValueError as exc:
        print(str(exc) or type(exc).__name__, file=sys.stderr)
        sys.exit(2)
'''
TEXT_WRAPPER = '''
if __name__ == "__main__":
    import sys
    sys.stdout.reconfigure(encoding="utf-8")
    sys.stderr.reconfigure(encoding="utf-8")
    try:
        if len(sys.argv) != 3: raise ValueError("usage: text TEXT upper|lower|strip|title")
        print(transform(sys.argv[1], sys.argv[2]))
    except ValueError as exc:
        print(str(exc) or type(exc).__name__, file=sys.stderr)
        sys.exit(2)
'''

def common_validation(code, function_name, arguments, names, allowed):
    require(len(code) <= 65536, "Generated code too large")
    tree = ast.parse(code)
    require(len(tree.body) == 1 and type(tree.body[0]) is ast.FunctionDef, "Expected one function")
    function = tree.body[0]
    require(function.name == function_name and not function.decorator_list
            and function.returns is None and not getattr(function, "type_params", None),
            "Invalid function declaration")
    signature = ast.parse(f"def {function_name}({', '.join(arguments)}): pass").body[0].args
    require(ast.dump(function.args) == ast.dump(signature), "Invalid function arguments")
    basic = (ast.Module, ast.FunctionDef, ast.arguments, ast.arg, ast.If, ast.Compare, ast.Eq,
             ast.NotEq, ast.Name, ast.Load, ast.Constant, ast.Return, ast.Raise, ast.Call,
             ast.BoolOp, ast.And, ast.Or, ast.In, ast.NotIn, ast.Tuple)
    for node in ast.walk(tree):
        require(type(node) in basic + allowed, "Disallowed syntax: " + type(node).__name__)
        if isinstance(node, ast.FunctionDef):
            require(node is function, "Nested functions are disallowed")
        if isinstance(node, ast.Name):
            require(node.id in names, "Disallowed name")
        if isinstance(node, ast.Constant):
            require(type(node.value) in (str, int, float) and len(str(node.value)) <= 200, "Disallowed constant")
        if isinstance(node, ast.Raise):
            require(node.cause is None and (isinstance(node.exc, ast.Call) and isinstance(node.exc.func, ast.Name)
                    and node.exc.func.id == "ValueError" or isinstance(node.exc, ast.Name) and node.exc.id == "ValueError"),
                    "Disallowed raise")
        if isinstance(node, ast.Tuple):
            require(len(node.elts) <= 8 and all(isinstance(item, ast.Constant) and isinstance(item.value, str) for item in node.elts), "Disallowed tuple")
    return tree

def error_call(node):
    return (isinstance(node.func, ast.Name) and node.func.id == "ValueError"
            and not node.keywords and len(node.args) <= 1
            and all(isinstance(arg, ast.Constant) and isinstance(arg.value, str) for arg in node.args))

def numeric_expression(node):
    if isinstance(node, ast.Name):
        return node.id == "value"
    if isinstance(node, ast.Constant):
        return type(node.value) in (int, float) and abs(node.value) <= 1e6
    if isinstance(node, ast.UnaryOp):
        return isinstance(node.op, (ast.UAdd, ast.USub)) and numeric_expression(node.operand)
    if isinstance(node, ast.BinOp):
        return numeric_expression(node.left) and numeric_expression(node.right)
    return False

def validate_converter(code):
    tree = common_validation(code, "convert", ("value", "unit"), {"value", "unit", "ValueError", "round"},
                             (ast.BinOp, ast.Add, ast.Sub, ast.Mult, ast.Div, ast.UnaryOp, ast.UAdd, ast.USub, ast.Attribute))
    for node in ast.walk(tree):
        if isinstance(node, (ast.BinOp, ast.UnaryOp)):
            require(numeric_expression(node), "Disallowed arithmetic operands")
        if isinstance(node, ast.Attribute):
            require(isinstance(node.value, ast.Name) and node.value.id == "unit" and node.attr in {"upper","lower"}, "Disallowed unit attribute")
        if isinstance(node, ast.Call):
            normalized = isinstance(node.func, ast.Attribute) and not node.args and not node.keywords
            rounded = (isinstance(node.func, ast.Name) and node.func.id == "round" and not node.keywords
                       and len(node.args) == 2 and numeric_expression(node.args[0])
                       and isinstance(node.args[1], ast.Constant) and type(node.args[1].value) is int
                       and 0 <= node.args[1].value <= 6)
            require(error_call(node) or rounded or normalized, "Disallowed function call")
    return tree

def validate_text(code):
    tree = common_validation(code, "transform", ("text", "mode"), {"text", "mode", "ValueError"}, (ast.Attribute,))
    for node in ast.walk(tree):
        if isinstance(node, ast.Attribute):
            require(isinstance(node.value, ast.Name) and
                    (node.value.id == "text" and node.attr in {"upper", "lower", "strip", "title"}
                     or node.value.id == "mode" and node.attr in {"upper","lower"}), "Disallowed attribute")
        if isinstance(node, ast.Call):
            method = isinstance(node.func, ast.Attribute) and not node.args and not node.keywords
            require(error_call(node) or method, "Disallowed function call")
    return tree

def cases(rows):
    return tuple((tuple(args), expected, status) for args, expected, status in rows)

PROFILES = {
    "calculator": {
        "validator": validate_calculator, "wrapper": CALCULATOR_WRAPPER, "filename": "calculator",
        "cases": cases(((a, op, b), expected, status) for a, op, b, expected, status in CALCULATOR_CASES),
        "independent": (("12", "*", "8"), "96.0", 0),
    },
    "temperature": {
        "validator": validate_converter, "wrapper": CONVERTER_WRAPPER, "filename": "temperature",
        "cases": cases([
            (("0","C"),"32.0",0), (("100","C"),"212.0",0), (("-40","C"),"-40.0",0),
            (("32","F"),"0.0",0), (("212","F"),"100.0",0), (("1","K"),"",2)]),
        "independent": (("68","F"),"20.0",0),
    },
    "text": {
        "validator": validate_text, "wrapper": TEXT_WRAPPER, "filename": "text-tool",
        "cases": cases([
            (("Hello World","upper"),"HELLO WORLD",0), (("HELLO","lower"),"hello",0),
            (("  padded  ","strip"),"padded",0), (("hello world","title"),"Hello World",0),
            (("Đông","upper"),"ĐÔNG",0), (("hello","other"),"",2)]),
        "independent": (("Mixed Case","lower"),"mixed case",0),
    },
}

def run_cases(sandbox, program, checks):
    results = []
    for args, expected, status in checks:
        try:
            outcome = sandbox.run(program, args, timeout=5)
            actual = outcome.stdout.removesuffix("\n")
            passed = outcome.returncode == status and actual == expected
            if status:
                passed = passed and bool(outcome.stderr.strip())
            results.append({"args": args, "expected": expected, "exit": outcome.returncode,
                            "stdout": outcome.stdout, "stderr": outcome.stderr, "passed": passed})
        except subprocess.TimeoutExpired:
            results.append({"args": args, "expected": expected, "passed": False, "error": "timeout"})
    return results

def verify(directory, profile_name):
    profile = PROFILES[profile_name]
    try:
        source = extract((directory / "candidate.txt").read_bytes())
        profile["validator"](source)
    except (ValueError, SyntaxError, TypeError, OverflowError, RecursionError) as error:
        return {"status": "rejected", "reason": str(error), "profile": profile_name}
    with (directory / "generated.py").open("xb") as output:
        output.write(source)
    program = directory / (profile["filename"] + ".py")
    with program.open("xb") as output:
        output.write(source + b"\n" + profile["wrapper"].encode("utf-8"))
    # Keep the archive in a staging directory until sandbox cleanup succeeds.
    with tempfile.TemporaryDirectory(prefix="package-", dir=directory) as temporary:
        root = Path(temporary)
        archive = root / (profile["filename"] + ".pyz")
        with Sandbox(directory) as sandbox:
            isolation = sandbox.probe()
            tests = run_cases(sandbox, sandbox.stage(program), profile["cases"])
            result = {"profile": profile_name, "sandbox": isolation, "tests": tests, "status": "failed"}
            if all(test["passed"] for test in tests):
                content = root / "source"
                content.mkdir()
                (content / "__main__.py").write_bytes(program.read_bytes())
                zipapp.create_archive(content, archive, compressed=True)
                packaged = run_cases(sandbox, sandbox.stage(archive),profile["cases"] + (profile["independent"],))
                result["package_tests"] = packaged
                result["status"] = "package_failed"
                if all(test["passed"] for test in packaged):
                    result["status"] = "accepted"
            result["sandbox"]["verified_processes"] = sandbox.launches
        result["sandbox"]["profile_cleanup"] = sandbox.cleanup_ok
        if result["status"] == "accepted":
            destination = directory / archive.name
            if destination.exists():
                raise FileExistsError(destination)
            archive.rename(destination)
            result.update(artifact=destination.name,sha256=hashlib.sha256(destination.read_bytes()).hexdigest(),
                          source_sha256=hashlib.sha256(source).hexdigest())
    return result

def inspect_package(directory, profile_name):
    """Validate the package identity, member digests, entrypoint and generated code."""
    manifest = json.loads((directory / "manifest.json").read_text(encoding="utf-8"))
    require(manifest["profile"] == profile_name, "Manifest profile mismatch")
    is_report = profile_name == "csv-report"
    filename = "csv-report.pyz" if is_report else PROFILES[profile_name]["filename"] + ".pyz"
    require(manifest["artifact"] == filename, "Manifest artifact mismatch")
    package = directory / filename
    require(package.stat().st_size <= 1024 * 1024, "Archive exceeds 1 MiB")
    digest = hashlib.sha256(package.read_bytes()).hexdigest()
    require(digest == manifest["sha256"], "Archive SHA-256 mismatch")
    expected_names = {"__main__.py", "analysis.py", "presentation.py"} if is_report else {"__main__.py"}
    with zipfile.ZipFile(package) as archive:
        entries = archive.infolist()
        require(len(entries) == len(expected_names) and {entry.filename for entry in entries} == expected_names,
                "Unexpected archive members")
        require(all(entry.file_size <= 65536 and not entry.flag_bits & 1 for entry in entries),
                "Invalid archive member size or encryption")
        content = {entry.filename: archive.read(entry) for entry in entries}
    if is_report:
        spec = manifest.get("report_spec")
        contract = report_contract(spec)
        require(content["__main__.py"] == contract["cli"].encode("utf-8"), "Trusted report CLI mismatch")
        require(hashlib.sha256(content["__main__.py"]).hexdigest() == manifest["files"]["report.py"],
                "Report CLI hash mismatch")
        for name in ("analysis","presentation"):
            source = content[name + ".py"]
            require(hashlib.sha256(source).hexdigest() == manifest["files"][name + ".py"],
                    "Module hash mismatch")
            if name == "analysis":
                validate_analysis(source)
            else:
                validate_presentation(source,contract["decimals"])
        checks = contract["qualification"]
    else:
        profile = PROFILES[profile_name]
        suffix = b"\n" + profile["wrapper"].encode("utf-8")
        require(content["__main__.py"].endswith(suffix), "Trusted CLI wrapper mismatch")
        source = content["__main__.py"][:-len(suffix)]
        require(hashlib.sha256(source).hexdigest() == manifest["source_sha256"], "Generated source hash mismatch")
        profile["validator"](source)
        extra = {
            "calculator": (("21", "*", "4"), "84.0", 0),
            "temperature": (("104", "F"), "40.0", 0),
            "text": (("Đà Nẵng", "upper"), "ĐÀ NẴNG", 0),
        }[profile_name]
        checks = profile["cases"] + (profile["independent"], extra)
    return manifest, package, digest, expected_names, checks, contract if is_report else None


def verify_package(directory, profile_name):
    """Requalify the exact accepted archive before publication or activation."""
    try:
        manifest, package, digest, expected_names, checks, contract = inspect_package(directory, profile_name)
    except (ValueError, KeyError, TypeError, SyntaxError, OSError, zipfile.BadZipFile, RuntimeError) as error:
        return {"profile": profile_name, "status": "rejected", "reason": str(error)}
    filename = manifest["artifact"]
    is_report = profile_name == "csv-report"
    spec = manifest.get("report_spec")

    with Sandbox(directory) as sandbox:
        isolation = sandbox.probe()
        staged = sandbox.stage(package)
        require(hashlib.sha256(staged.read_bytes()).hexdigest() == digest, "Staged archive hash mismatch")
        if is_report:
            fixtures = directory / "qualification-fixtures"
            fixtures.mkdir()
            for name, text in contract["fixtures"].items():
                path = fixtures / name
                path.write_text(text, encoding="utf-8", newline="\n")
                sandbox.stage(path)
        checks_result = run_cases(sandbox, staged, checks)
        isolation["verified_processes"] = sandbox.launches
    isolation["profile_cleanup"] = sandbox.cleanup_ok
    result = {
        "profile": profile_name, "status": "accepted" if all(test["passed"] for test in checks_result) else "failed",
        "artifact": filename, "sha256": digest, "sandbox": isolation, "package_tests": checks_result,
        "archive_members": sorted(expected_names),
    }
    if is_report and spec is not None:
        result["report_spec"] = spec
    return result


def preview_package(directory, profile_name):
    """Run one user-supplied input against the exact published, verified package."""
    manifest, package, digest, _, _, _ = inspect_package(directory, profile_name)
    request = json.loads((directory / "request.json").read_text(encoding="utf-8"))
    require(request["profile"] == profile_name, "Preview profile mismatch")
    with Sandbox(directory) as sandbox:
        isolation = sandbox.probe()
        staged = sandbox.stage(package)
        require(hashlib.sha256(staged.read_bytes()).hexdigest() == digest, "Staged archive hash mismatch")
        if profile_name == "csv-report":
            with (directory / "preview-input.csv").open("x", encoding="utf-8", newline="") as stream:
                stream.write(request["csv"])
            arguments = [sandbox.stage(directory / "preview-input.csv").name]
        elif profile_name == "calculator":
            arguments = [request["left"], request["operator"], request["right"]]
        elif profile_name == "temperature":
            arguments = [request["value"], request["unit"]]
        else:
            arguments = [request["text"], request["mode"]]
        outcome = sandbox.run(staged, arguments, timeout=5)
        isolation["verified_processes"] = sandbox.launches
    isolation["profile_cleanup"] = sandbox.cleanup_ok
    require(len(outcome.stdout.encode("utf-8")) <= 16384 and len(outcome.stderr.encode("utf-8")) <= 16384,
            "Preview output exceeds 16 KiB")
    return {"status": "completed" if outcome.returncode == 0 else "application_error",
            "profile": profile_name, "artifact": manifest["artifact"], "sha256": digest,
            "exit": outcome.returncode, "stdout": outcome.stdout, "stderr": outcome.stderr,
            "sandbox": isolation}


if __name__ == "__main__":
    if len(sys.argv) == 4 and sys.argv[1] == "--preview-package" and sys.argv[2] in (*PROFILES, "csv-report"):
        result = preview_package(Path(sys.argv[3]).resolve(strict=True), sys.argv[2])
    elif len(sys.argv) == 4 and sys.argv[1] == "--verify-package" and sys.argv[2] in (*PROFILES, "csv-report"):
        result = verify_package(Path(sys.argv[3]).resolve(strict=True), sys.argv[2])
    elif len(sys.argv) == 3 and sys.argv[1] in (*PROFILES, "csv-report"):
        directory = Path(sys.argv[2]).resolve(strict=True)
        result = verify_report(directory, run_cases) if sys.argv[1]=='csv-report' else verify(directory, sys.argv[1])
    else:
        raise SystemExit("Usage: asf_profiles.py [--verify-package] PROFILE DIRECTORY")
    print(json.dumps(result, ensure_ascii=True))
