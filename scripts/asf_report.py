"""Trusted M4 contract for a two-module CSV reporting application."""
import ast
import hashlib
import json
from pathlib import Path
import re
import tempfile
import zipapp

from asf_calculator import extract, require
from asf_sandbox import Sandbox

MODULES = ("analysis", "presentation")
ANALYSIS_TEST = '''
import json, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
from analysis import summarize
try:
    print(json.dumps(list(summarize(json.loads(sys.argv[1]))), separators=(",", ":")))
except ValueError as exc:
    print(str(exc) or "ValueError", file=sys.stderr)
    sys.exit(2)
'''
PRESENTATION_TEST = '''
import json, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
from presentation import render
print(render(*json.loads(sys.argv[1])))
'''
CLI = '''"""CLI for ASF CSV value reports."""
import csv, math, sys
from pathlib import Path

# The trusted entrypoint is the only module permitted to read files.
sys.path.insert(0, str(Path(__file__).parent))
from analysis import summarize
from presentation import render

def read_values(path):
    path = Path(path)
    if path.stat().st_size > 1024 * 1024:
        raise ValueError("CSV exceeds 1 MiB")
    with path.open("r", encoding="utf-8-sig", newline="") as source:
        rows = csv.DictReader(source)
        if rows.fieldnames is None or rows.fieldnames.count("value") != 1:
            raise ValueError("CSV needs one value column")
        values = []
        for row in rows:
            if len(values) >= 10000:
                raise ValueError("CSV exceeds 10000 rows")
            value = float(row["value"])
            if not math.isfinite(value) or abs(value) > 1e9:
                raise ValueError("Value outside supported range")
            values.append(value)
    if not values:
        raise ValueError("CSV contains no values")
    return values

if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    sys.stderr.reconfigure(encoding="utf-8")
    try:
        if len(sys.argv) != 2:
            raise ValueError("usage: csv-report CSV_FILE")
        print(render(*summarize(read_values(sys.argv[1]))))
    except (ValueError, TypeError, OSError) as exc:
        print(str(exc) or type(exc).__name__, file=sys.stderr)
        sys.exit(2)
'''

def validate_module(source, name, args, allowed, names):
    require(len(source)<=65536,"Module too large")
    tree=ast.parse(source)
    require(len(tree.body)==1 and type(tree.body[0]) is ast.FunctionDef,"Expected one function")
    function=tree.body[0]
    require(function.name==name and not function.decorator_list and function.returns is None
            and not getattr(function,"type_params",None),"Invalid function declaration")
    expected=ast.parse(f"def {name}({', '.join(args)}): pass").body[0].args
    require(ast.dump(function.args)==ast.dump(expected),"Invalid function arguments")
    base=(ast.Module,ast.FunctionDef,ast.arguments,ast.arg,ast.Return,ast.Load,ast.Name,ast.Constant)
    for node in ast.walk(tree):
        require(type(node) in base+allowed,"Disallowed module syntax: "+type(node).__name__)
        if isinstance(node,ast.FunctionDef):
            require(node is function,"Nested function denied")
        if isinstance(node,ast.Name):
            require(node.id in names,"Disallowed module name: "+node.id)
        if isinstance(node,ast.Constant):
            require(type(node.value) in (int,float,str) and len(str(node.value))<=250,"Invalid module constant")
    return tree

def validate_analysis(source):
    local={"values","count","total","minimum","maximum","average","mean","n","s","lo","hi","avg","minimum_value","maximum_value"}
    builtins={"len","sum","min","max","ValueError"}
    tree=validate_module(source,"summarize",("values",),
                        (ast.If,ast.UnaryOp,ast.Not,ast.Compare,ast.Eq,ast.NotEq,ast.BinOp,
                         ast.Div,ast.Add,ast.Sub,ast.Mult,ast.Tuple,ast.List,ast.Call,ast.Raise,ast.Assign,ast.Store),
                        local|builtins)
    for node in ast.walk(tree):
        if isinstance(node,ast.Assign):
            require(len(node.targets)==1 and isinstance(node.targets[0],ast.Name)
                    and node.targets[0].id in local-{"values"},"Invalid assignment")
        if isinstance(node,ast.Call):
            require(isinstance(node.func,ast.Name) and node.func.id in builtins and not node.keywords,
                    "Disallowed function call")
            if node.func.id=="ValueError":
                require(len(node.args)<=1 and all(isinstance(arg,ast.Constant) and isinstance(arg.value,str) for arg in node.args),"Invalid exception")
            else:
                require(len(node.args)==1 and isinstance(node.args[0],ast.Name) and node.args[0].id=="values",
                        "Only dataset aggregates permitted")
        if isinstance(node,ast.Raise):
            require(node.cause is None and (isinstance(node.exc,ast.Name) and node.exc.id=="ValueError"
                    or isinstance(node.exc,ast.Call) and isinstance(node.exc.func,ast.Name) and node.exc.func.id=="ValueError"),
                    "Invalid exception")
        if isinstance(node,ast.BinOp):
            require(not any(isinstance(x,ast.Name) and x.id=="values" for x in (node.left,node.right)),
                    "Raw dataset arithmetic denied")
        if isinstance(node,ast.UnaryOp):
            require(isinstance(node.op,ast.Not),"Disallowed unary operator")
    return tree

def validate_presentation(source, decimals=2):
    args=("count","total","minimum","maximum","average")
    tree=validate_module(source,"render",args,(ast.JoinedStr,ast.FormattedValue,ast.BinOp,ast.Add),set(args))
    for node in ast.walk(tree):
        if isinstance(node,ast.FormattedValue):
            require(isinstance(node.value,ast.Name) and node.value.id in args and node.conversion==-1,
                    "Only declared values may be formatted")
            if node.format_spec is not None:
                require(isinstance(node.format_spec,ast.JoinedStr)
                        and len(node.format_spec.values)==1 and isinstance(node.format_spec.values[0],ast.Constant)
                        and node.format_spec.values[0].value in (f".{decimals}f","d"),"Unexpected format specification")
    return tree

VALIDATORS={"analysis":validate_analysis,"presentation":validate_presentation}
UNIT_PROGRAMS={"analysis":ANALYSIS_TEST,"presentation":PRESENTATION_TEST}

def report_text(count,total,minimum,maximum,average,decimals=2):
    return (f"Count: {count}\nTotal: {total:.{decimals}f}\nMin: {minimum:.{decimals}f}"
            f"\nMax: {maximum:.{decimals}f}\nAverage: {average:.{decimals}f}")

def analysis_expect(values):
    return json.dumps([len(values),sum(values),min(values),max(values),sum(values)/len(values)],separators=(",",":"))

ANALYSIS_CASES=tuple(((json.dumps(values),),analysis_expect(values),0) for values in
                     ([1.0,2.0,3.0],[-4.0,4.0],[7.5],[0.0,0.0],[1.25,2.75]))+((("[]",),"",2),)
def presentation_cases(decimals):
    return tuple(((json.dumps(list(values)),),report_text(*values,decimals=decimals),0) for values in
                 ((3,6.0,1.0,3.0,2.0),(2,0.0,-4.0,4.0,0.0),(1,7.5,7.5,7.5,7.5),(2,4.0,1.25,2.75,2.0)))

PRESENTATION_CASES=presentation_cases(2)
UNIT_CASES={"analysis":ANALYSIS_CASES,"presentation":PRESENTATION_CASES}
FIXTURES={
    "basic.csv":"value\n1\n2\n3\n",
    "negative.csv":"value\n-4\n4\n",
    "single.csv":"value\n7.5\n",
    "decimal.csv":"label,value\na,1.25\nb,2.75\n",
    "empty.csv":"value\n",
    "invalid.csv":"value\nhello\n",
    "missing.csv":"other\n1\n",
    "nonfinite.csv":"value\nNaN\n",
    "sample.csv":"label,value\nAlpha,12\nBeta,18\nGamma,30\n",
}
def integration_cases(decimals):
    return (
        (("basic.csv",),report_text(3,6,1,3,2,decimals),0),
        (("negative.csv",),report_text(2,0,-4,4,0,decimals),0),
        (("single.csv",),report_text(1,7.5,7.5,7.5,7.5,decimals),0),
        (("decimal.csv",),report_text(2,4,1.25,2.75,2,decimals),0),
        (("empty.csv",),"",2),(("invalid.csv",),"",2),(("missing.csv",),"",2),(("nonfinite.csv",),"",2),
    )

INTEGRATION_CASES=integration_cases(2)
INDEPENDENT=(("sample.csv",),report_text(3,60,12,30,20),0)

def validate_report_spec(spec):
    require(type(spec) is dict and set(spec) == {"column", "decimals"}, "Invalid report specification")
    require(type(spec["column"]) is str and re.fullmatch(r"[A-Za-z][A-Za-z0-9_]{0,31}", spec["column"]),
            "Invalid CSV column")
    require(type(spec["decimals"]) is int and 0 <= spec["decimals"] <= 4, "Invalid report precision")
    return spec


def report_contract(spec=None):
    """Derive trusted code and test expectations from a bounded versioned contract."""
    if spec is None:
        column,decimals="value",2
    else:
        validate_report_spec(spec)
        column,decimals=spec["column"],spec["decimals"]
    label="item" if column=="label" else "label"
    other="other" if column=="value" else "value"
    fixtures={}
    for name,content in FIXTURES.items():
        header,body=content.split("\n",1)
        header={"value":column,"label,value":f"{label},{column}","other":other}[header]
        fixtures[name]=header+"\n"+body
    fixtures["qualification.csv"]=f"{label},{column}\nA,120.5\nB,-20.5\nC,40\nD,60\n"
    integration=integration_cases(decimals)
    if spec is not None:
        fixtures["decoy.csv"]=f"{other},{column}\n999,1.2345\n999,2.3456\n"
        fixtures["duplicate.csv"]=f"{column},{column}\n1,2\n"
        integration+=(
            (("decoy.csv",),report_text(2,1.2345+2.3456,1.2345,2.3456,(1.2345+2.3456)/2,decimals),0),
            (("duplicate.csv",),"",2),
        )
    independent=(("sample.csv",),report_text(3,60,12,30,20,decimals),0)
    qualification=(("qualification.csv",),report_text(4,200,-20.5,120.5,50,decimals),0)
    cli=CLI.replace('"value"',json.dumps(column)).replace("CSV needs one value column",f"CSV needs one {column} column")
    return {
        "cli":cli, "fixtures":fixtures, "integration":integration,
        "packaged":integration+(independent,), "qualification":integration+(independent,qualification),
        "presentation":presentation_cases(decimals), "decimals":decimals,
    }


def verify_report(directory, run_cases):
    spec_path=directory/"report-spec.json"
    spec=validate_report_spec(json.loads(spec_path.read_text(encoding="utf-8"))) if spec_path.exists() else None
    contract=report_contract(spec)
    modules={}
    for name in MODULES:
        candidate=directory/f"candidate-{name}.txt"
        try:
            source=extract(candidate.read_bytes())
            if name=="presentation":
                validate_presentation(source,contract["decimals"])
            else:
                validate_analysis(source)
        except (ValueError,SyntaxError,TypeError,OverflowError,RecursionError) as exc:
            modules[name]={"status":"rejected","reason":str(exc)}
            continue
        output=directory/f"{name}.py"
        with output.open("xb") as file:
            file.write(source)
        modules[name]={"status":"validated","sha256":hashlib.sha256(source).hexdigest()}
    result={"profile":"csv-report","modules":modules,"status":"failed"}
    if spec is not None:
        result["report_spec"]=spec
    if not any(item["status"]=="validated" for item in modules.values()):
        result["status"]="rejected"
        return result
    with tempfile.TemporaryDirectory(prefix="package-",dir=directory) as temporary:
        package=Path(temporary)
        archive=package/"csv-report.pyz"
        with Sandbox(directory) as sandbox:
            result["sandbox"]=sandbox.probe()
            for name in MODULES:
                if modules[name]["status"]!="validated": continue
                sandbox.stage(directory/f"{name}.py")
                unit_program=directory/f"unit-{name}.py"
                unit_program.write_text(UNIT_PROGRAMS[name],encoding="utf-8")
                checks=contract["presentation"] if name=="presentation" else ANALYSIS_CASES
                tests=run_cases(sandbox,sandbox.stage(unit_program),checks)
                modules[name].update(tests=tests,status="accepted" if all(t["passed"] for t in tests) else "failed")
            if all(item["status"]=="accepted" for item in modules.values()):
                fixtures=directory/"fixtures"
                fixtures.mkdir()
                for name,content in contract["fixtures"].items():
                    path=fixtures/name
                    path.write_text(content,encoding="utf-8",newline="\n")
                    sandbox.stage(path)
                wrapper=directory/"report.py"
                wrapper.write_text(contract["cli"],encoding="utf-8",newline="\n")
                tests=run_cases(sandbox,sandbox.stage(wrapper),contract["integration"])
                result.update(tests=tests,status="integration_failed")
                if all(t["passed"] for t in tests):
                    content=package/"source"
                    content.mkdir()
                    (content/"__main__.py").write_bytes(wrapper.read_bytes())
                    for name in MODULES:
                        (content/f"{name}.py").write_bytes((directory/f"{name}.py").read_bytes())
                    zipapp.create_archive(content,archive,compressed=True)
                    packaged=run_cases(sandbox,sandbox.stage(archive),contract["packaged"])
                    result.update(package_tests=packaged,status="package_failed")
                    if all(t["passed"] for t in packaged):
                        result["status"]="accepted"
            result["sandbox"]["verified_processes"]=sandbox.launches
        result["sandbox"]["profile_cleanup"]=sandbox.cleanup_ok
        if result["status"]=="accepted":
            destination=directory/archive.name
            if destination.exists(): raise FileExistsError(destination)
            archive.rename(destination)
            result.update(artifact=destination.name,sha256=hashlib.sha256(destination.read_bytes()).hexdigest(),
                          files={name:hashlib.sha256((directory/name).read_bytes()).hexdigest()
                                 for name in ("analysis.py","presentation.py","report.py")})
    return result
