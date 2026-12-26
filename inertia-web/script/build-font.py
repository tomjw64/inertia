#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.11"
# dependencies = ["brotli==1.2.0", "fonttools==4.61.1"]
# ///
"""Combines the weights of Chakra Petch into one variable font. Run `npm ci` first."""

from itertools import accumulate, pairwise
from pathlib import Path

from fontTools import varLib
from fontTools.designspaceLib import DesignSpaceDocument
from fontTools.ttLib import TTFont
from fontTools.ttLib.tables._g_l_y_f import GlyphCoordinates

WEB = Path(__file__).parent.parent
PACKAGE = WEB / "node_modules/@fontsource/chakra-petch/files"
OUTPUT = WEB / "public/chakra-petch.woff2"

WEIGHTS = (300, 400, 500, 600, 700)

# The outlines of these letters have a different number of points in each weight.
UNEVEN_LETTERS = ("Oslash", "oslash", "oe")


def contour_lengths(outline):
    ends = [-1, *outline.endPtsOfContours]
    return [end - previous for previous, end in pairwise(ends)]


def pad_contours(outline, lengths):
    ends = outline.endPtsOfContours
    starts = [0, *(end + 1 for end in ends)]
    points = [
        min(start + offset, end)
        for start, end, length in zip(starts, ends, lengths)
        for offset in range(length)
    ]
    outline.coordinates = GlyphCoordinates([outline.coordinates[p] for p in points])
    outline.flags = bytearray(outline.flags[p] for p in points)
    outline.endPtsOfContours = [total - 1 for total in accumulate(lengths)]


fonts = {
    weight: TTFont(
        PACKAGE / f"chakra-petch-latin-{weight}-normal.woff2", recalcTimestamp=False
    )
    for weight in WEIGHTS
}

for letter in UNEVEN_LETTERS:
    outlines = [font["glyf"][letter] for font in fonts.values()]
    longest = [max(lengths) for lengths in zip(*map(contour_lengths, outlines))]
    for outline in outlines:
        pad_contours(outline, longest)

# In-between weights are not drawn, because some letters would be distorted. The steps
# are just below the halfway points, so that no whole number lands on one.
snap_to_nearest = [
    (edge, weight)
    for weight in WEIGHTS
    for edge in (weight - 50.5, weight, weight + 49.48)
    if WEIGHTS[0] <= edge <= WEIGHTS[-1]
]

design = DesignSpaceDocument()
design.addAxisDescriptor(
    tag="wght",
    name="Weight",
    minimum=WEIGHTS[0],
    default=400,
    maximum=WEIGHTS[-1],
    map=snap_to_nearest,
)
for weight, font in fonts.items():
    design.addSourceDescriptor(font=font, location={"Weight": weight})

combined, _, _ = varLib.build(design)
combined.flavor = "woff2"
combined.save(OUTPUT)
