# Childsafe

**A free font that hides swear words as you type.**

![Typing a swear word in Childsafe. A bar covers it on the last letter.](docs/demo.gif)

The hiding happens inside the font. There is no app and no script. It covers disguised spellings like `sh!t`, `f u c k`, `fuc _k`, `shjt` and `𝐬𝐡𝐢𝐭`, and leaves real words like `shiitake`, `cockpit` and `Scunthorpe` alone.

**[Try it](https://childsafe.harpaljadeja.com)** · [Watch the video](childsafe-demo-2.mp4) · [Download the font](https://github.com/therealharpaljadeja/childsafe/raw/main/dist/Childsafe.ttf) · [Follow on X](https://x.com/harpaljadeja)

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
- It covers a list of about 400 English words. Cruel messages without a swear word stay readable, and new spellings will get past it. [Tell me what you find](https://github.com/therealharpaljadeja/childsafe/issues).
- It hides some real words that contain a listed word, such as "booby", and some that are spelled the same, such as the garden tool "hoe" and the Māori word "nga" written without its macron ("ngā" stays visible).
- It can't match a word that the app draws in separate pieces: part of it bold, or a listed phrase like "kill yourself" wrapped over two lines. An app that splits text at the cursor or a selection would also reveal the word. Tests in Chrome found no such case.
- Styled letters like `𝐭𝐡𝐢𝐬` (U+1D400–U+1D7FF) are covered, but they show as plain letters. Other look-alikes, such as full-width `ｆ`, are not covered.
- If the font doesn't load, nothing is hidden. On a website, check that it loaded before showing the text, as `checkFont` in [app.js](app.js) does.
- It works where an app or site lets you choose the font. Some apps turn off the font features it needs.

Live typing is tested in Chrome, Firefox and WebKit, the engine Safari uses.

## Change the words

Edit [words.txt](words.txt), which explains its format at the top, then rebuild with [uv](https://docs.astral.sh/uv/):

```sh
uv run build.py
python3 test.py         # needs hb-shape, from HarfBuzz
node test-typing.mjs    # needs Node 22 and Chrome
```

To see the demo page, open `index.html`.

## Credits

- Letters: [Nunito Sans](https://github.com/Fonthausen/NunitoSans), under the [SIL Open Font License](OFL.txt). Childsafe is released under the same licence.
- Word list: based in part on [LDNOOBW](https://github.com/LDNOOBW/List-of-Dirty-Naughty-Obscene-and-Otherwise-Bad-Words) by Shutterstock and contributors, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), with changes.
- Real words to leave alone: picked from [english-words](https://github.com/dwyl/english-words).
- iPhone frame on the demo page: [Magic UI](https://magicui.design/docs/components/iphone), MIT.
- Demo page fonts: Inter, Roboto and Source Serif, under the licences in [fonts/](fonts/).
- Inspired by [Geist Mono Highlight](https://geist-mono-highlight.vercel.app/).

The code is under the [MIT License](LICENSE).
