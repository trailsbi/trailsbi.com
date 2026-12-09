"""Captures what TrailsBI Scan, Diff and Lineage really print, for the live panels on the site.

Builds the same projects as the changelog screenshots (specs/changelog-images/nextp.py) from
Microsoft's Store Sales sample: a Diff pair with a few changes (a column renamed, a measure rewritten,
one removed and one added), and a Scan copy with a few of each thing Scan looks for, planted where people
really leave them: three made-up secrets of different kinds and tables typed into queries. None of the planted values is a real credential. Runs the tool from
the trailsbi repo next to this one and writes tests/fixtures/live-output.json, which
tests/live-panels.test.mjs checks the panel lines in src/_data/live.json against. Lineage runs on
Microsoft's Competitive Marketing Analysis sample as it is (../Reports/Competitive Marketing Analysis);
the page it writes is kept as src/samples/live/cma-lineage.html.

    py -3 tools/live-output.py [path to Store Sales Sample.zip]
    py -3 tools/live-output.py --lineage-only    (Lineage alone, merged into the existing output)
"""

import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import zipfile
from pathlib import Path

SITE = Path(__file__).resolve().parent.parent
TOOL = SITE.parent / "trailsbi" / "src"
ARGS = [a for a in sys.argv[1:] if not a.startswith("--")]
ZIP = Path(ARGS[0]) if ARGS else SITE.parent / "Reports" / "Store Sales Sample.zip"
CMA = SITE.parent / "Reports" / "Competitive Marketing Analysis"
OUT = SITE / "tests" / "fixtures" / "live-output.json"
REPORTS = SITE / "src" / "samples" / "live"


def run(root: Path, work: Path, *args) -> str:
    env = {**os.environ, "PYTHONPATH": str(TOOL), "TRAILSBI_HISTORY": "off", "PYTHONIOENCODING": "utf-8", "PYTHONDONTWRITEBYTECODE": "1"}
    r = subprocess.run([sys.executable, "-m", "trailsbi", *map(str, args)], env=env, cwd=work,
                       capture_output=True, text=True, encoding="utf-8")
    if r.returncode != 0:
        raise SystemExit(f"trailsbi {args[0]} failed ({r.returncode}):\n{r.stderr}")
    # The temporary folder is not part of what a reader would see: show the project names alone.
    return r.stdout.replace(str(root) + os.sep, "").replace(str(root), "")


def _parameter(name: str, value: str, n: int) -> str:
    return (f'expression {name} = "{value}" meta [IsParameterQuery=true, Type="Text", IsParameterQueryRequired=true]\n'
            f"\tlineageTag: 6c0e4f7e-1b0a-4d7e-9a51-3f1d2c8b7a{n:02}\n")


def _table(name: str, n: int, *code: str) -> str:
    quoted = f"'{name}'" if " " in name else name
    body = "".join(f"\t\t\t\t    {c}\n" for c in code)
    return (f"table {quoted}\n\tlineageTag: 6c0e4f7e-1b0a-4d7e-9a51-3f1d2c8b7b{n:02}\n\n"
            f"\tcolumn Region\n\t\tdataType: string\n\t\tlineageTag: 6c0e4f7e-1b0a-4d7e-9a51-3f1d2c8b7c{n:02}\n"
            f"\t\tsummarizeBy: none\n\t\tsourceColumn: Region\n\n"
            f"\tpartition {quoted} = m\n\t\tmode: import\n\t\tsource =\n\t\t\t\tlet\n{body}\t\t\t\tin\n\t\t\t\t    Result\n")


# A few of each thing Scan looks for, in the places people leave them. The secrets are made up, one
# of each kind: a password in a connection string, a key in an address, a token in a web call.
EXPRESSIONS = _parameter("SalesApi", "https://api.contoso-retail.example/v2/sales?api_key=3f9c2b7e41d84a6f9e2c", 2)
TABLES = {
    "Targets": _table(
        "Targets", 1,
        'Source = Json.Document(Web.Contents("https://api.contoso-retail.example/v2/targets", '
        '[Headers=[Authorization="Bearer eyJhbGciOiJIUzI1NiJ9.ZXhhbXBsZTE.c2lnbmF0dXJlMg"]])),',
        "Result = Table.FromRecords(Source)",
    ),
    "Region Managers": _table(
        "Region Managers", 2,
        'Result = #table(type table [Region = text, Manager = text, Phone = text], '
        '{{"North", "Dana Example", "555-0101"}, {"South", "Lee Example", "555-0102"}})',
    ),
    "Holidays": _table(
        "Holidays", 3,
        'Result = Table.FromRows({{"2024-12-25", "Christmas Day"}, {"2025-01-01", "New Year\'s Day"}}, {"Date", "Holiday"})',
    ),
    "Price Bands": (
        "table 'Price Bands'\n\tlineageTag: 6c0e4f7e-1b0a-4d7e-9a51-3f1d2c8b7b04\n\n"
        "\tcolumn Band\n\t\tdataType: string\n\t\tlineageTag: 6c0e4f7e-1b0a-4d7e-9a51-3f1d2c8b7c04\n"
        "\t\tsummarizeBy: none\n\t\tsourceColumn: [Band]\n\n"
        "\tpartition 'Price Bands' = calculated\n\t\tmode: import\n"
        '\t\tsource = DATATABLE("Band", STRING, "From", INTEGER, {{"Low", 0}, {"Mid", 20}, {"High", 50}})\n'
    ),
}


def plant(project: Path) -> None:
    f = next(project.rglob("tables/District.tmdl"))
    f.write_text(f.read_text(encoding="utf-8").replace('"RetailBIDW", [', '"RetailBIDW;User ID=report;Password=Example-Only-1", [', 1), encoding="utf-8")
    model = next(project.glob("*.SemanticModel")) / "definition"
    (model / "expressions.tmdl").write_text(EXPRESSIONS, encoding="utf-8")
    for name, text in TABLES.items():
        (model / "tables" / f"{name}.tmdl").write_text(text, encoding="utf-8")


def lineage(version: str) -> None:
    """TrailsBI Lineage on the Competitive Marketing Analysis sample, merged into the existing output."""
    with tempfile.TemporaryDirectory(prefix="trailsbi-live-") as tmp:
        work = Path(tmp)
        shutil.copytree(CMA, work / CMA.name, ignore=shutil.ignore_patterns("*.html"))
        # The page's title is its file's name: the sample's own name, not "lineage".
        text = run(work, work, "lineage", CMA.name, "-o", f"{CMA.name}.html")
        shutil.copyfile(work / f"{CMA.name}.html", REPORTS / "cma-lineage.html")
    result = json.loads(OUT.read_text(encoding="utf-8"))
    result["tool"], result["lineage"] = version, text
    OUT.write_text(json.dumps(result, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"{OUT.relative_to(SITE)}: lineage {len(text.splitlines())} lines, tool {version}")


def main() -> None:
    version = re.search(r'VERSION = "([^"]+)"', (TOOL / "trailsbi" / "brand.py").read_text(encoding="utf-8")).group(1)
    if "--lineage-only" in sys.argv:
        lineage(version)
        return
    with tempfile.TemporaryDirectory(prefix="trailsbi-live-") as tmp:
        work = Path(tmp)
        with zipfile.ZipFile(ZIP) as z:
            z.extractall(work / "zip")
        old, new = work / "Store Sales 1", work / "Store Sales"
        shutil.copytree(work / "zip" / "Store Sales Sample", old)
        shutil.copytree(old, new)

        # A few changes, so the panel reads at a glance: two that break visuals (a column renamed, a
        # measure removed), one that may change numbers (a measure rewritten) and one added.
        f = next(new.rglob("tables/Sales.tmdl"))
        t = f.read_text(encoding="utf-8")
        # Before the next measure's /// description, so that description stays with its measure.
        t = t.replace("\t/// Sales dollars per square foot", "\tmeasure 'Sales per Store' = DIVIDE([Sales], [Stores])\n\n\t/// Sales dollars per square foot", 1)
        f.write_text(t, encoding="utf-8")
        f = next(new.rglob("tables/Store.tmdl"))
        t = f.read_text(encoding="utf-8")
        t = t.replace("\tcolumn Chain\n", "\tcolumn 'Store Chain'\n", 1)
        t = t.replace('FILTER(ALL(Store), [Store type]="New Store")', "FILTER(ALL(Store), [Opening year]>=2014)", 1)
        # The measure with its own /// description, up to the next measure's description.
        m = re.search(r"\t///[^\n]*\n\tmeasure 'New stores target'.*?(?=\n\t(?:///|measure ))", t, re.S)
        t = t.replace(m.group(0) + "\n", "")
        f.write_text(t, encoding="utf-8")

        scan = work / "Scan" / "Store Sales"
        shutil.copytree(old, scan)
        plant(scan)

        result = {
            "_source": "Generated by tools/live-output.py. Do not edit.",
            "tool": version,
            "scan": run(work, work / "Scan", "scan", "Store Sales", "-o", work / "scan.html"),
            "diff": run(work, work, "diff", "Store Sales 1", "Store Sales", "-o", work / "diff.html"),
        }
        # The pages the two runs wrote, kept as they are: the panels link to them ("Open this sample
        # report"), and tools/live-screens.mjs takes the picture each panel shows after its run.
        for name in ("scan", "diff"):
            shutil.copyfile(work / f"{name}.html", REPORTS / f"ss-{name}.html")
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(result, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"{OUT.relative_to(SITE)}: scan {len(result['scan'].splitlines())} lines, diff {len(result['diff'].splitlines())} lines, tool {version}")
    lineage(version)


if __name__ == "__main__":
    main()
