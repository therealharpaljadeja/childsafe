# /// script
# dependencies = ["fonttools[woff]"]
# ///
"""Build Childsafe: Nunito Sans plus contextual substitutions that hide curse words."""
import unicodedata
from pathlib import Path
from fontTools.feaLib.builder import addOpenTypeFeaturesFromString
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

ROOT = Path(__file__).parent
W, LO, HI, R = 560, 40, 560, 130  # bar cell width, bottom, top, corner radius
LEET = {"a": "@4", "e": "3", "i": "1!|", "l": "1|", "o": "0", "s": "$"}
# Only for words of 4+ letters, so "A55" and "c*m" stay visible.
LONG_LEET = {"a": "*", "b": "8", "e": "*", "g": "69", "i": "*", "o": "*", "s": "5", "t": "7+", "u": "*vV"}
# Letters from other alphabets that look Latin, plus Latin ones Unicode does not decompose.
LOOKALIKE = dict(zip("авеікмнорстухѕјøđıłАВЕІКМНОРСТУХЅЈØĐŁ", "abeikmhopctyxsjodilabeikmhopctyxsjodl"))
SEPS = ".-_*,/~\u00b7\u2022"
DEPTH = 3  # letters after an ambiguous word to check against real words
MAX_STRETCH = 4  # extra copies of one letter


def bar(left, right):
    pen, k = TTGlyphPen(None), R
    x0, x1 = (50 if left else -15), (W - 50 if right else W + 15)  # overlap hides seams
    pen.moveTo((x0 + (k if left else 0), LO))
    if left:
        pen.qCurveTo((x0, LO), (x0, LO + k)); pen.lineTo((x0, HI - k))
        pen.qCurveTo((x0, HI), (x0 + k, HI))
    else:
        pen.lineTo((x0, HI))
    if right:
        pen.lineTo((x1 - k, HI)); pen.qCurveTo((x1, HI), (x1, HI - k))
        pen.lineTo((x1, LO + k)); pen.qCurveTo((x1, LO), (x1 - k, LO))
    else:
        pen.lineTo((x1, HI)); pen.lineTo((x1, LO))
    pen.closePath()
    return pen.glyph()


def main():
    font = TTFont(ROOT / "base/NunitoSans.ttf")
    # Keep only the weight axis, and make Regular the default. The original defaults to ExtraLight.
    font = instantiateVariableFont(font, {"wght": (200, 400, 1000), "wdth": 100, "opsz": 12, "YTLC": 500})
    font.ensureDecompiled()  # gvar must load before the glyph count changes
    cmap = font.getBestCmap()
    new = {"cs.start": bar(True, False), "cs.mid": bar(False, False),
           "cs.end": bar(False, True), "cs.gone": TTGlyphPen(None).glyph()}
    order = list(font.getGlyphOrder()) + list(new)
    glyf = font["glyf"]
    for name, glyph in new.items():
        glyf[name] = glyph
        glyph.recalcBounds(glyf)
        font["hmtx"][name] = (0 if name == "cs.gone" else W, getattr(glyph, "xMin", 0))
        font["gvar"].variations[name] = []
    font.setGlyphOrder(order)
    glyf.glyphOrder = order
    if "HVAR" in font:
        del font["HVAR"]  # optional table; advances still vary through gvar

    def read(name):
        lines = (l.strip() for l in (ROOT / name).read_text().splitlines())
        return {l for l in lines if l and not l.startswith("#")}

    entries, real = read("words.txt"), read("real-words.txt")
    words = {e.strip("+*~") for e in entries}
    disguised = {e.strip("+*~") for e in entries if e.startswith("+")}
    anywhere = {e.strip("+*~") for e in entries if e.endswith("*")}
    ambiguous = {e.strip("+*~") for e in entries if e.endswith("~")}
    for w in words:
        if len(w) < 2 or not (w.isascii() and w.isalpha() and w.islower()):
            raise SystemExit(f"bad entry in words.txt: {w!r}")
    for w in list(ambiguous):  # plurals; other words already hide whatever follows
        if not w.endswith("s"):
            words.add(w + "s"); ambiguous.add(w + "s")

    alike = {}
    for u in cmap:
        c = chr(u)
        base = LOOKALIKE.get(c) or unicodedata.normalize("NFKD", c)[0].lower()
        if unicodedata.category(c)[0] == "L" and base.isascii() and base.isalpha():
            alike.setdefault(base, []).append(c)

    def cls(chars):
        return "[" + " ".join(sorted({cmap[ord(x)] for x in chars if ord(x) in cmap})) + "]"

    def options(w):
        return [alike[c] + list(LEET.get(c, "")) + (list(LONG_LEET.get(c, "")) if len(w) > 3 else []) for c in w]

    def follow(stem, marked):
        """Rules that keep an ambiguous stem visible while it can still become a real word."""
        longer = {r[len(stem):] for r in real if r.startswith(stem) and r != stem}
        if not longer:
            return []
        out = []
        for path in sorted({r[:n] for r in longer for n in range(1, DEPTH) if len(r) >= n}):
            if path in longer:
                continue  # already a real word, so leave "hellooo" alone
            nexts = {r[len(path)] for r in longer if r.startswith(path) and len(r) > len(path)}
            stop = cls([c for k, cs in alike.items() if k not in nexts for c in cs])
            out.append((marked, " ".join(cls(alike[c]) for c in path) + " " + stop))
        out.append((None, f"ignore sub {marked} {cls([c for f in {r[0] for r in longer} for c in alike[f]])};"))
        return out

    def rules(opts, stem=None):
        """Hide the sequence. With a stem, check what follows it against real-words.txt."""
        s = [cls(o) for o in opts]
        out = []
        digits = [[x for x in o if x in "0123456789" or x in SEPS + " "] for o in opts]
        if all(digits):  # "80085" is a number
            out.append("ignore sub " + " ".join(cls(d) + "'" for d in digits) + ";")
        parts = ["cs_start"] + ["cs_mid"] * (len(s) - 2) + ["cs_end"]
        hide = " ".join(f"{g}' lookup {p}" for g, p in zip(s, parts))
        if stem:
            for m, rest in follow(stem, " ".join(g + "'" for g in s)):
                out.append(f"sub {hide} {rest};" if m else rest)
        out.append(f"sub {hide};")
        return out

    def stretched(w):
        o = options(w)
        for i, c in enumerate(w):
            if i and w[i - 1] == c:
                continue
            for n in range(1, MAX_STRETCH + 1):
                yield o[:i] + [alike[c]] * n + o[i:], w[:i] + c * n + w[i:]
        for n in (2, 3):  # sshhiitt
            yield [x for x in o for _ in range(n)], None

    def split(w):
        o = options(w)
        seps = list(SEPS) + ([" ", "\u00a0"] if len(w) > 3 else [])  # "f a g" can be music
        full = [o[0]]
        for x in o[1:]:
            full += [seps, x]
        yield full
        if len(w) > 3:  # f  u  c  k
            gap = [[" ", "\u00a0"]] * 2
            yield [o[0]] + [y for x in o[1:] for y in (*gap, x)]
        one = seps if w in anywhere else list(SEPS)
        for i in range(1, len(w)):
            yield o[:i] + [one] + o[i:]

    def lookup(name, items, left):
        # Longest first: an "ignore" for a short word would otherwise block a longer one.
        body = [r for opts, stem in sorted(items, key=lambda x: -len(x[0])) for r in rules(opts, stem)]
        first = ["ignore sub @L @W';"] if left else []
        return [f"lookup {name} useExtension {{", *first, *body, f"}} {name};"]

    letters = sorted({g for u, g in cmap.items() if unicodedata.category(chr(u))[0] in "LM"})
    src = [c for cs in alike.values() for c in cs] + list("0123456789@$!|+" + SEPS + " \u00a0")
    fea = ["languagesystem DFLT dflt; languagesystem latn dflt; languagesystem cyrl dflt;",
           f"@L = [{' '.join(letters)}];", f"@SRC = {cls(src)};", "@W = [@L @SRC];"]
    for p in ("start", "mid", "end"):
        fea.append(f"lookup cs_{p} {{ sub @SRC by cs.{p}; }} cs_{p};")
    # Browsers reuse shaped glyphs while typing. This matches every neighbouring pair and
    # changes nothing, which marks words as unsafe to split so they are reshaped in full.
    fea.append("lookup join { ignore sub @W @W'; } join;")
    check = lambda w, stem: stem if w in ambiguous else None
    fea += lookup("whole", [(options(w), check(w, w)) for w in sorted(words - anywhere)], True)
    fea += lookup("split", [(o, check(w, w)) for w in sorted(disguised) for o in split(w)], True)
    fea += lookup("stretched", [(o, check(w, p)) for w in sorted(disguised - anywhere) for o, p in stretched(w)], True)
    fea += lookup("anywhere", [(o, None) for w in sorted(anywhere)
                               for o in [options(w), *(x for x, _ in stretched(w) if w in disguised)]], False)
    # Hide letters typed straight after a hidden word, then move the rounded end cap to the last one.
    fea.append("lookup cs_tail { sub @W by cs.end; } cs_tail;")
    fea.append("lookup tail { sub [cs.start cs.mid cs.end] @L' lookup cs_tail; } tail;")
    fea.append("lookup cs_join { sub cs.end by cs.mid; } cs_join;")
    fea.append("lookup caps { sub cs.end' lookup cs_join cs.end; } caps;")
    names = ("join", "whole", "split", "stretched", "anywhere", "tail", "caps")
    uses = " ".join(f"lookup {n};" for n in names)
    # ccmp stays on when letter-spacing or user settings switch calt off.
    fea += [f"feature ccmp {{ {uses} }} ccmp;", f"feature calt {{ {uses} }} calt;",
            "feature ss01 { sub [cs.start cs.mid cs.end] by cs.gone; } ss01;"]
    del font["GSUB"]
    addOpenTypeFeaturesFromString(font, "\n".join(fea), tables=["GSUB"])

    names = font["name"]
    for i in (16, 17, 21, 22):
        names.removeNames(nameID=i)
    for i, text in {1: "Childsafe", 2: "Regular", 3: "Childsafe-Regular", 4: "Childsafe Regular", 6: "Childsafe-Regular", 25: "Childsafe"}.items():
        names.setName(text, i, 3, 1, 0x409)
    font["OS/2"].usWeightClass = 400
    font["OS/2"].fsSelection = font["OS/2"].fsSelection & ~0x21 | 0x40
    font["head"].macStyle = 0
    (ROOT / "dist").mkdir(exist_ok=True)
    font.save(ROOT / "dist/Childsafe.ttf")
    font.flavor = "woff2"
    font.save(ROOT / "dist/Childsafe.woff2")
    print(f"built {len(words)} words: {len(anywhere)} anywhere, {len(ambiguous)} ambiguous")


main()
