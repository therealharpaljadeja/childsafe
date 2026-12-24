"""Shape text with HarfBuzz (and CoreText if available) and check what is hidden."""
import json, os, re, subprocess
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
FONT = str(Path(__file__).parent / "dist/Childsafe.ttf")

JOBS = min(8, os.cpu_count() or 1)

def bulk(lines, *extra, font=FONT):
    """Shape many lines, split over a few hb-shape processes. Returns one output line for each."""
    def run(part):
        r = subprocess.run(["hb-shape", *extra, f"--font-file={font}", "--text-file=-"],
                           input="\n".join(part) + "\n", capture_output=True, text=True, check=True)
        return r.stdout.splitlines()
    size = max(1, -(-len(lines) // JOBS))
    with ThreadPoolExecutor(JOBS) as pool:
        out = [l for part in pool.map(run, [lines[i:i + size] for i in range(0, len(lines), size)]) for l in part]
    assert len(out) == len(lines)
    return out

def masked(texts, shaper, *extra, font=FONT):
    out = [json.loads(l) for l in bulk(texts, f"--shaper={shaper}", "--output-format=json", *extra, font=font)]
    return [("".join("#" if g["g"].startswith("cs.") else t[g["cl"]] for g in gs), gs) for t, gs in zip(texts, out)]

CASES = {"shittier": "########", 
    "gangbang": "########", "gangbangg": "#########", "gangbangggggg you": "############# you", "GANGBANGG": "#########",
    "xgangbangx": "x#########", "shitx": "#####", "shitttttttt": "###########", "assg": "####", "cockkkkkkkkk": "############",
    "dickxyz": "#######", "fuckyou ok": "####### ok", "bitchass": "########", "titsx": "#####", "sexx": "####",
    "Oh ShIt, ok": "Oh ####, ok", "sh!t $hit sh1t 5hit shi7": "#### #### #### #### ####",
    "f*ck fvck f\u00fcck": "#### #### ####", "a$$ @ss": "### ###", "unfuckingreal": "un###########",
    "(ass)": "(###)", "ass's": "###'s", "damn_it": "####_it", "fuck you ": "#### you ",
    "f u c k you": "####### you", "s.h.i.t": "#######", "f-u-c-k": "#######", "fu ck": "#####", "sh.it": "#####",
    "shiiit": "######", "fuuuuck": "#######", "fuckkk": "######", "asssss": "######", "fuuucking": "#########", "sshhiitt": "########", "f  u  c  k": "##########", "f\u200buck": "####",
    "b!tch": "#####", "d1ck": "####", "p0rn": "####", "hell": "####",
}
SAFE = ["hellooo", "helllo", "assets", "assume", "Assam", "cockpit", "Hitchcock", "cumin", "cumulative", "dickens",
        "button", "butter", "analytics", "Pakistan", "retardant", "sextant", "Sexton", "title", "titanium", "prickly",
        "twinkle", "shatter", "spice", "scrape", "therapy", "associate", "hella", "crape", "turducken", "nuder",
        "poorness", "Agapornis", "class", "Scunthorpe", "shiitake", "shitake", "assassin", "cocktail", "peacock", "Dickens", "hello", "he'll",
        "snigger", "cucumber", "document", "scrap", "rapper", "rapping", "rappel", "Shiite", "shtick", "$455", "A55", "c*m", "shi", "Hello world!",
        "80085", "assess", "Essex", "as soon as", "a b c d", "f a g", "grape", "therapist", "shell", "Sussex",
        "analysis", "titan", "2024-12-23", "3.14159", "harass", "pass it", "https://example.com/assets/class.js"]
# Cases reported by people who tried the font.
HIDDEN = ["fuc _k", "fu c k", "fuc_k", "f u c k", "b*i*t*c*h", "f _ u _ c _ k", "f. u. c. k", "fuc\u00a0_k", "s - h - i - t", "f\u2013u\u2013c\u2013k",
          "shi t", "fu_ c_ k", "f<ck", "shi/", "bitc/", "as\u00a7", "sh/t", "fu<k",
          "fugk", "shjt", "qsshqle", "bjitch", "njgger", "dqmn", "fqg", "bqstard", "crqp", "retqrd", "prlck", "jackqss", "dlckhead",
          "fqggot", "fuycking", "gnigger", "fack", "facking", "Facked", "SHJT",
          "\U0001d564\U0001d559\U0001d55a\U0001d565", "\U0001d42c\U0001d421\U0001d422\U0001d42d", "\U0001d41f\U0001d42e\U0001d41c\U0001d424",
          "nga", "hoe", "hoes", "HOE", "skunt", "kys", "kill yourself", "Kill Yourself", "lick my balls", "suck my balls", "hell"]
CASES.update({s: "#" * len(s) for s in HIDDEN})
CASES.update({"b *i* t *c* *h*": "#" * 14 + "*", "i can fucking bypass this shit": "i can ####### bypass this ####",
              "how the hell does it work?": "how the #### does it work?", "hell, hello": "####, hello", "you fu c k ok": "you ###### ok"})
SAFE += ["Hello", "HELLO", "hello there", "hell0", "hellos", "hel lo", "hel", "this",
         "and/or", "a/b", "src/cli/main.py", "cli/src", "but/and", "C:\\tools\\bin", "a < b", "if x<c then", "\u00a7 5", "/usr/local/shi/x", "https://shi.example/cli/",
         "bigger", "digger", "trigger", "fact", "facts", "face", "quack", "shack", "Fackler", "plss",
         "ngaio", "tonga", "manga", "conga", "Ng\u0101 Puhi", "shoe", "shoes", "hoeing", "hoedown", "phoenix", "Tahoe", "hoed",
         "balls", "kill", "yourself", "lick my wounds", "skunk", "the pen is", "the pen, is", "the pen *is* mightier", "the pen i saw", "pen\u2014is",
         "vitamin c, rap", "p or n", "it's h it", "as, soon - as", "x, y, z", "a, b, c", "f, a, g", "so... it is - as we said ~ fine", "sh, it's late", "80085", "8 0 0 8", "Cynthia"]
CASES.update({s: s for s in SAFE})
CASES.update({f"{s} it": f"{s} it" for s in SAFE if s.isalpha()})  # what follows must not matter
# Misspellings and censored spellings common on forums, and the real words and names closest to them.
MISSPELLED = """qsshole bjtch fucc fuccboi fuckboi phuq fkn fking fked fxck fuvk clusterfuk mfer muthafuka batshit
    chickenshit dogshit gobshite bullsht dipsht shiet sharted ahole ashole jackazz dumbazz biotch beyotch beeyotch btch bicth
    kunt qunt thundercunt dikhead choad pussi pxssy nigguh niqqa nibba rtard retarted libtard fucktard faggy feggit fgt thot
    seggs smexy noods masterbate orgasim pedo dbag bollox cuck f#ck f%ck f&ck f^ck sh#t sh%t d#ck p%ssy f-ck f_ck f.ck f@ck
    f'ck f\u2019ck f-cking sh-t sh.t sh't b-tch b@tch c-nt c@nt""".split() + ["kill ur self", "neck yourself", "jerk off", "blow job"]
CASES.update({s: "#" * len(s) for s in MISSPELLED})
KEPT = """niggardly Gilford Gilfoyle Bastida Faget Nigg Wigger raped muzzier Peniza betcha Betchworth Shiatsu Shizuka Fawkes Fuchs
    Japan Japanese Thoth cuckoo tardy tardis fapiao regarded nigella nigh Nigeria pedometer pedology pedal
    Krapp Sheetz chitchat R&D AT&T S&P Q&A C# #hello t.ts sh.exe 100% a^b""".split()
CASES.update({s: s for s in KEPT + ["jerk offer", "https://x.com/a%20b?c=d&e=f#top", "we'll", "that'll do", "rock 'n' roll"]})
# CoreText splits text where the alphabet changes, so mixed-alphabet spellings only work in HarfBuzz.
OT_ONLY = {"\u0455hit": "####", "fu\u0441k": "####"}
available = subprocess.run(["hb-shape", "--list-shapers"], capture_output=True, text=True).stdout.split()
fails = 0
for shaper in [s for s in ("ot", "coretext") if s in available]:
    cases = {**CASES, **(OT_ONLY if shaper == "ot" else {})}
    for (text, want), (got, _) in zip(cases.items(), masked(list(cases), shaper)):
        if got.replace("\u200b", "") != want:
            fails += 1
            print(f"FAIL {shaper}: {text!r} -> {got!r}, want {want!r}")
    got = masked(["shit"], shaper, "--features=-calt,-liga")[0][0]
    if got != "####":
        fails += 1; print(f"FAIL {shaper}: calt off -> {got}")
    glyphs = masked(["shit"], shaper, "--features=ss01")[0][1]
    if sum(g["ax"] for g in glyphs):
        fails += 1; print(f"FAIL {shaper}: ss01 does not collapse")
    got = masked(["a - b, c"], shaper)[0][1]  # the working copies of separators must not leak out
    if any(g["g"].startswith(("skip.", "mixed.")) or not g["ax"] for g in got):
        fails += 1; print(f"FAIL {shaper}: separators not restored")
    print(f"{shaper}: checked {len(cases) + 3}")
NOT_WORDS = {"-pique-niqu", "-pique niqu", "-piques-niqu"}  # stems, not whole words
# The other languages: (font, lines where the words in [brackets] must be hidden, lines that must stay visible).
LANGUAGES = {
    "es": ("Spanish", ["[puta] madre", "[maldita] sea", "[MALDITO]", "eres [imb\u00e9cil]", "[imbecil]", "qu\u00e9 [mierda]", "[co\u00f1o]", "[CO\u00d1O]",
        "[cabr\u00f3n]", "[cabron]", "[gilipollas]", "[p.u.t.a]", "[m i e r d a]", "[m1erda]", "[mlerda]", "[mieeeerda]", "[puuuta]", "[putaaaaaaa]",
        "hijo de [puta]", "[concha de tu madre]", "[j\u00f3dete]", "[pendejos]", "[culo]", "[fuck]", "[fuc _k]", "[p*ta]", "[\U0001d429\U0001d42e\U0001d42d\U0001d41a]"],
       ["a\u00f1o", "feliz a\u00f1o nuevo", "ano", "cono", "un cono de helado", "conos", "concha", "culto", "culpa", "c\u00falmine", "Culiac\u00e1n", "computadora",
        "disputa", "putativo", "reputaci\u00f3n", "diputada", "polluelo", "pollo", "follaje", "folleto", "pu\u00f1etazo", "vergara", "Vergara", "verg\u00fcenza",
        "calcular", "ridículo", "anal\u00edtico", "an\u00e1lisis", "zorro", "Sexo: masculino", "sexto", "Jodie", "Jody", "pinche de cocina", "Pit\u00e1goras", "marcar",
        "cagayan", "retraso", "penetrar", "Pen\u00e9lope", "tetera", "coraje", "hola, \u00bfqu\u00e9 tal?", "con", "a, e, o", "y o u", "Titicaca", "ojal\u00e1", "chingolo"]),
    "pt": ("Portuguese", ["que [merda]", "[puta] que pariu", "[foda]-se", "[porra]", "[caralho]", "[cuz\u00e3o]", "[cuzao]", "[coc\u00f4]", "[COC\u00d4]", "vai tomar no [cu]",
        "[fodeu]", "[viado]", "[m3rda]", "[m.e.r.d.a]", "[p o r r a]", "[merdaaaa]", "[pqrra]", "[babaca]", "[fuck]", "[buceta]", "[maldito]"],
       ["coco", "\u00e1gua de coco", "cocos", "curso", "cuidado", "cubo", "viaduto", "veado", "pinto", "bicha", "saco", "disputa", "deputado", "computador", "reputa\u00e7\u00e3o",
        "c\u00e1gado", "merenda", "Mercado", "foodie", "forro", "corpo", "sexo", "sexta-feira", "an\u00e1lise", "conaque", "cadeira", "porto",
        "retardador", "pedal", "ol\u00e1, tudo bem?", "Vlado", "escrita", "o a e", "penitenci\u00e1ria"]),
    "fr": ("French", ["quelle [merde]", "[putain]", "[encul\u00e9]", "[encule]", "[ENCUL\u00c9]", "sale [con]", "[connard]", "[conne]", "fils de [pute]", "[salope]", "[p\u00e9d\u00e9]", "[ta gueule]",
        "[nique] ta m\u00e8re", "[m3rde]", "[m e r d e]", "[merdeeee]", "[p.u.t.e]", "[mjerde]", "[puuute]", "[cul]", "[chiant]", "[fuck]", "[shit]", "[couilles]", "d'[encul\u00e9]"],
       ["salopette", "une salopette bleue", "baiser", "un baiser", "baisse", "baisser", "baiss\u00e9", "concert", "confiture", "content", "Connery", "connexion", "conna\u00eetre", "chien", "chat", "chatte",
        "chianti", "cul-de-sac", "cul de sac", "culs-de-sac", "chili con carne", "Comic-Con", "Joy-Con", "pique-nique", "Pique-niquer", "un pique nique", "flotte", "coquille", "coquillage",
        "chique", "bitte", "byte", "Poutine", "Putin", "dispute", "r\u00e9putation", "ordinateur", "culture", "calcul", "ridicule", "branle-bas", "5h17", "\u00e0 15h17", "05h17",
        "la mer de Chine", "p\u00e9dale", "d\u00e9connecter", "p\u00e9ninsule", "zone", "g\u00e2teau", "Bouillon", "Rio Negro", "\u00e7a va ?", "\u0153uf", "a \u00e0 y"]),
    "de": ("German", ["so eine [Schei\u00dfe]", "[Scheisse]", "[SCHEISSE]", "[Schei\u00dfkerl]", "[Arschloch]", "[Arschl\u00f6cher]", "Riesen[arschloch]", "[Hurensohn]", "[Fotze]", "[ficken]", "ge[fickt]", "[verdammt]",
        "[Wichser]", "[M\u00f6se]", "[verpiss] dich", "[halt die Fresse]", "[a r s c h]", "[f.i.c.k]", "[sch3isse]", "[Scheeeeisse]", "[Arschlochhh]", "[fjck]", "[fuck]", "[Miststück]", "[Missgeburt]"],
       ["Mose", "Moses", "schwul", "schw\u00fcl", "Vogel", "die V\u00f6gel", "V\u00f6geln", "dick", "dicker", "Marsch", "Barsch", "harsch", "Arsenal", "Uhren", "Hurrikan", "nutzte", "nutzten", "nutzen", "Nuss",
        "Kakerlake", "Pistazie", "Pissoir", "schlampig", "Schwanz", "Scheibe", "scheinen", "Schein", "Kampfzicke", "Pacific", "Analyse", "Shitstorm", "Spaghetti", "spastisch",
        "Bastardschildkr\u00f6te", "Fotzelschnitten", "Negev", "Stra\u00dfe", "gr\u00fc\u00dfen", "Hallo, wie geht's?"]),
}
for code, (name, hide, keep) in LANGUAGES.items():
    root = Path(__file__).parent
    font = str(root / f"dist/Childsafe{name}.ttf")
    want = {re.sub(r"[\[\]]", "", s): re.sub(r"\[(.*?)\]", lambda m: "#" * len(m[1]), s) for s in hide}
    want.update({s: s for s in keep})
    want.update({f"{s} a": f"{s} a" for s in keep if s.isalpha()})
    listed = [l.strip() for f in (code, "shared") for l in open(root / f"languages/{f}.txt", encoding="utf-8")]
    entries = [l.strip("+*~=") for l in listed if l and l[0] not in "#-"]
    want.update({f: "#" * len(w) for w in entries for f in (w, w.upper(), w.capitalize()) if len(f) == len(w)})
    want.update({l[1:]: l[1:] for l in listed if l.startswith("-") and l[-1] != "-" and l not in NOT_WORDS})
    for shaper in [s for s in ("ot", "coretext") if s in available]:
        for (text, w), (got, _) in zip(want.items(), masked(list(want), shaper, font=font)):
            if got != w:
                fails += 1
                print(f"FAIL {code} {shaper}: {text!r} -> {got!r}, want {w!r}")
    print(f"{name}: checked {len(want)}")
# Every listed word must be hidden in each case style.
words = sorted({l.strip().strip("+*~=") for l in open(Path(__file__).parent / "words.txt") if l.strip() and l[0] != "#"})
names_only = ("--no-positions", "--no-clusters")
forms = [f(w) for w in words for f in (str, str.upper, str.title)]
for w, out in zip(forms, bulk(forms, *names_only), strict=True):
    if out.count("cs.") != len(w):
        fails += 1; print(f"FAIL not hidden: {w}")
print(f"word list: checked {len(forms)}")
# Ordinary dictionary words that get hidden, for a human to review.
d = Path("/usr/share/dict/words")
if d.exists():
    real = d.read_text().split()
    shaped = bulk(real, *names_only)
    hit = [w for w, out in zip(real, shaped, strict=True) if "cs." in out and not any(b in w.lower() for b in words)]
    print(f"dictionary: {len(hit)} of {len(real)} hidden without containing a listed word:", *hit)
    odd = [w for w, out in zip(real, shaped, strict=True) if "cs." in out and any(b in w.lower() for b in words)
           and not any(w.lower() in (b, b + "s") for b in words)]
    print(f"dictionary: {len(odd)} hidden because they contain a listed word:", *odd)
raise SystemExit(f"{fails} failed" if fails else 0)
