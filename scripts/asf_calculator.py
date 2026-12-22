"""Trusted calculator profile for the ASF engine.

Accepts only a restricted function, executes six fixed tests, and publishes a
zipapp only after the packaged program also passes. No model-provided commands
or arbitrary imports are accepted.
"""
import ast
import hashlib
import json
import os
import re
import subprocess
import sys
import tempfile
import zipapp
from pathlib import Path

WRAPPER = '''
if __name__ == "__main__":
    import sys
    try:
        if len(sys.argv) != 4: raise ValueError("usage: calculator A OP B")
        print(calculate(float(sys.argv[1]), sys.argv[2], float(sys.argv[3])))
    except (ValueError, ZeroDivisionError) as exc:
        print(str(exc) or type(exc).__name__, file=sys.stderr)
        sys.exit(2)
'''

CASES = (
    ("17", "+", "26", "43.0", 0),
    ("10", "-", "3", "7.0", 0),
    ("6", "*", "7", "42.0", 0),
    ("20", "/", "4", "5.0", 0),
    ("5", "/", "0", "", 2),
    ("5", "%", "2", "", 2),
)

def require(condition, reason):
    if not condition:
        raise ValueError(reason)

def extract(raw):
    require(len(raw) <= 65536, "Model output too large")
    source = raw.decode("utf-8", errors="strict").replace("\r\n", "\n").strip()
    if "```" in source:
        # A unique, explicitly delimited Python block is the only code retained.
        # Explanatory prose outside that block never enters the execution path.
        count = source.count("```")
        if count == 1:
            # Some local models stop after a complete function without closing
            # the leading fence. No surrounding prose or second block is allowed.
            leading = re.match(r"^```python[ \t]*\n", source)
            require(leading is not None, "Unexpected unterminated code fence")
            source = source[leading.end():].strip()
        else:
            require(count == 2, "Ambiguous code fences")
            block = re.search(r"(?ms)^```python[ \t]*\n(.*?)\n```[ \t]*(?=\n|$)", source)
            require(block is not None, "Unexpected code fence")
            source = block.group(1).strip()
    return source.encode("utf-8")

def validate(code):
    require(len(code) <= 65536, "Generated code too large")
    tree = ast.parse(code)
    require(len(tree.body) == 1 and type(tree.body[0]) is ast.FunctionDef, "Expected one function")
    function = tree.body[0]
    require(function.name == "calculate" and not function.decorator_list
            and function.returns is None and not getattr(function, "type_params", None),
            "Invalid function declaration")
    expected_args = ast.parse("def calculate(a, op, b): pass").body[0].args
    require(ast.dump(function.args) == ast.dump(expected_args), "Invalid function arguments")
    allowed = (ast.Module, ast.FunctionDef, ast.arguments, ast.arg, ast.If, ast.Compare,
               ast.Name, ast.Load, ast.Constant, ast.Eq, ast.NotEq, ast.Return,
               ast.BinOp, ast.Add, ast.Sub, ast.Mult, ast.Div, ast.Raise, ast.Call,
               ast.BoolOp, ast.And, ast.Or, ast.Tuple, ast.In, ast.NotIn)
    for node in ast.walk(tree):
        require(type(node) in allowed, "Disallowed syntax: " + type(node).__name__)
        if isinstance(node, ast.FunctionDef):
            require(node is function, "Nested functions are disallowed")
        if isinstance(node, ast.Name):
            require(node.id in ("a", "b", "op", "ZeroDivisionError", "ValueError"), "Disallowed name")
        if isinstance(node, ast.Constant):
            require(type(node.value) in (str, int, float) and len(str(node.value)) <= 200,
                    "Disallowed constant")
        if isinstance(node, ast.Call):
            require(isinstance(node.func, ast.Name)
                    and node.func.id in ("ZeroDivisionError", "ValueError")
                    and not node.keywords and len(node.args) <= 1
                    and all(isinstance(arg, ast.Constant) and isinstance(arg.value, str) for arg in node.args),
                    "Disallowed function call")
        if isinstance(node, ast.BinOp):
            require(all(isinstance(arg, ast.Name) and arg.id in ("a", "b")
                        for arg in (node.left, node.right)), "Disallowed arithmetic operands")
        if isinstance(node, ast.Tuple):
            require(len(node.elts) <= 8 and all(isinstance(item, ast.Constant) and item.value in ("+","-","*","/") for item in node.elts),
                    "Disallowed tuple")
        if isinstance(node, ast.Raise):
            require(node.cause is None and (isinstance(node.exc, ast.Call) or
                    isinstance(node.exc, ast.Name) and node.exc.id in ("ZeroDivisionError","ValueError")), "Disallowed raise")
    return tree

def isolated_env():
    names = {"SYSTEMROOT", "WINDIR", "TEMP", "TMP", "SYSTEMDRIVE"}
    return {name: value for name, value in os.environ.items() if name.upper() in names}

def run_cases(program, cases=CASES):
    results = []
    for a, op, b, expected, exit_code in cases:
        try:
            child = subprocess.run([sys.executable, "-I", "-S", "-B", str(program), a, op, b],
                                   cwd=program.parent, env=isolated_env(), capture_output=True,
                                   text=True, timeout=5)
            passed = child.returncode == exit_code and child.stdout.strip() == expected
            if exit_code:
                passed = passed and bool(child.stderr.strip())
            results.append({"args": [a, op, b], "expected": expected, "exit": child.returncode,
                            "stdout": child.stdout, "stderr": child.stderr, "passed": passed})
        except subprocess.TimeoutExpired:
            results.append({"args": [a, op, b], "expected": expected, "passed": False, "error": "timeout"})
    return results

def verify(directory):
    try:
        candidate = extract((directory / "candidate.txt").read_bytes())
        validate(candidate)
    except (ValueError, SyntaxError, TypeError, OverflowError, RecursionError) as error:
        return {"status": "rejected", "reason": str(error)}
    # Exclusive writes avoid overwriting previous evidence on retries.
    with (directory / "generated.py").open("xb") as output:
        output.write(candidate)
    program = directory / "calculator.py"
    with program.open("xb") as output:
        output.write(candidate + b"\n" + WRAPPER.encode())
    checks = run_cases(program)
    if not all(check["passed"] for check in checks):
        return {"status": "failed", "tests": checks}
    # Stage the archive in its own directory until the package passes.
    with tempfile.TemporaryDirectory(prefix="package-", dir=directory) as temporary:
        root = Path(temporary)
        source = root / "source"
        source.mkdir()
        (source / "__main__.py").write_bytes(program.read_bytes())
        archive = root / "calculator.pyz"
        zipapp.create_archive(source, archive, compressed=True)
        packaged = run_cases(archive, CASES + (("12", "*", "8", "96.0", 0),))
        if not all(check["passed"] for check in packaged):
            return {"status": "package_failed", "tests": checks, "package_tests": packaged}
        destination = directory / "calculator.pyz"
        if destination.exists():
            raise FileExistsError(destination)
        archive.rename(destination)
    return {"status": "accepted", "tests": checks, "package_tests": packaged,
            "artifact": "calculator.pyz", "sha256": hashlib.sha256(destination.read_bytes()).hexdigest(),
            "source_sha256": hashlib.sha256(candidate).hexdigest()}

if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit("Usage: asf_calculator.py ATTEMPT_DIRECTORY")
    root = Path(sys.argv[1]).resolve(strict=True)
    result = verify(root)
    print(json.dumps(result, ensure_ascii=True))
