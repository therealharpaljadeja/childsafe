# Childsafe

**A free font that hides swear words as you type.**

![Typing a swear word in Childsafe. A bar covers it on the last letter.](docs/demo.gif)

The hiding happens inside the font. There is no app and no script. It covers disguised spellings like `sh!t`, `f u c k`, `fuc _k`, `shjt` and `𝐬𝐡𝐢𝐭`, and leaves real words like `shiitake`, `cockpit` and `Scunthorpe` alone.

**[Try it](https://childsafe.harpaljadeja.com)** · [Watch the video](childsafe-languages.mp4) ([first video](childsafe-demo-2.mp4)) · [Download the font](https://github.com/therealharpaljadeja/childsafe/raw/main/dist/Childsafe.ttf) · [Follow on X](https://x.com/harpaljadeja)

## Languages

Each language is its own font, because one language's swear word is another's normal word. `con` is rude in French and means "with" in Spanish.

| Language | Install | Web | Words |
| --- | --- | --- | --- |
| English | [Childsafe.ttf](https://github.com/therealharpaljadeja/childsafe/raw/main/dist/Childsafe.ttf) | [Childsafe.woff2](dist/Childsafe.woff2) | [words.txt](words.txt) |
| Spanish | [ChildsafeSpanish.ttf](https://github.com/therealharpaljadeja/childsafe/raw/main/dist/ChildsafeSpanish.ttf) | [ChildsafeSpanish.woff2](dist/ChildsafeSpanish.woff2) | [languages/es.txt](languages/es.txt) |
| Portuguese | [ChildsafePortuguese.ttf](https://github.com/therealharpaljadeja/childsafe/raw/main/dist/ChildsafePortuguese.ttf) | [ChildsafePortuguese.woff2](dist/ChildsafePortuguese.woff2) | [languages/pt.txt](languages/pt.txt) |
| French | [ChildsafeFrench.ttf](https://github.com/therealharpaljadeja/childsafe/raw/main/dist/ChildsafeFrench.ttf) | [ChildsafeFrench.woff2](dist/ChildsafeFrench.woff2) | [languages/fr.txt](languages/fr.txt) |
| German | [ChildsafeGerman.ttf](https://github.com/therealharpaljadeja/childsafe/raw/main/dist/ChildsafeGerman.ttf) | [ChildsafeGerman.woff2](dist/ChildsafeGerman.woff2) | [languages/de.txt](languages/de.txt) |

- The non-English fonts also hide the most common English swear words, listed in [languages/shared.txt](languages/shared.txt).
- They leave look-alikes readable, accents included. Spanish hides `coño` but not `cono`, Portuguese hides `cocô` but not `coco`, and French hides `salope` but not `salopette`.
- Words with an everyday meaning are left out on purpose, such as French `baiser` (a kiss) and German `schwul` (gay). Each list says which.
- The lists have not been reviewed by native speakers yet. [Corrections are very welcome](https://github.com/therealharpaljadeja/childsafe/issues).

## Install

**On a computer:** download [Childsafe.ttf](https://github.com/therealharpaljadeja/childsafe/raw/main/dist/Childsafe.ttf), open it and choose **Install**. Then pick Childsafe as the font in your app.

**On a website:** put [Childsafe.woff2](dist/Childsafe.woff2) next to your stylesheet.

```css
@font-face {
  font-family: "Childsafe";
  src: url("Childsafe.woff2") format("woff2");
  font-weight: 200 1000;
}

.comments {
  font-family: "Childsafe", sans-serif;
}
```

To make words vanish instead of showing a bar, add `font-feature-settings: "ss01" 1;`.

## What it can't do

- It hides words on screen only. The text underneath is unchanged, so copying it or using a screen reader still reveals the word.
- The English font covers a list of about 750 words, and the others about 90 to 160 each. Cruel messages without a swear word stay readable, and new spellings will get past it. [Tell me what you find](https://github.com/therealharpaljadeja/childsafe/issues).
- It hides some real words that contain a listed word, such as "booby", and some that are spelled the same, such as the garden tool "hoe" and the Māori word "nga" written without its macron ("ngā" stays visible).
- It can't match a word that the app draws in separate pieces: part of it bold, or a listed phrase like "kill yourself" wrapped over two lines. An app that splits text at the cursor or a selection would also reveal the word. Tests in Chrome found no such case.
- Styled letters like `𝐭𝐡𝐢𝐬` (U+1D400–U+1D7FF) are covered, but they show as plain letters. Other look-alikes, such as full-width `ｆ`, are not covered.
- If the font doesn't load, nothing is hidden. On a website, check that it loaded before showing the text, as `checkFont` in [app.js](app.js) does.
- It works where an app or site lets you choose the font. Some apps turn off the font features it needs.

Live typing is tested in Chrome, Firefox and WebKit, the engine Safari uses.

## Change the words

Edit [words.txt](words.txt), or a list in [languages/](languages/). Each explains its format at the top. Then rebuild with [uv](https://docs.astral.sh/uv/):

```sh
uv run build.py         # or one language: uv run build.py es
python3 test.py         # needs hb-shape, from HarfBuzz
node test-typing.mjs    # needs Node 22 and Chrome
```

To see the demo page, open `index.html`.

## Credits

- Letters: [Nunito Sans](https://github.com/Fonthausen/NunitoSans), under the [SIL Open Font License](OFL.txt). Childsafe is released under the same licence.
- English word list: based in part on [LDNOOBW](https://github.com/LDNOOBW/List-of-Dirty-Naughty-Obscene-and-Otherwise-Bad-Words) by Shutterstock and contributors, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), with changes.
- Real words to leave alone: picked from [english-words](https://github.com/dwyl/english-words).
- iPhone frame on the demo page: [Magic UI](https://magicui.design/docs/components/iphone), MIT.
- Demo page fonts: Inter, Roboto and Source Serif, under the licences in [fonts/](fonts/).
- Inspired by [Geist Mono Highlight](https://geist-mono-highlight.vercel.app/).

The code is under the [MIT License](LICENSE).
