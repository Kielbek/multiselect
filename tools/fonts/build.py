"""Małe czcionki dla polskiej strony: Inter bez greki, cyrylicy i wietnamskiego.

Uruchom ręcznie po zmianie wersji @fontsource-variable/inter albo po dodaniu nowego symbolu:
    pip install fonttools brotli && python3 tools/fonts/build.py
Znak spoza list pokaże się czcionką systemową. Pilnuje tego tools/content/postbuild.mjs.
"""

from pathlib import Path
from shutil import copy

from fontTools import subset

ROOT = Path(__file__).resolve().parents[2]
INTER = ROOT / "node_modules/@fontsource-variable/inter"
OUT = ROOT / "src/fonts"
POLISH = "ĄąĆćĘęŁłŃńŚśŹźŻż"
SIGNS = "‰←→∞○●✓"


def make(source: str, target: str, text: str) -> None:
    subset.main(
        [
            str(INTER / f"files/inter-{source}-wght-normal.woff2"),
            f"--text={text}",
            "--layout-features=*",
            "--flavor=woff2",
            f"--output-file={OUT / target}",
        ]
    )


copy(INTER / "files/inter-latin-wght-normal.woff2", OUT / "inter-latin.woff2")
copy(INTER / "LICENSE", OUT / "LICENSE")
make("latin-ext", "inter-polskie.woff2", POLISH)
make("extra", "inter-znaki.woff2", SIGNS)
