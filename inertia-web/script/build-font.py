#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.11"
# dependencies = ["brotli==1.2.0", "fonttools==4.61.1"]
# ///
"""Combines the weights of Chakra Petch into one variable font.

Chakra Petch is published as one file per weight. Each letter in a file is an
outline that is made of points. Most letters have the same points in every weight,
and only the positions of the points differ. For example, the points on the left and
right sides of a capital "I" are further apart in bold than in regular.

A variable font stores the regular position of each point, and how far the point
moves to reach each of the other weights. A browser can then draw any weight, such
as 450, by moving each point part of the way.

The script works in four steps:
1. Open the file of each weight.
2. Make every letter blendable. A few letters have different points in each weight,
   so there is no way to tell which point moves where. These letters get their
   regular outline in every weight, and do not become lighter or bolder.
3. Describe the range of weights, and which file belongs to which weight.
4. Let fontTools compare the files, work out how far each point moves, and save the
   result as one font.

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
