# /// script
# dependencies = ["fonttools[woff]", "uharfbuzz"]  # uharfbuzz makes saving faster
# ///
"""Build Childsafe: Nunito Sans plus contextual substitutions that hide curse words."""
import re
import sys
import unicodedata
from concurrent.futures import ProcessPoolExecutor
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
# Vowels blanked out with a symbol, in words of 4+ letters: f#ck, sh%t.
for _c in "aeiou":
    LONG_LEET[_c] += "#%&^"
# The same with punctuation, f-ck and sh.t, only where the result is never a file name or an address.
CENSORED = {w: "-_.@'\u2019" for w in ("fuck", "fucker", "fucking", "shit", "bitch", "cunt")}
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
# The same kind of exceptions for the other languages, as {entry: letters not to use}.
# Each one is there because it made a real word or a name disappear.
NOT_SWAPS |= {"puton": "y", "culia": "l", "viado": "l", "viados": "l", "vadia": "j", "vadias": "j", "fiotte": "l",
              "couille": "q", "chieu": "ql", "bite": "y", "bites": "y", "nique": "y", "conneri": "y"}
NOT_DOUBLED = {"fode": "od", "fodi": "o", "bite": "t", "bites": "t", "baise": "s", "baisee": "s", "baisees": "s",
               "baises": "s", "baisez": "s", "baiseur": "s", "pute": "t", "putes": "t", "con": "o", "cons": "o"}
NOT_EXTRA = {"nutte": "z", "nutten": "z", "fick": "z", "couille": "q"}
# Pieces of listed words that are words themselves. "the pen, is" is not a disguise.
PIECES = set("""ape ar arse as ass blow boo boob bs bull dam dick dil do fag got head hit hole is it itch its job
    lut mother or pe pen puss ra rap re rick se sh tit wan wat who""".split())
DEPTH = 3  # letters after an ambiguous word to check against real words
MAX_STRETCH = 4  # extra copies of one letter


# Each language is its own font, because one language's swear word is another's normal word:
# "con" is rude in French and means "with" in Spanish. "own" letters are never treated as an
# accented form of a plain one, so Spanish "ano" leaves "a\u00f1o" alone.
LANGUAGES = {
    "en": ("Childsafe", ""),
    "es": ("Childsafe Spanish", "\u00f1"),
    "pt": ("Childsafe Portuguese", ""),
    "fr": ("Childsafe French", ""),
    "de": ("Childsafe German", "\u00e4\u00f6\u00fc\u00df"),
}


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


def read(name):
    lines = (l.strip() for l in (ROOT / name).read_text(encoding="utf-8").splitlines())
    return {l for l in lines if l and not l.startswith("#")}


def build(code):
    family, own = LANGUAGES[code]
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

    shared = set()  # English words that people also use in the other languages
    if code == "en":
        entries, real = read("words.txt"), read("real-words.txt")
    else:
        shared = read("languages/shared.txt")
        lines = read(f"languages/{code}.txt")
        real = {l[1:] for l in lines if l.startswith("-")}
        entries = {l for l in lines if not l.startswith("-")} | shared
        shared = {e.strip("+*~=") for e in shared}
    words = {e.strip("+*~=") for e in entries}
    disguised = {e.strip("+*~=") for e in entries if e.startswith("+")}
    anywhere = {e.strip("+*~=") for e in entries if e.endswith("*")}
    ambiguous = {e.strip("+*~=") for e in entries if e.endswith("~")}
    exact = {e.strip("+*~=") for e in entries if e.endswith("=")}
    for w in words:
        if len(w) < 2 or w != w.lower() or not w.replace(" ", "").isalpha() or w != " ".join(w.split()):
            raise SystemExit(f"bad entry for {code}: {w!r}")
    for w in list(ambiguous):  # plurals; other words already hide whatever follows
        if not w.endswith("s"):
            words.add(w + "s"); ambiguous.add(w + "s")

    alike = {}
    for u in cmap:
        c = chr(u)
        base = LOOKALIKE.get(c) or unicodedata.normalize("NFKD", c)[0].lower()
        if unicodedata.category(c)[0] == "L" and base.isascii() and base.isalpha() and c.lower() not in own:
            alike.setdefault(base, []).append(c)

    alike[" "] = list(SPACES)  # for phrases
    # In a word list, a plain letter also covers its accents, and an accented one covers only itself.
    for c in own:
        alike[c] = [c, c.upper()] if len(c.upper()) == 1 else [c, "\u1e9e"]  # capital sharp s
    accented = {c: [c, c.upper()] for w in words for c in w if c not in alike}
    forms = lambda c: alike.get(c) or accented[c]

    letters = sorted({g for u, g in cmap.items() if unicodedata.category(chr(u))[0] in "LM"})

    plain = lambda t: "".join(c if c in own else unicodedata.normalize("NFD", c)[0] for c in t)
    guarded = {}  # entry: real words and phrases around it that need a rule of their own
    for w in words if code != "en" else []:
        for r in sorted(real):
            i = r.find(w)
            after = r[i + len(w):i + len(w) + 1]
            if (i > 0 and not r[i - 1].isalpha()) or (i == 0 and after and not after.isalpha()) or (
                    i < 0 and plain(r).startswith(w) and len(r) > len(w)):
                guarded.setdefault(w, []).append(r)

    def cls(chars):
        return "[" + " ".join(sorted({cmap[ord(x)] for x in chars if ord(x) in cmap})) + "]"

    def options(w):
        return [forms(c) + list(LEET.get(c, "")) + (list(LONG_LEET.get(c, "")) if len(w) > 3 else [])
                + (list(CENSORED.get(w, "")) if c in "aeiou" else []) for c in w]

    def follow(stem, marked):
        """Rules that keep an ambiguous stem visible while it can still become a real word."""
        longer = {r[len(stem):] for r in real if r.startswith(stem) and r != stem and r[len(stem)].isalpha()}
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
            out.append((marked, " ".join(cls(forms(c)) for c in path) + " " + stop))
        out.append((None, f"ignore sub {marked} {cls([c for f in {r[0] for r in longer} for c in forms(f)])};"))
        return out

    def rules(opts, stem=None, word=None, grown=False):
        """Hide the sequence. With a stem, check what follows it against the real words.
        "word" is the entry it comes from, if that has an exact end or real phrases to respect."""
        s = [cls(o) for o in opts]
        out = []
        digits = [[x for x in o if x in "0123456789" or x in SEPS + " "] for o in opts]
        if all(digits):  # "80085" is a number
            out.append("ignore sub " + " ".join(cls(d) + "'" for d in digits) + ";")
        marked = " ".join(g + "'" for g in s)
        if word in exact:  # a stretched "putaaaa" may go on with the same letter
            same = {cmap[ord(c)] for c in forms(word[-1])} if grown else set()
            out.append(f"ignore sub {marked} [{' '.join(g for g in letters if g not in same)}];")
        for r in guarded.get(word, []) if len(s) == len(word or "") else []:
            spell = lambda t: " ".join(cls(alike.get(c, c)) for c in t)
            i = r.index(word) if word in r else -1
            if i < 0:  # "c\u00e1gado": the accent makes it another word
                own_accent = " ".join(cls(forms(p) if p == q else [q, q.upper()]) + "'" for p, q in zip(word, r))
                out.append(f"ignore sub {own_accent} {spell(r[len(word):])};")
            elif i:  # "pique-nique"
                out.append(f"ignore sub {spell(r[:i])} {marked} {spell(r[i + len(word):])};")
            else:  # "cul-de-sac"
                out.append(f"ignore sub {marked} {spell(r[len(word):])};")
        if word == "shit" and code != "en":  # 5h17 is a time of day in French
            out.append(f"ignore sub {cls('5')}' {cls('hH')}' {cls('1')}' {cls('7')}';")
        parts = ["cs_start"] + ["cs_mid"] * (len(s) - 2) + ["cs_end"]
        hide = " ".join(f"{g}' lookup {p}" for g, p in zip(s, parts))
        if stem:
            for m, rest in follow(stem, marked):
                out.append(f"sub {hide} {rest};" if m else rest)
        out.append(f"sub {hide};")
        return out

    def stretched(w):
        o = options(w)
        for i, c in enumerate(w):
            if i and w[i - 1] == c:
                continue
            most = MAX_STRETCH
            if code != "en":  # keeps the fonts small enough to build
                if i == len(w) - 1 and w not in exact and w not in ambiguous:
                    continue  # already hidden, whatever follows it
                most = MAX_STRETCH if c in "aeiou" else 1
            for n in range(1, most + 1):
                if n == 1 and c in NOT_DOUBLED.get(w, ""):
                    continue
                yield o[:i] + [forms(c)] * n + o[i:], w[:i] + c * n + w[i:]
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
        o, extra = options(w), [c for l in EXTRA if l not in NOT_EXTRA.get(w, "") for c in alike[l]]
        return [o[:i] + [extra] + o[i:] for i in range(1, len(w))]

    def symbols(w):
        """Rules for "f<ck" and "shi/"."""
        o = options(w)
        o = [o[0]] + [x + list(SYMBOLS.get(c, "")) for c, x in zip(w[1:-1], o[1:-1])] + [o[-1] + list(LAST_SYMBOLS.get(w[-1], ""))]
        out = []
        if w[-1] in LAST_SYMBOLS:
            out.append("ignore sub " + " ".join(cls(x) + "'" for x in [*o[:-1], LAST_SYMBOLS[w[-1]]]) + " @L;")
        return out + rules(o, *check(w, w))

    def loose(w):
        """Rules for any mix of separators and spaces between the letters: "fuc _k", "fu c k"."""
        o, n = [cls(x) for x in options(w)], len(w)
        for k in range(n - 1, 0, -1):
            if n > (8 if code == "en" else 5) and 1 < k < n - 1:
                continue  # too many combinations, and long words mostly contain a shorter one
            for cuts in combinations(range(1, n), k):
                parts = [w[a:b] for a, b in zip((0, *cuts), (*cuts, n))]
                singles = any(len(a) == len(b) == 1 for a, b in zip(parts, parts[1:]))
                if k < n - 1 and not (k > 1 and singles) and all(len(p) == 1 or p in PIECES for p in parts):
                    continue
                # There is no list of pieces for the other languages, so ask for two single letters
                # in a row. Two vowels don't count, because "a", "e", "o" and "y" can be words.
                if code != "en" and w not in shared and k < n - 1 and not (k > 1 and any(
                        len(a) == len(b) == 1 and not {a, b} <= set("aeiouy") for a, b in zip(parts, parts[1:]))):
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
        body = [r for opts, *info in sorted(items, key=lambda x: -len(x[0])) for r in rules(opts, *info)]
        first = ["ignore sub @L @W';"] if left else []
        return [f"lookup {name} useExtension {{", *first, *body, f"}} {name};"]

    def letters_and(chars):
        return "[@L " + cls(chars)[1:]

    def block(name, body):
        return [f"lookup {name} useExtension {{", *body, f"}} {name};"]

    src = [c for cs in [*alike.values(), *accented.values()] for c in cs] + list("0123456789@$!|+<\\\u00a7#%&^'\u2019" + SEPS + SPACES)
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
    check = lambda w, stem, grown=False: (stem if w in ambiguous else None, w, grown)
    fea += lookup("whole", [(options(w), *check(w, w)) for w in sorted(words - anywhere - (exact - disguised))], True)
    for_exact = []
    for w in sorted(exact - disguised, key=lambda w: (-len(w), w)):  # plain letters only: "Ng\u0101" is M\u0101ori and "H03" is a part number
        s = [cls(c + c.upper()) for c in w]
        parts = ["cs_start"] + ["cs_mid"] * (len(s) - 2) + ["cs_end"]
        for_exact.append("ignore sub " + " ".join(f"{x}'" for x in s) + f" {letters_and('0123456789')};")
        for_exact.append("sub " + " ".join(f"{x}' lookup {p}" for x, p in zip(s, parts)) + ";")
    fea += block("exact", ["ignore sub @L @W';", *for_exact])
    fea += lookup("split", [(o, *check(w, w)) for w in sorted(disguised) for o in split(w)], True)
    fea += lookup("stretched", [(o, *check(w, p, True)) for w in sorted(disguised - anywhere) for o, p in stretched(w)], True)
    fea += lookup("anywhere", [(o, None) for w in sorted(anywhere)
                               for o in [options(w), *(x for x, _ in stretched(w) if w in disguised)]], False)
    longish = sorted((w for w in disguised if len(w) > 3), key=lambda w: (-len(w), w))
    for name, make in (("swapped", lambda w: [(swapped(w), *check(w, w))]), ("padded", lambda w: [(o, None, w) for o in padded(w)])):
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

    file = family.replace(" ", "")
    names = font["name"]
    for i in (16, 17, 21, 22):
        names.removeNames(nameID=i)
    for i, text in {1: family, 2: "Regular", 3: f"{file}-Regular", 4: f"{family} Regular", 6: f"{file}-Regular", 25: file}.items():
        names.setName(text, i, 3, 1, 0x409)
    font["OS/2"].usWeightClass = 400
    font["OS/2"].fsSelection = font["OS/2"].fsSelection & ~0x21 | 0x40
    font["head"].macStyle = 0
    (ROOT / "dist").mkdir(exist_ok=True)
    font.save(ROOT / f"dist/{file}.ttf")
    font = TTFont(ROOT / f"dist/{file}.ttf")  # reuses the compiled tables, which are slow to build
    font.flavor = "woff2"
    font.save(ROOT / f"dist/{file}.woff2")
    print(f"{family}: built {len(words)} words: {len(anywhere)} anywhere, {len(ambiguous)} ambiguous")


if __name__ == "__main__":  # build.py [en es ...]
    with ProcessPoolExecutor(4) as pool:
        list(pool.map(build, sys.argv[1:] or LANGUAGES))
