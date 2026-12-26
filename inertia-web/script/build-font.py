#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.11"
# dependencies = ["brotli==1.2.0", "fonttools==4.61.1"]
# ///
"""Combines the weights of Chakra Petch into one variable font.

Run `npm ci` first, then `script/build-font.py`. The same package version always
produces the same file.
"""

from pathlib import Path

from fontTools import varLib
from fontTools.designspaceLib import DesignSpaceDocument
from fontTools.ttLib import TTFont

WEB = Path(__file__).parent.parent
PACKAGE = WEB / "node_modules/@fontsource/chakra-petch/files"
OUTPUT = WEB / "public/chakra-petch.woff2"

# These letters have different points in each weight, so they cannot be blended.
# They keep their regular shape at every weight.
UNBLENDABLE = ("Oslash", "oslash", "oe")

fonts = {
    weight: TTFont(
        PACKAGE / f"chakra-petch-latin-{weight}-normal.woff2", recalcTimestamp=False
    )
    for weight in (300, 400, 500, 600, 700)
}
regular = fonts[400]

for font in fonts.values():
    for letter in UNBLENDABLE:
        font["glyf"][letter] = regular["glyf"][letter]
        font["hmtx"][letter] = regular["hmtx"][letter]

design = DesignSpaceDocument()
design.addAxisDescriptor(
    tag="wght", name="Weight", minimum=300, default=400, maximum=700
)
for weight, font in fonts.items():
    design.addSourceDescriptor(font=font, location={"Weight": weight})

combined, _, _ = varLib.build(design)
combined.flavor = "woff2"
combined.save(OUTPUT)
