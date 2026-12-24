# /// script
# dependencies = ["fonttools[woff]", "uharfbuzz"]  # uharfbuzz makes saving faster
# ///
"""Build Childsafe: Nunito Sans plus contextual substitutions that hide curse words."""
import re
import unicodedata
from copy import deepcopy
from itertools import combinations
from pathlib import Path
from fontTools.feaLib.builder import addOpenTypeFeaturesFromString
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont
from fontTools.ttLib.tables import otTables
from fontTools.ttLib.tables._c_m_a_p import CmapSubtable
from fontTools.varLib.instancer import instantiateVariableFont

ROOT = Path(__file__).parent
W, LO, HI, R = 560, 40, 560, 130  # bar cell width, bottom, top, corner radius
LEET = {"a": "@4", "e": "3", "i": "1!|", "l": "1|", "o": "0", "s": "$\u00a7"}
# Only for words of 4+ letters, so "A55" and "c*m" stay visible.
LONG_LEET = {"a": "*", "b": "8", "e": "*", "g": "69", "i": "*", "o": "*", "s": "5", "t": "7+", "u": "*vV"}
# Letters from other alphabets that look Latin, plus Latin ones Unicode does not decompose.
LOOKALIKE = dict(zip("авеікмнорстухѕјøđıłАВЕІКМНОРСТУХЅЈØĐŁ", "abeikmhopctyxsjodilabeikmhopctyxsjodl"))
SEPS = ".-_*,/~\u00b7\u2022"
DASHES = "\u2013\u2014"  # only in the "loose" rules, because "pen\u2014is" is normal prose
SPACES = " \u00a0"
# Symbols that replace a letter, in "+" words of 4+ letters and never as the first letter.
# At the end of a word they must not be followed by a letter, so "cli/src" stays visible.
SYMBOLS = {"c": "<", "i": "/\\", "l": "/\\", "t": "/\\|", "u": "<"}
LAST_SYMBOLS = {"h": "/\\|", "i": "/\\", "l": "/\\|", "t": "/\\|"}
# Letters typed in place of a vowel, in "+" words of 4+ letters: shjt, dqmn.
SWAPS = {"a": "q", "e": "q", "i": "qjly", "o": "q", "u": "qjy"}
NOT_SWAPS = {"piss": "l", "dick": "y", "cunt": "y"}  # "plss" is "please"; Dyck and Cynthia are names
EXTRA = "jqxz"  # one of these typed between two letters: bjitch
# Pieces of listed words that are words themselves. "the pen, is" is not a disguise.
PIECES = set("""ape ar arse as ass blow boo boob bs bull dam dick dil do fag got head hit hole is it itch its job
    lut mother or pe pen puss ra rap re rick se sh tit wan wat who""".split())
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
    # Copies of the separators, used while matching and always turned back afterwards.
    # "skip" copies count as marks, so rules can look straight past them.
    gaps = [cmap[ord(c)] for c in SEPS + DASHES + SPACES]
    skip, mixed = {g: f"skip.{g}" for g in gaps}, {g: f"mixed.{g}" for g in gaps}
    for name, glyph in new.items():
        glyf[name] = glyph
        glyph.recalcBounds(glyf)
        font["hmtx"][name] = (0 if name == "cs.gone" else W, getattr(glyph, "xMin", 0))
        font["gvar"].variations[name] = []
    for g, copy in [*skip.items(), *mixed.items()]:
        order.append(copy)
        glyf[copy] = deepcopy(glyf[g])
        font["hmtx"][copy] = font["hmtx"][g]
        font["gvar"].variations[copy] = deepcopy(font["gvar"].variations.get(g, []))
    gdef = font["GDEF"].table
    marks = [g for g, k in gdef.GlyphClassDef.classDefs.items() if k == 3]
    gdef.GlyphClassDef.classDefs.update({g: 3 for g in skip.values()})
    # Real marks get attachment class 1, so a lookup limited to that class ignores the skip copies and nothing else.
    gdef.MarkAttachClassDef = otTables.MarkAttachClassDef()
    gdef.MarkAttachClassDef.classDefs = {g: 1 for g in marks}
    font.setGlyphOrder(order)
    glyf.glyphOrder = order
    if "HVAR" in font:
        del font["HVAR"]  # optional table; advances still vary through gvar

    def read(name):
        lines = (l.strip() for l in (ROOT / name).read_text().splitlines())
        return {l for l in lines if l and not l.startswith("#")}

    entries, real = read("words.txt"), read("real-words.txt")
    words = {e.strip("+*~=") for e in entries}
    disguised = {e.strip("+*~=") for e in entries if e.startswith("+")}
    anywhere = {e.strip("+*~=") for e in entries if e.endswith("*")}
    ambiguous = {e.strip("+*~=") for e in entries if e.endswith("~")}
    exact = {e.strip("+*~=") for e in entries if e.endswith("=")}
    for w in words:
        if len(w) < 2 or not re.fullmatch("[a-z]+( [a-z]+)*", w):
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

    alike[" "] = list(SPACES)  # for phrases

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
        if "o" in longer:  # hell0
            out.append((None, f"ignore sub {marked} {cls('0')};"))
        for path in sorted({r[:n] for r in longer for n in range(1, DEPTH) if len(r) >= n}):
            if path in longer:
                continue  # already a real word, so leave "hellooo" alone
            nexts = {r[len(path)] for r in longer if r.startswith(path) and len(r) > len(path)}
            stop = cls([c for k, cs in alike.items() if k != " " and k not in nexts for c in cs])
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

    def swapped(w):
        o = options(w)
        return [x + [c for k in SWAPS.get(l, "") if k not in NOT_SWAPS.get(w, "") for c in alike[k]] for l, x in zip(w, o)]

    def padded(w):
        o, extra = options(w), [c for l in EXTRA for c in alike[l]]
        return [o[:i] + [extra] + o[i:] for i in range(1, len(w))]

    def symbols(w):
        """Rules for "f<ck" and "shi/"."""
        o = options(w)
        o = [o[0]] + [x + list(SYMBOLS.get(c, "")) for c, x in zip(w[1:-1], o[1:-1])] + [o[-1] + list(LAST_SYMBOLS.get(w[-1], ""))]
        out = []
        if w[-1] in LAST_SYMBOLS:
            out.append("ignore sub " + " ".join(cls(x) + "'" for x in [*o[:-1], LAST_SYMBOLS[w[-1]]]) + " @L;")
        return out + rules(o, w if w in ambiguous else None)

    def loose(w):
        """Rules for any mix of separators and spaces between the letters: "fuc _k", "fu c k"."""
        o, n = [cls(x) for x in options(w)], len(w)
        for k in range(n - 1, 0, -1):
            if n > 8 and 1 < k < n - 1:
                continue  # too many combinations, and long words mostly contain a shorter one
            for cuts in combinations(range(1, n), k):
                parts = [w[a:b] for a, b in zip((0, *cuts), (*cuts, n))]
                singles = any(len(a) == len(b) == 1 for a, b in zip(parts, parts[1:]))
                if k < n - 1 and not (k > 1 and singles) and all(len(p) == 1 or p in PIECES for p in parts):
                    continue
                if w == "fag":
                    continue  # musical notes
                between = "@GAP" if n > 3 else "@SOLID"
                seq = [y for i, x in enumerate(o) for y in ([between] if i in cuts else []) + [x]]
                marked = " ".join(x + "'" for x in seq)
                if w not in anywhere:
                    yield f"ignore sub {marked} @L;"  # "the pen i saw"
                if parts[0] in ("s", "t", "d", "m"):
                    yield f"ignore sub {cls(chr(39) + chr(0x2019))} {marked};"  # "it's h i t"
                digits = [[x for x in y if x.isdigit()] for y in options(w)]
                if all(digits):
                    yield "ignore sub " + " ".join(y for i, x in enumerate(digits) for y in ([between + "'"] if i in cuts else []) + [cls(x) + "'"]) + ";"
                names = ["cs_start"] + ["cs_mid"] * (len(seq) - 2) + ["cs_end"]
                yield "sub " + " ".join(f"{x}' lookup {p}" for x, p in zip(seq, names)) + ";"

    def lookup(name, items, left):
        # Longest first: an "ignore" for a short word would otherwise block a longer one.
        body = [r for opts, stem in sorted(items, key=lambda x: -len(x[0])) for r in rules(opts, stem)]
        first = ["ignore sub @L @W';"] if left else []
        return [f"lookup {name} useExtension {{", *first, *body, f"}} {name};"]

    def letters_and(chars):
        return "[@L " + cls(chars)[1:]

    def block(name, body):
        return [f"lookup {name} useExtension {{", *body, f"}} {name};"]

    letters = sorted({g for u, g in cmap.items() if unicodedata.category(chr(u))[0] in "LM"})
    src = [c for cs in alike.values() for c in cs] + list("0123456789@$!|+<\\\u00a7" + SEPS + SPACES)
    fea = ["languagesystem DFLT dflt; languagesystem latn dflt; languagesystem cyrl dflt;",
           f"@L = [{' '.join(letters)}];", f"@SRC = {cls(src)};", "@W = [@L @SRC];",
           f"@SEP = {cls(SEPS + DASHES)};", f"@SPACE = {cls(SPACES)};", f"@SKIP = [{' '.join(skip.values())}];",
           f"@MIXED = [{' '.join(mixed.values())}];", "@SOLID = [@SEP @MIXED];", "@GAP = [@SOLID @SPACE];",
           "@HIDE = [@SRC @SOLID];"]
    for p in ("start", "mid", "end"):
        fea.append(f"lookup cs_{p} {{ sub @HIDE by cs.{p}; }} cs_{p};")
    # Browsers reuse shaped glyphs while typing. This matches every neighbouring pair and
    # changes nothing, which marks words as unsafe to split so they are reshaped in full.
    fea.append("lookup join { ignore sub @W @W'; } join;")
    check = lambda w, stem: stem if w in ambiguous else None
    fea += lookup("whole", [(options(w), check(w, w)) for w in sorted(words - anywhere - exact)], True)
    for_exact = []
    for w in sorted(exact, key=lambda w: (-len(w), w)):  # plain letters only: "Ng\u0101" is M\u0101ori and "H03" is a part number
        s = [cls(c + c.upper()) for c in w]
        parts = ["cs_start"] + ["cs_mid"] * (len(s) - 2) + ["cs_end"]
        for_exact.append("ignore sub " + " ".join(f"{x}'" for x in s) + f" {letters_and('0123456789')};")
        for_exact.append("sub " + " ".join(f"{x}' lookup {p}" for x, p in zip(s, parts)) + ";")
    fea += block("exact", ["ignore sub @L @W';", *for_exact])
    fea += lookup("split", [(o, check(w, w)) for w in sorted(disguised) for o in split(w)], True)
    fea += lookup("stretched", [(o, check(w, p)) for w in sorted(disguised - anywhere) for o, p in stretched(w)], True)
    fea += lookup("anywhere", [(o, None) for w in sorted(anywhere)
                               for o in [options(w), *(x for x, _ in stretched(w) if w in disguised)]], False)
    longish = sorted((w for w in disguised if len(w) > 3), key=lambda w: (-len(w), w))
    for name, make in (("swapped", lambda w: [(swapped(w), check(w, w))]), ("padded", lambda w: [(o, None) for o in padded(w)])):
        fea += lookup(name, [x for w in longish if w not in anywhere for x in make(w)], True)
        fea += lookup(name + "_any", [x for w in longish if w in anywhere for x in make(w)], False)
    fea += block("symbols", [f"ignore sub {letters_and('/.:' + chr(92))} @W';", *(r for w in longish for r in symbols(w))])
    # Boil each run of separators down to one glyph, so "loose" needs one rule per split.
    fea.append(f"lookup to_skip {{ {' '.join(f'sub {g} by {c};' for g, c in skip.items())} }} to_skip;")
    fea.append(f"lookup to_mixed {{ {' '.join(f'sub {g} by {c};' for g, c in mixed.items())} }} to_mixed;")
    fea.append("lookup gaps { sub [@SEP @SPACE @SKIP @MIXED] [@SEP @SPACE]' lookup to_skip; "
               "sub @SEP' lookup to_mixed [@SEP @SPACE]; sub @SPACE' lookup to_mixed @SEP; "
               "sub @SPACE' lookup to_mixed @SPACE @SEP; } gaps;")
    fea += block("loose", [f"lookupflag MarkAttachmentType [{' '.join(marks)}];", "ignore sub @L @W';",
                           *(r for w in sorted(disguised, key=lambda w: (-len(w), w)) for r in loose(w))])
    fea.append("lookup cover { sub [cs.start cs.mid] @SKIP' lookup skip_mid; } cover;")
    fea.insert(-1, "lookup skip_mid { sub @SKIP by cs.mid; } skip_mid;")
    fea.append(f"lookup restore {{ {' '.join(f'sub {c} by {g};' for m in (skip, mixed) for g, c in m.items())} }} restore;")
    # Hide letters typed straight after a hidden word, then move the rounded end cap to the last one.
    fea.append("lookup cs_tail { sub @W by cs.end; } cs_tail;")
    fea.append("lookup tail { sub [cs.start cs.mid cs.end] @L' lookup cs_tail; } tail;")
    fea.append("lookup cs_join { sub cs.end by cs.mid; } cs_join;")
    fea.append("lookup caps { sub cs.end' lookup cs_join cs.end; } caps;")
    names = ("join", "whole", "exact", "split", "stretched", "anywhere", "swapped", "swapped_any", "padded", "padded_any",
             "symbols", "gaps", "loose", "cover", "restore", "tail", "caps")
    uses = " ".join(f"lookup {n};" for n in names)
    # ccmp stays on when letter-spacing or user settings switch calt off.
    fea += [f"feature ccmp {{ {uses} }} ccmp;", f"feature calt {{ {uses} }} calt;",
            "feature ss01 { sub [cs.start cs.mid cs.end] by cs.gone; } ss01;"]
    del font["GSUB"]
    addOpenTypeFeaturesFromString(font, "\n".join(fea), tables=["GSUB"])

    # Styled letters such as U+1D42D draw as plain letters, so every rule covers them. Some of
    # these alphabets have holes that Unicode filled earlier, in the Letterlike Symbols block.
    full = dict(cmap)
    for u in [*range(0x1D400, 0x1D800), *range(0x2100, 0x2150)]:
        c = unicodedata.normalize("NFKD", chr(u))
        if u not in full and len(c) == 1 and c.isascii() and c.isalnum() and "<font>" in unicodedata.decomposition(chr(u)):
            full[u] = cmap[ord(c)]
    table = CmapSubtable.newSubtable(12)
    table.platformID, table.platEncID, table.language, table.cmap = 3, 10, 0, full
    font["cmap"].tables.append(table)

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
    font = TTFont(ROOT / "dist/Childsafe.ttf")  # reuses the compiled tables, which are slow to build
    font.flavor = "woff2"
    font.save(ROOT / "dist/Childsafe.woff2")
    print(f"built {len(words)} words: {len(anywhere)} anywhere, {len(ambiguous)} ambiguous")


main()
