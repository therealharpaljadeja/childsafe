"""Shape text with HarfBuzz (and CoreText if available) and check what is hidden."""
import json, subprocess
from pathlib import Path
FONT = str(Path(__file__).parent / "dist/Childsafe.ttf")

def masked(text, shaper, *extra):
    r = subprocess.run(["hb-shape", f"--shaper={shaper}", "--output-format=json", *extra,
                        f"--font-file={FONT}", f"--text={text}"], capture_output=True, text=True, check=True)
    glyphs = json.loads(r.stdout)
    return "".join("#" if g["g"].startswith("cs.") else text[g["cl"]] for g in glyphs), glyphs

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
CASES.update({s: s for s in SAFE})
# CoreText splits text where the alphabet changes, so mixed-alphabet spellings only work in HarfBuzz.
OT_ONLY = {"\u0455hit": "####", "fu\u0441k": "####"}
available = subprocess.run(["hb-shape", "--list-shapers"], capture_output=True, text=True).stdout.split()
fails = 0
for shaper in [s for s in ("ot", "coretext") if s in available]:
    for text, want in {**CASES, **(OT_ONLY if shaper == "ot" else {})}.items():
        got, _ = masked(text, shaper)
        if got.replace("\u200b", "") != want:
            fails += 1
            print(f"FAIL {shaper}: {text!r} -> {got!r}, want {want!r}")
    got, _ = masked("shit", shaper, "--features=-calt,-liga")
    if got != "####":
        fails += 1; print(f"FAIL {shaper}: calt off -> {got}")
    _, glyphs = masked("shit", shaper, "--features=ss01")
    if sum(g["ax"] for g in glyphs):
        fails += 1; print(f"FAIL {shaper}: ss01 does not collapse")
    print(f"{shaper}: checked {len(CASES) + 2}")
# Every listed word must be hidden in each case style.
words = sorted({l.strip().strip("+*~") for l in open(Path(__file__).parent / "words.txt") if l.strip() and l[0] != "#"})
def bulk(lines):
    r = subprocess.run(["hb-shape", "--no-positions", "--no-clusters", f"--font-file={FONT}", "--text-file=-"],
                       input="\n".join(lines) + "\n", capture_output=True, text=True, check=True)
    return r.stdout.splitlines()
forms = [f(w) for w in words for f in (str, str.upper, str.title)]
for w, out in zip(forms, bulk(forms), strict=True):
    if out.count("cs.") != len(w):
        fails += 1; print(f"FAIL not hidden: {w}")
print(f"word list: checked {len(forms)}")
# Ordinary dictionary words that get hidden, for a human to review.
d = Path("/usr/share/dict/words")
if d.exists():
    real = d.read_text().split()
    hit = [w for w, out in zip(real, bulk(real), strict=True) if "cs." in out and not any(b in w.lower() for b in words)]
    print(f"dictionary: {len(hit)} of {len(real)} hidden without containing a listed word:", *hit)
    odd = [w for w, out in zip(real, bulk(real), strict=True) if "cs." in out and any(b in w.lower() for b in words)
           and not any(w.lower() in (b, b + "s") for b in words)]
    print(f"dictionary: {len(odd)} hidden because they contain a listed word:", *odd)
raise SystemExit(f"{fails} failed" if fails else 0)
