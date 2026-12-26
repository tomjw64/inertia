#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.11"
# dependencies = ["brotli==1.2.0", "fonttools==4.61.1"]
# ///
"""Combines the weights of Chakra Petch into one variable font. Run `npm ci` first."""

from pathlib import Path

from fontTools import varLib
from fontTools.designspaceLib import DesignSpaceDocument
from fontTools.ttLib import TTFont

WEB = Path(__file__).parent.parent
PACKAGE = WEB / "node_modules/@fontsource/chakra-petch/files"
OUTPUT = WEB / "public/chakra-petch.woff2"

# The outlines of these letters have different points in each weight.
UNBLENDABLE_LETTERS = ("Oslash", "oslash", "oe")

fonts = {
    weight: TTFont(
        PACKAGE / f"chakra-petch-latin-{weight}-normal.woff2", recalcTimestamp=False
    )
    for weight in (300, 400, 500, 600, 700)
}
regular = fonts[400]

for font in fonts.values():
    outlines, widths = font["glyf"], font["hmtx"]
    for letter in UNBLENDABLE_LETTERS:
        outlines[letter] = regular["glyf"][letter]
        widths[letter] = regular["hmtx"][letter]

design = DesignSpaceDocument()
design.addAxisDescriptor(
    tag="wght", name="Weight", minimum=300, default=400, maximum=700
)
for weight, font in fonts.items():
    design.addSourceDescriptor(font=font, location={"Weight": weight})

combined, _, _ = varLib.build(design)
combined.flavor = "woff2"
combined.save(OUTPUT)
