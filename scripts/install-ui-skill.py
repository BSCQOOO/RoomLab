"""Install the pinned UI/UX Pro Max skill into this project (not the OS)."""
from pathlib import Path
import shutil
import subprocess
import tempfile
ROOT = Path(__file__).resolve().parents[1]
UPSTREAM = "https://github.com/nextlevelbuilder/ui-ux-pro-max-skill.git"
REV = "16ee3db4d23d249c57e95f25f0517ab1d80ffd1d"
DEST = ROOT / ".agents" / "skills" / "ui-ux-pro-max"
if DEST.exists():
    marker = DEST / ".roomlab-upstream"
    if not marker.is_file() or marker.read_text().strip() != REV:
        raise SystemExit("Existing skill differs; preserve it and install in a clean checkout.")
else:
    with tempfile.TemporaryDirectory() as temp:
        subprocess.run(["git", "init", temp], check=True)
        subprocess.run(["git", "-C", temp, "fetch", "--depth=1", UPSTREAM, REV], check=True)
        subprocess.run(["git", "-C", temp, "checkout", "--detach", "FETCH_HEAD"], check=True)
        source = Path(temp) / ".claude" / "skills" / "ui-ux-pro-max"
        DEST.parent.mkdir(parents=True, exist_ok=True)
        shutil.copytree(source, DEST)
        shutil.copy2(Path(temp) / "LICENSE", DEST / "LICENSE")
        (DEST / ".roomlab-upstream").write_text(REV + "\n", encoding="utf-8")
print("Installed:", DEST)
