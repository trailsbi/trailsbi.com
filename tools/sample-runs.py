"""Makes the Scan and Diff pages for each sample page (the user, 9 Dec 2026: each sample has Scan, Lineage
and Diff sections), the way tools/live-output.py makes Store Sales's.

For each of Microsoft's samples in ../Reports/sample-*.zip:
- Scan runs on a copy with a few of each thing Scan looks for, planted where people really leave them: a
  password in a connection string, a key in a parameter's address, a token in a web call, and rows typed
  into queries. Every planted value is made up; none is a real credential.
- Diff compares the sample as it is with a copy that has four changes: a column renamed, a measure
  rewritten, one removed and one added.
Multiple Workspaces gets a Scan of both workspaces (the five planted copies, and the two reports connected
live to Competitive Marketing Analysis); it has no Diff, as it isn't one model. Store Sales keeps the pages
tools/live-output.py makes (ss-scan.html, ss-diff.html), which the home panels show.

Writes src/samples/live/<id>-scan.html and <id>-diff.html, and tests/fixtures/sample-runs.json with what
each run found (the --json output). The sample pages embed the pages (src/samples/sample-scan.njk and sample-diff.njk).

    py -3 tools/sample-runs.py
"""

import importlib.util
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
ZIPS = SITE.parent / "Reports"
REPORTS = SITE / "src" / "samples" / "live"
OUT = SITE / "tests" / "fixtures" / "sample-runs.json"


def run(work: Path, *args) -> str:
    env = {**os.environ, "PYTHONPATH": str(TOOL), "TRAILSBI_HISTORY": "off", "PYTHONIOENCODING": "utf-8", "PYTHONDONTWRITEBYTECODE": "1"}
    r = subprocess.run([sys.executable, "-m", "trailsbi", *map(str, args)], env=env, cwd=work,
                       capture_output=True, text=True, encoding="utf-8")
    if r.returncode not in (0, 1):  # 1: the run found something
        raise SystemExit(f"trailsbi {args[0]} failed ({r.returncode}):\n{r.stderr}")
    return r.stdout


def tag(n: int, kind: str) -> str:
    return f"7d1f5a8e-2c3b-4e8f-8b62-4a2e3d9c8{kind}{n:02}"


def parameter(name: str, value: str, n: int) -> str:
    return (f'expression {name} = "{value}" meta [IsParameterQuery=true, Type="Text", IsParameterQueryRequired=true]\n'
            f"\tlineageTag: {tag(n, 'a')}\n")


def m_table(name: str, n: int, column: str, *code: str) -> str:
    quoted = f"'{name}'" if " " in name else name
    body = "".join(f"\t\t\t\t    {c}\n" for c in code)
    return (f"table {quoted}\n\tlineageTag: {tag(n, 'b')}\n\n"
            f"\tcolumn {column}\n\t\tdataType: string\n\t\tlineageTag: {tag(n, 'c')}\n"
            f"\t\tsummarizeBy: none\n\t\tsourceColumn: {column}\n\n"
            f"\tpartition {quoted} = m\n\t\tmode: import\n\t\tsource =\n\t\t\t\tlet\n{body}\t\t\t\tin\n\t\t\t\t    Result\n")


# Per sample: where its files are in the zip, the folder name it runs under, what to plant for Scan and
# what to change for Diff. The made-up secrets differ from sample to sample, as they would in real projects.
SAMPLES = {
    "cma": {
        "zip": "sample-competitive-marketing-analysis.zip", "dir": "competitive-marketing-analysis/project",
        "name": "Competitive Marketing Analysis",
        "password": ('Sql.Database(".", "IP"', 'Sql.Database(".", "IP;User ID=marketing;Password=Example-Only-2"'),
        "api": ("SentimentApi", "https://api.vanarsdel.example/v1/sentiment?api_key=8b41e0c97d2a4f6b93c5"),
        "web": ("Competitor Prices", "Product", "https://feeds.vanarsdel.example/prices",
                "eyJhbGciOiJIUzI1NiJ9.ZXhhbXBsZTI.c2lnbmF0dXJlMw"),
        "typed": ("Brand Managers", "Manufacturer", '{{"VanArsdel", "Sam Example", "555-0141"}, {"Natura", "Kim Example", "555-0142"}}'),
        "rename": ("Product", "Segment", "Product Segment"),
        "rewrite": ("Calculations", "'Units Sold'", "SUM('Sales'[Units])", "CALCULATE(SUM('Sales'[Units]), 'Product'[IsCompete] = TRUE())"),
        "remove": ("Calculations", "'Revenue Rolling 12 Months'"),
        "add": ("Calculations", "'Revenue YTD'", "measure 'Revenue per Product' = DIVIDE([Revenue], [Products Sold])"),
    },
    "hr": {
        "zip": "sample-human-resources.zip", "dir": "human-resources/project", "name": "Human Resources Sample",
        "password": ('Sql.Database(".", "IP"', 'Sql.Database(".", "IP;User ID=hr_reader;Password=Example-Only-3"'),
        "api": ("PayrollApi", "https://payroll.contoso-hr.example/api/v3/export?api_key=c27e94b1a05f4d8e81a6"),
        "web": ("Open Roles", "BU", "https://jobs.contoso-hr.example/api/openings",
                "eyJhbGciOiJIUzI1NiJ9.ZXhhbXBsZTM.c2lnbmF0dXJlNA"),
        "typed": ("HR Partners", "BU", '{{"Furniture", "Alex Example", "555-0151"}, {"Lighting", "Jo Example", "555-0152"}}'),
        "rename": ("BU", "Region", "BU Region"),
        "rewrite": ("Employee", "Actives", "CALCULATE([EmpCount], FILTER(Employee, ISBLANK(Employee[TermDate])))",
                    "CALCULATE([EmpCount], FILTER(Employee, ISBLANK(Employee[TermDate]) || Employee[TermDate] > MAX('Date'[Date])))"),
        "remove": ("Employee", "'Bad Hires YoY % Change'"),
        "add": ("Employee", "'TO %'", "measure 'Separation Rate' = DIVIDE([Seps], [Actives])"),
    },
    "rs": {
        "zip": "sample-regional-sales.zip", "dir": "regional-sales/project", "name": "Regional Sales Sample",
        # A shared-access signature on the SharePoint address, the way a copied link carries one.
        "password": ("Shared%20Documents/Contoso%20-%20", "Shared%20Documents/Contoso%20-%20", "?sig=Q2xhdWRlRXhhbXBsZU9ubHkx"),
        "api": ("CrmApi", "https://contoso.crm.example/api/data/v9.2/opportunities?api_key=5d0a7c3e92b14f68a7e1"),
        "web": ("Quotas", "Owner", "https://quotas.contoso.example/api/v1/quotas",
                "eyJhbGciOiJIUzI1NiJ9.ZXhhbXBsZTQ.c2lnbmF0dXJlNQ"),
        "typed": ("Territory Leads", "Territory", '{{"Northwest", "Pat Example", "555-0161"}, {"Southeast", "Rae Example", "555-0162"}}'),
        "rename": ("Opportunities", "'Sales Stage'", "Stage"),
        "rewrite": ("Opportunities", "'Close %'", "[Count of Won]/([Count of Won]+[Count of Lost])",
                    "DIVIDE([Count of Won], [Opportunity Count])"),
        "remove": ("Opportunities", "'Revenue Won Average Deal Size'"),
        "add": ("Opportunities", "'Revenue Won'", "measure 'Revenue Lost' = CALCULATE(SUM(Opportunities[Value]), Opportunities[Status] = \"Lost\")"),
    },
    "ra": {
        "zip": "sample-retail-analysis.zip", "dir": "retail-analysis/project", "name": "Retail Analysis Sample",
        "password": ('Sql.Database(".", "RetailBIDW"', 'Sql.Database(".", "RetailBIDW;User ID=report;Password=Example-Only-4"'),
        "api": ("StoresApi", "https://api.contoso-retail.example/v2/stores?api_key=a91f3d6c20e84b7c95d8"),
        "web": ("Footfall", "Store", "https://footfall.contoso-retail.example/v1/daily",
                "eyJhbGciOiJIUzI1NiJ9.ZXhhbXBsZTU.c2lnbmF0dXJlNg"),
        "typed": ("District Managers", "District", '{{"FD - 01", "Val Example", "555-0171"}, {"FD - 02", "Ash Example", "555-0172"}}'),
        "rename": ("Store", "Chain", "Store Chain"),
        "rewrite": ("Store", "'New Stores'", 'CALCULATE(COUNTA([Store Type]), FILTER(ALL(Store), [Store Type]="New Store"))',
                    "CALCULATE(COUNTA([Store Type]), FILTER(ALL(Store), [Open Year] >= 2014))"),
        "remove": ("Store", "'New Stores Target'"),
        "add": ("Store", "'Total Stores'", "measure 'Sales per Store' = DIVIDE([TotalSales], [Total Stores])"),
    },
}


def tables_dir(project: Path) -> Path:
    return next(project.glob("*.SemanticModel")) / "definition" / "tables"


def plant(project: Path, s: dict, n: int) -> None:
    tables = tables_dir(project)
    old, new, *tail = s["password"]
    for f in sorted(tables.glob("*.tmdl")):
        t = f.read_text(encoding="utf-8")
        if old in t:
            if tail:  # the token goes at the end of that address
                t = re.sub(re.escape(old) + r'([^"]*)"', lambda m: f'{new}{m.group(1)}{tail[0]}"', t, count=1)
            else:
                t = t.replace(old, new, 1)
            f.write_text(t, encoding="utf-8")
            break
    else:
        raise SystemExit(f"{s['name']}: no {old} to plant a password in")
    name, url = s["api"]
    (tables.parent / "expressions.tmdl").write_text(parameter(name, url, n), encoding="utf-8")
    web, col, address, token = s["web"]
    (tables / f"{web}.tmdl").write_text(m_table(
        web, n * 10 + 1, col,
        f'Source = Json.Document(Web.Contents("{address}", [Headers=[Authorization="Bearer {token}"]])),',
        "Result = Table.FromRecords(Source)"), encoding="utf-8")
    typed, col, rows = s["typed"]
    (tables / f"{typed}.tmdl").write_text(m_table(
        typed, n * 10 + 2, col, f"Result = #table(type table [{col} = text, Name = text, Phone = text], {rows})"), encoding="utf-8")


def measure_block(text: str, name: str) -> re.Match:
    m = re.search(r"(\t///[^\n]*\n)?\tmeasure " + re.escape(name) + r" =.*?(?=\n\t(?:///|measure |column |partition |hierarchy )|\Z)", text, re.S)
    if not m:
        raise SystemExit(f"no measure {name}")
    return m


def change(project: Path, s: dict) -> None:
    tables = tables_dir(project)

    def edit(table: str, fn) -> None:
        f = tables / f"{table}.tmdl"
        f.write_text(fn(f.read_text(encoding="utf-8")), encoding="utf-8")

    table, old, new = s["rename"]
    quoted = f"'{new}'" if " " in new else new
    # A column of its own (a newline after its name) or a calculated one (" =" after it).
    pattern = re.compile(r"^\tcolumn " + re.escape(old) + r"(?=\n| =)", re.M)
    edit(table, lambda t: pattern.sub(f"\tcolumn {quoted}", t, count=1) if pattern.search(t) else sys.exit(f"no column {old}"))
    table, name, before, after = s["rewrite"]
    edit(table, lambda t: t.replace(f"measure {name} = {before}", f"measure {name} = {after}", 1) if f"measure {name} = {before}" in t else sys.exit(f"no {name}"))
    table, name = s["remove"]
    edit(table, lambda t: t.replace(measure_block(t, name).group(0) + "\n", "", 1))
    table, before, line = s["add"]
    edit(table, lambda t: t.replace(measure_block(t, before).group(0), f"\t{line}\n\n" + measure_block(t, before).group(0), 1))


def sales_reports(cma: Path, into: Path) -> None:
    """Two reports connected live to Competitive Marketing Analysis, as on the Multiple Workspaces page."""
    conn = ('Data Source="powerbi://api.powerbi.com/v1.0/myorg/Sample Datasets";initial catalog="Competitive Marketing Analysis";'
            "access mode=readonly;integrated security=ClaimsToken")
    for i, name in enumerate(("Units Review", "Units Weekly"), 1):
        r = into / f"{name}.Report"
        shutil.copytree(next(cma.glob("*.Report")), r)
        pbir = json.loads((r / "definition.pbir").read_text(encoding="utf-8"))
        pbir["datasetReference"] = {"byConnection": {"connectionString": conn}}
        (r / "definition.pbir").write_text(json.dumps(pbir), encoding="utf-8")
        plat = json.loads((r / ".platform").read_text(encoding="utf-8"))
        plat["metadata"]["displayName"] = name
        plat["config"]["logicalId"] = f"00000000-0000-4000-8000-0000000000{i:02}"
        (r / ".platform").write_text(json.dumps(plat), encoding="utf-8")


def main() -> None:
    result = {"_source": "Generated by tools/sample-runs.py. Do not edit."}
    with tempfile.TemporaryDirectory(prefix="trailsbi-samples-") as tmp:
        work = Path(tmp)
        datasets = work / "ws" / "Sample Datasets"
        for n, (sid, s) in enumerate(SAMPLES.items(), 1):
            with zipfile.ZipFile(ZIPS / s["zip"]) as z:
                z.extractall(work / "zip" / sid)
            src = work / "zip" / sid / s["dir"]
            name = s["name"]
            # Diff: the sample as it is, then the changed copy. The old one's folder says which it is.
            old, new = work / "diff" / f"{name} 1", work / "diff" / name
            shutil.copytree(src, old)
            shutil.copytree(src, new)
            change(new, s)
            run(work / "diff", "diff", old.name, new.name, "-o", work / f"{sid}-diff.html")
            run(work / "diff", "diff", old.name, new.name, "--json", "-o", work / f"{sid}-diff.json")
            # Scan: a planted copy, kept for the workspaces scan too.
            scan = work / "scan" / name
            shutil.copytree(src, scan)
            plant(scan, s, n)
            run(work / "scan", "scan", name, "-o", work / f"{sid}-scan.html")
            run(work / "scan", "scan", name, "--json", "-o", work / f"{sid}-scan.json")
            shutil.copytree(scan, datasets / name)
            result[sid] = {k: json.loads((work / f"{sid}-{k}.json").read_text(encoding="utf-8")) for k in ("scan", "diff")}
            for k in ("scan", "diff"):
                shutil.copyfile(work / f"{sid}-{k}.html", REPORTS / f"{sid}-{k}.html")
        # Store Sales joins the workspace planted the way tools/live-output.py plants it.
        with zipfile.ZipFile(ZIPS / "sample-store-sales.zip") as z:
            z.extractall(work / "zip" / "ss")
        spec = importlib.util.spec_from_file_location("live_output", SITE / "tools" / "live-output.py")
        live = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(live)
        shutil.copytree(work / "zip" / "ss" / "store-sales" / "project", datasets / "Store Sales Sample")
        live.plant(datasets / "Store Sales Sample")
        reports = work / "ws" / "Sales Reports"
        sales_reports(work / "zip" / "cma" / SAMPLES["cma"]["dir"], reports)
        run(work / "ws", "scan", "Sample Datasets", "Sales Reports", "-o", work / "ws-scan.html")
        run(work / "ws", "scan", "Sample Datasets", "Sales Reports", "--json", "-o", work / "ws-scan.json")
        result["ws"] = {"scan": json.loads((work / "ws-scan.json").read_text(encoding="utf-8"))}
        shutil.copyfile(work / "ws-scan.html", REPORTS / "ws-scan.html")
    OUT.write_text(json.dumps(result, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"{OUT.relative_to(SITE)}: {', '.join(k for k in result if not k.startswith('_'))}")


if __name__ == "__main__":
    main()
