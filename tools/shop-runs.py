"""Runs TrailsBI Scan and Diff on the tool's own Shop test project, as the 2.0 site boards draw them, and
keeps what the tool really printed and the pages it wrote, for the /scan/ and /diff/ pages.

The Shop project is trailsbi/trailsbi's tests/fixtures/Shop (no download needed). Two copies are made:
- Scan: a copy with a few of each thing Scan looks for, where people really leave them: a password in a
  connection string, a key in a web address, rows typed into two queries, and values picked in a filter.
  Every planted value is made up; none is a real credential.
- Diff: "Shop 1" as it is and "Shop" with five changes: a column removed, one renamed, a measure rewritten,
  a column added and an unused measure removed.

Also runs Lineage and Scan on Shop as it is. Writes src/samples/live/shop-scan.html, shop-diff.html,
shop-lineage.html, shop-scan-clean.html (copied byte for byte), and tests/fixtures/shop-output.json with what each run printed.

    python tools/shop-runs.py        (TRAILSBI_DIR, default ../trailsbi, is the tool checkout to run)
"""

import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

SITE = Path(__file__).resolve().parent.parent
TOOL = Path(os.environ.get("TRAILSBI_DIR", SITE.parent / "trailsbi")).resolve()
SHOP = TOOL / "tests" / "fixtures" / "Shop"
REPORTS = SITE / "src" / "samples" / "live"
OUT = SITE / "tests" / "fixtures" / "shop-output.json"


def run(work: Path, *args) -> str:
    env = {**os.environ, "PYTHONPATH": str(TOOL / "src"), "TRAILSBI_HISTORY": "off", "PYTHONIOENCODING": "utf-8", "PYTHONDONTWRITEBYTECODE": "1"}
    r = subprocess.run([sys.executable, "-m", "trailsbi", *map(str, args)], env=env, cwd=work, capture_output=True, text=True, encoding="utf-8")
    if r.returncode not in (0, 1):
        raise SystemExit(f"trailsbi {args[0]} failed ({r.returncode}):\n{r.stderr}")
    return r.stdout.replace(str(work) + os.sep, "").replace(str(work), "")


def edit(path: Path, old: str, new: str) -> None:
    text = path.read_text(encoding="utf-8")
    if old not in text:
        raise SystemExit(f"{path.name}: {old!r} not found")
    path.write_text(text.replace(old, new, 1), encoding="utf-8")


def table(name: str, *code: str) -> str:
    body = "".join(f"\t\t\t\t    {c}\n" for c in code)
    return (f"table {name}\n\n\tcolumn Code\n\t\tdataType: string\n\t\tsourceColumn: Code\n\n"
            f"\tcolumn Rate\n\t\tdataType: double\n\t\tsourceColumn: Rate\n\n"
            f"\tpartition {name} = m\n\t\tmode: import\n\t\tsource =\n\t\t\t\tlet\n{body}\t\t\t\tin\n\t\t\t\t    Result\n")


def plant(project: Path) -> None:
    model = project / "Shop.SemanticModel" / "definition"
    # A password in a connection string, in a shared query.
    with (model / "expressions.tmdl").open("a", encoding="utf-8") as f:
        f.write('\nexpression WarehouseConnection = "Server=sql.contoso.com;Database=Shop;User ID=report;Password=hunter2-Example" meta [IsParameterQuery=true, Type="Text", IsParameterQueryRequired=true]\n')
    # A key in a web address, and rows typed into the same query and into another table.
    (model / "tables" / "Rates.tmdl").write_text(table(
        "Rates",
        'Live = Json.Document(Web.Contents("https://api.rates.example/v1/latest?api_key=kJ8xExample0000Key")),',
        'Result = #table(type table [Code = text, Rate = number], {{"EUR", 0.92}, {"GBP", 0.79}, {"AED", 3.67}})',
    ), encoding="utf-8")
    (model / "tables" / "Targets.tmdl").write_text(table(
        "Targets",
        'Result = Table.FromRows({{"North", 120000}, {"South", 95000}}, {"Code", "Rate"})',
    ), encoding="utf-8")
    # Values picked in the Overview page's filter on Product[Category].
    page = project / "Shop.Report" / "definition" / "pages" / "overview" / "page.json"
    doc = json.loads(page.read_text(encoding="utf-8"))
    cat = {"Column": {"Expression": {"SourceRef": {"Source": "p"}}, "Property": "Category"}}
    doc["filterConfig"] = {"filters": [{"name": "picked", "field": {"Column": {"Expression": {"SourceRef": {"Entity": "Product"}}, "Property": "Category"}}, "type": "Categorical",
        "filter": {"Version": 2, "From": [{"Name": "p", "Entity": "Product", "Type": 0}],
                   "Where": [{"Condition": {"In": {"Expressions": [cat], "Values": [[{"Literal": {"Value": "'Bikes'"}}], [{"Literal": {"Value": "'Helmets'"}}], [{"Literal": {"Value": "'Locks'"}}]]}}}]}}]}
    page.write_text(json.dumps(doc, indent=2), encoding="utf-8")


def change(project: Path) -> None:
    tables = project / "Shop.SemanticModel" / "definition" / "tables"
    edit(tables / "Product.tmdl", "\tcolumn Category\n\t\tdataType: string\n\t\tsourceColumn: Category\n\n", "")
    edit(tables / "Product.tmdl", "\tcolumn prod_name\n", "\tcolumn 'Product Name'\n")
    edit(tables / "Sales.tmdl", "measure 'Total Sales' = SUM(Sales[Amount])", "measure 'Total Sales' = SUMX(Sales, Sales[Amount] - Sales[Discount])")
    edit(tables / "Sales.tmdl", "\tcolumn ProductKey\n", "\tcolumn Discount\n\t\tdataType: double\n\t\tsourceColumn: Discount\n\n\tcolumn ProductKey\n")
    text = (tables / "Sales.tmdl").read_text(encoding="utf-8")
    text = re.sub(r"\tmeasure 'Unused Measure'.*?\n(?=\t(?:measure|column) )", "", text, count=1, flags=re.S)
    (tables / "Sales.tmdl").write_text(text, encoding="utf-8")


def main() -> None:
    if not SHOP.exists():
        raise SystemExit(f"No Shop project at {SHOP}")
    with tempfile.TemporaryDirectory(prefix="trailsbi-shop-") as tmp:
        work = Path(tmp)
        scan = work / "Scan" / "Shop"
        shutil.copytree(SHOP, scan)
        plant(scan)
        shutil.copytree(SHOP, work / "Shop 1")
        shutil.copytree(SHOP, work / "Shop")
        change(work / "Shop")
        result = {
            "_source": "Generated by tools/shop-runs.py. Do not edit.",
            "tool": re.search(r'VERSION = "([^"]+)"', (TOOL / "src" / "trailsbi" / "brand.py").read_text(encoding="utf-8")).group(1),
            "scan": run(work / "Scan", "scan", "Shop", "-o", "scan.html"),
            "diff": run(work, "diff", "Shop 1", "Shop", "-o", "diff.html"),
            "lineage": run(work / "Shop 1", "lineage", ".", "-o", "Shop.html"),
            "scanClean": run(work, "scan", "Shop 1", "-o", "clean.html"),
        }
        shutil.copyfile(work / "clean.html", REPORTS / "shop-scan-clean.html")
        shutil.copyfile(work / "Shop 1" / "Shop.html", REPORTS / "shop-lineage.html")
        shutil.copyfile(work / "Scan" / "scan.html", REPORTS / "shop-scan.html")
        shutil.copyfile(work / "diff.html", REPORTS / "shop-diff.html")
    OUT.write_text(json.dumps(result, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"{OUT.relative_to(SITE)}: scan {len(result['scan'].splitlines())} lines, diff {len(result['diff'].splitlines())} lines, tool {result['tool']}")


if __name__ == "__main__":
    main()
