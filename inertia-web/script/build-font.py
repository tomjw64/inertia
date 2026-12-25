#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.11"
# dependencies = ["brotli==1.2.0", "fonttools==4.61.1"]
# ///
"""Combines the weights of Chakra Petch from Google Fonts into one variable font.

Run it with `inertia-web/script/build-font.py`. It writes
`inertia-web/public/chakra-petch.woff2`, and the same sources always produce the
same bytes.

The URLs are the latin subsets that are listed at
https://fonts.googleapis.com/css2?family=Chakra+Petch:wght@300;400;500;600;700
"""

from copy import deepcopy
from hashlib import sha256
from io import BytesIO
from pathlib import Path
from urllib.request import urlopen

from fontTools import varLib
from fontTools.designspaceLib import DesignSpaceDocument
from fontTools.ttLib import TTFont, newTable
from fontTools.varLib.featureVars import addFeatureVariations

OUTPUT = Path(__file__).parent.parent / "public" / "chakra-petch.woff2"

BASE_URL = "https://fonts.gstatic.com/s/chakrapetch/v13"
SOURCES = {
    300: (
        "cIflMapbsEk7TDLdtEz1BwkeNIh1R5_F.woff2",
        "a02dd3805b4144162914dff96a638e79da5950232d6a22aecfc2b100b375469d",
    ),
    400: (
        "cIf6MapbsEk7TDLdtEz1BwkWn6pg.woff2",
        "7d75be85dd1627e27ec151e9a3701e661bc4f8c2a93611bdd92f3a05d6bbd942",
    ),
    500: (
        "cIflMapbsEk7TDLdtEz1BwkebIl1R5_F.woff2",
        "36ad966cb653de70ba37355c41003b02de8940b2df6cbcd46480a6ad8cadd65d",
    ),
    600: (
        "cIflMapbsEk7TDLdtEz1BwkeQI51R5_F.woff2",
        "a5888696e9eb1b4bbbecc8eb3922b8369f49d4bddb72263e033cbd17f399be76",
    ),
    700: (
        "cIflMapbsEk7TDLdtEz1BwkeJI91R5_F.woff2",
        "ce5095dc1cb200aaa939e38067a0677018d10e9f26ec38cdcf1557ac524fc775",
    ),
}
LIGHTEST, REGULAR, BOLDEST = min(SOURCES), 400, max(SOURCES)

# The outlines of these glyphs have different points in each weight, so they cannot
# be interpolated. The font switches to the outline of the nearest weight instead.
SWITCHED_GLYPHS = ("Oslash", "oslash", "oe")

# The hinting of each source only fits its own outlines.
HINTING_TABLES = ("cvt ", "fpgm", "prep")


def download(name: str, checksum: str) -> TTFont:
    with urlopen(f"{BASE_URL}/{name}") as response:
        data = response.read()
    if sha256(data).hexdigest() != checksum:
        raise ValueError(f"{name} does not match its checksum")
    font = TTFont(BytesIO(data), recalcTimestamp=False)
    font.flavor = None
    return font


def switched_name(glyph: str, weight: int) -> str:
    return glyph if weight == REGULAR else f"{glyph}.{weight}"


def make_interpolable(fonts: dict[int, TTFont]) -> None:
    glyphs = {
        switched_name(glyph, weight): (
            deepcopy(font["glyf"][glyph]),
            font["hmtx"][glyph],
        )
        for weight, font in fonts.items()
        for glyph in SWITCHED_GLYPHS
    }
    order = fonts[REGULAR].getGlyphOrder()
    full_order = [*order, *(name for name in glyphs if name not in order)]

    for font in fonts.values():
        for tag in HINTING_TABLES:
            if tag in font:
                del font[tag]
        for name, (outline, metrics) in glyphs.items():
            font["glyf"][name] = deepcopy(outline)
            font["hmtx"][name] = metrics
        font.setGlyphOrder(full_order)
        font["glyf"].setGlyphOrder(full_order)


def combine(fonts: dict[int, TTFont]) -> TTFont:
    design = DesignSpaceDocument()
    design.addAxisDescriptor(
        tag="wght",
        name="Weight",
        minimum=LIGHTEST,
        default=REGULAR,
        maximum=BOLDEST,
    )
    for weight, font in fonts.items():
        design.addSourceDescriptor(
            font=font,
            location={"Weight": weight},
            familyName="Chakra Petch",
            styleName=str(weight),
        )
    combined, _, _ = varLib.build(design)
    return combined


def normalize(weight: float) -> float:
    span = REGULAR - LIGHTEST if weight < REGULAR else BOLDEST - REGULAR
    return (weight - REGULAR) / span


def nearest_range(weight: int) -> tuple[float, float]:
    return (
        normalize(max(weight - 50, LIGHTEST)),
        normalize(min(weight + 50, BOLDEST)),
    )


def add_switched_glyphs(font: TTFont) -> None:
    addFeatureVariations(
        font,
        [
            (
                [{"wght": nearest_range(weight)}],
                {glyph: switched_name(glyph, weight) for glyph in SWITCHED_GLYPHS},
            )
            for weight in SOURCES
            if weight != REGULAR
        ],
    )


def smooth_at_every_size(font: TTFont) -> None:
    font["gasp"] = newTable("gasp")
    font["gasp"].version = 1
    font["gasp"].gaspRange = {0xFFFF: 0x000F}


fonts = {weight: download(*source) for weight, source in SOURCES.items()}
make_interpolable(fonts)
combined = combine(fonts)
add_switched_glyphs(combined)
smooth_at_every_size(combined)
combined.recalcTimestamp = False
combined.flavor = "woff2"
combined.save(OUTPUT)
