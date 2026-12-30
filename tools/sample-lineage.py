"""Makes the Lineage page of each sample (src/samples/live/<id>.html) with the tool, from Microsoft's
samples as they are, in ../Reports/sample-*.zip: no secrets planted and nothing changed. Multiple
Workspaces reads two folders, the way its page says: a Sample Datasets workspace with the five samples,
and a Sales Reports workspace with two reports connected live to Competitive Marketing Analysis.

    python tools/sample-lineage.py   (then node tools/sample-screens.mjs, in CI, for the pictures)
"""

import importlib.util
import shutil
import tempfile
import zipfile
from pathlib import Path

SITE = Path(__file__).resolve().parent.parent
ZIPS = SITE.parent / "Reports"
REPORTS = SITE / "src" / "samples" / "live"

spec = importlib.util.spec_from_file_location("sample_runs", SITE / "tools" / "sample-runs.py")
runs = importlib.util.module_from_spec(spec)
spec.loader.exec_module(runs)

SAMPLES = {sid: (s["zip"], s["dir"], s["name"]) for sid, s in runs.SAMPLES.items()}
SAMPLES["ss"] = ("sample-store-sales.zip", "store-sales/project", "Store Sales Sample")
# The page's title is its file's name, so each is written under the name its page had.
TITLES = {"ss": "Store Sales", "ws": "Multiple Workspaces"}


def main() -> None:
    with tempfile.TemporaryDirectory(prefix="trailsbi-lineage-") as tmp:
        work = Path(tmp)
        datasets = work / "ws" / "Sample Datasets"
        for sid, (zname, sub, name) in SAMPLES.items():
            with zipfile.ZipFile(ZIPS / zname) as z:
                z.extractall(work / "zip" / sid)
            src = work / "zip" / sid / sub
            shutil.copytree(src, work / "one" / name)
            shutil.copytree(src, datasets / name)
            page = work / f"{TITLES.get(sid, name)}.html"
            runs.run(work / "one", "lineage", name, "-o", page)
            shutil.copyfile(page, REPORTS / f"{sid}.html")
            print(f"{sid}.html")
        runs.sales_reports(work / "zip" / "cma" / SAMPLES["cma"][1], work / "ws" / "Sales Reports")
        page = work / f"{TITLES['ws']}.html"
        runs.run(work / "ws", "lineage", "Sample Datasets", "Sales Reports", "-o", page)
        shutil.copyfile(page, REPORTS / "ws.html")
        print("ws.html")


if __name__ == "__main__":
    main()
