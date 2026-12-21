"""Build a project-scoped unpacked extension using only the Python standard library."""

import argparse
import json
import shutil
from pathlib import Path
from urllib.parse import quote, unquote, urlsplit
from zipfile import ZIP_DEFLATED, ZipFile


root = Path(__file__).resolve().parent
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("project_url", help="https://dev.azure.com/organization/project")
args = parser.parse_args()
url = urlsplit(args.project_url)
parts = [unquote(part) for part in url.path.strip("/").split("/")]
if (url.scheme != "https" or url.netloc != "dev.azure.com" or len(parts) != 2
        or any(not part or part in (".", "..") or "/" in part for part in parts)):
    parser.error("Provide the Azure DevOps project root, including organization and project.")

project = "https://dev.azure.com/" + "/".join(quote(part, safe="") for part in parts)
manifest = json.loads((root / "manifest.template.json").read_text(encoding="utf-8"))
manifest["content_scripts"][0]["matches"] = [project, project + "?*", project + "/*"]
output = root / "dist"
output.mkdir(exist_ok=True)
(output / "manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
(output / "deployment.js").write_text(
    "const storageKey = 'standupPopcorn';\nconst legacyTeam = { name: '', links: [] };\n",
    encoding="utf-8",
)
shutil.copyfile(root / "popcorn.js", output / "popcorn.js")
readme = (root / "README.md").read_text(encoding="utf-8")
guide = readme.partition("<!-- install-guide -->")[2].partition("<!-- source-guide -->")[0].strip()
(output / "README.md").write_text("# Standup Popcorn\n\n" + guide + "\n", encoding="utf-8")
with ZipFile(root / "Standup-Popcorn.zip", "w", ZIP_DEFLATED) as package:
    for name in ("manifest.json", "deployment.js", "popcorn.js", "README.md"):
        package.write(output / name, name)
