// The page only switches fonts and copies text between boxes. All hiding is done by the font.
const $ = s => document.querySelector(s);
const tester = $("#tester"), panes = $(".panes");

[...panes.querySelectorAll(".scene")].forEach((scene, i) => putInPhone(scene, `phone${i}`));

const TEXT_SAMPLES = [
  ["Curse words", "What the fuck, who ate my damn sandwich?\nThis is bullshit. Hands off, asshole!"],
  ["Disguised", "sh!t, f*ck, b1tch, p0rn\nfuuuuck, shiiit, fuckyouuuu\ns.h.i.t, f u c k and fuc _k\nshjt, f<ck, \u{1D41F}\u{1D42E}\u{1D41C}\u{1D424}"],
  ["Innocent lookalikes", "Hello! The class assumed Scunthorpe was near Essex.\nPass the shiitake, a cocktail and some butter."],
  ["What gets past it", "xshit\n\uFF46\uFF55\uFF43\uFF4B (full-width letters)\nfu\u0441k (one Cyrillic letter)"],
  ["Clear", ""],
];

// Mock-ups of the main part of real kinds of apps. Messages are [name, handle, time, text].
const SCENES = {
  post: {
    placeholder: "Post your reply", action: "Reply", newestFirst: true,
    messages: [
      ["Neighbor Pete", "@pete", "3h", "Looks like it might hold. Did you measure?"],
      ["Dad", "@dad", "2h", "Measured nothing. The door is pure shit."],
      ["Mum", "@mum", "1h", "Language. I assume the kids did their best."],
      ["Uncle Bob", "@bob", "40m", "That's some bullshit carpentry."],
      ["Aunt June", "@june", "10m", "shiitake mushrooms on the roof already"],
    ],
    posts: [["Plain swear", "this is shit"], ["Disguised", "sh!t engineering"], ["Lookalike", "shiitake on it"], ["No-curse insult", "you are a dimwit"]],
  },
  video: {
    placeholder: "Add a comment...", action: "Comment", newestFirst: true,
    messages: [
      ["Dave", "@dave", "5 hours ago", "4:12 the roof sags and they just keep going"],
      ["Linda", "@linda", "4 hours ago", "oh shit it's going to come down"],
      ["Tom", "@tom", "3 hours ago", "I assisted on a similar build last year"],
      ["Karen", "@karen", "2 hours ago", "what the fuck is that beam supposed to do"],
      ["You", "@you", "1 hour ago", "peacock pattern on the shingles is nice"],
    ],
    posts: [["Plain swear", "what the hell"], ["Disguised", "f*ck that roof"], ["Lookalike", "peacock pattern"], ["No-curse insult", "absolute clown show"]],
  },
  chat: {
    placeholder: "Message", action: "Send",
    messages: [
      ["Mum", "", "18:22", "Dinner's been ready since six"],
      ["Dad", "", "18:41", "Traffic was shit. On the way now."],
      ["Grandma", "", "18:43", "I assume you left on time"],
      ["Mum", "", "18:47", "The food is cold you bastard"],
      ["You", "", "18:48", "hello just say how long"],
    ],
    posts: [["Plain swear", "this is crap"], ["Disguised", "sh!t traffic"], ["Lookalike", "I assume he's close"], ["No-curse insult", "you are useless"]],
  },
  game: {
    placeholder: "Message #team-chat", action: "Send",
    messages: [
      ["Speedster", "", "Today at 17:33", "you cut me off at the blue blocks"],
      ["RacerX", "", "Today at 17:34", "this track is pure bullshit"],
      ["Nitro", "", "Today at 17:35", "I assume you can see the line"],
      ["You", "", "Today at 17:36", "f u c k the blue blocks"],
      ["Champ", "", "Today at 17:37", "asshole move on the last turn"],
    ],
    posts: [["Plain swear", "this is crap"], ["Disguised", "a$$hole track"], ["Lookalike", "I assume you saw it"], ["No-curse insult", "you drive like a toddler"]],
  },
};
Object.assign(LANGUAGES.en, { samples: TEXT_SAMPLES });
const lang = () => $("[name=lang]:checked").value;
/** The messages and example posts of a mock-up, in the chosen language. */
function sceneIn(name) {
  const scene = SCENES[name], { scenes, posts } = LANGUAGES[lang()];
  if (!scene || !scenes) return scene;
  return { ...scene, messages: scene.messages.map((m, i) => [...m.slice(0, 3), scenes[name][i]]), posts: POST_LABELS.map((l, i) => [l, posts[name][i]]) };
}
const posted = Object.fromEntries(Object.keys(SCENES).map(k => [k, []]));
const liked = new Set();

const PATHS = {
  back: "M20 12H4m7-7-7 7 7 7", more: "M5 12h.01M12 12h.01M19 12h.01", reply: "M21 11.5a8.4 8.4 0 0 1-12.6 7.3L3 21l2.2-5.4A8.4 8.4 0 1 1 21 11.5z",
  repost: "m17 2 4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4M21 13v2a3 3 0 0 1-3 3H3", heart: "M12 20.5S3 15 3 8.8A4.8 4.8 0 0 1 12 6.500a4.800 4.800 0 0 1 9 2.300C21 15 12 20.500 12 20.500z",
  save: "M6 3h12v18l-6-5-6 5z", share: "M12 15V3m-5 5 5-5 5 5M4 14v6h16v-6", play: "M7 4l13 8-13 8z", sound: "M4 9v6h4l5 4V5L8 9zM17 9a4 4 0 0 1 0 6", full: "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5",
  thumb: "M7 21V10l4-8a3 3 0 0 1 3 3v4h5a2 2 0 0 1 2 2.300l-1.300 8a2 2 0 0 1-2 1.700zM3 10h4v11H3z", phone: "M5 3h4l2 5-2.500 1.500a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2z", camera: "M3 6h12v12H3zM15 10l6-3v10l-6-3z",
  plus: "M12 5v14M5 12h14", ticks: "m2 13 4 4L15 7M11 16l1 1L22 7", people: "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a7 7 0 0 1 14 0M17 4a4 4 0 0 1 0 7M18 14a7 7 0 0 1 4 7",
};
const icon = name => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${PATHS[name]}"/></svg>`;
const PLAYER = `<div class="player" aria-hidden="true"><svg viewBox="0 0 640 360" preserveAspectRatio="xMidYMid slice"><path fill="#9fd3f5" d="M0 0h640v360H0z"/><circle cx="540" cy="70" r="32" fill="#ffd66b"/><path fill="#fff" d="M70 90a22 22 0 0 1 42-9 18 18 0 0 1 30 14 14 14 0 0 1-4 27H76a16 16 0 0 1-6-32z"/><path fill="#8fc98a" d="M0 260q160-70 330-20t310-30v150H0z"/><path fill="#5fa565" d="M0 300q200-40 400-8t240-12v80H0z"/><path fill="#7d5537" d="M296 190h48l10 140h-68z"/><g fill="#3f8a52"><circle cx="240" cy="130" r="62"/><circle cx="400" cy="130" r="62"/><circle cx="320" cy="82" r="76"/></g><path fill="#5c3d26" d="M216 208h208v12H216z"/><path fill="#d99a5b" d="M244 132h152v76H244z"/><path fill="#b9553d" d="m228 134 92-58 92 58z"/><path fill="#5c3d26" d="M304 160h32v48h-32z"/><path fill="#fff3cf" d="M260 152h28v26h-28zM352 152h28v26h-28z"/><path stroke="#5c3d26" stroke-width="5" d="M374 220l14 112M396 220l14 112M377 240h22M380 264h22M383 288h22M386 312h22"/></svg><div class="controls"><i></i><span>${icon("play")}</span><span class="time">4:12 / 9:48</span><span>${icon("sound")}</span><span>${icon("full")}</span></div></div>`;

const COLORS = ["#c2410c", "#0f766e", "#6d28d9", "#be185d", "#1d4ed8", "#4d7c0f"];
const color = name => COLORS[[...name].reduce((n, c) => n + c.charCodeAt(0), 0) % COLORS.length];

const el = (tag, cls, ...kids) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  n.append(...kids);
  return n;
};
const html = markup => { const t = document.createElement("template"); t.innerHTML = markup; return t.content; };
const avatar = name => {
  const a = el("span", "avatar", name[0].toUpperCase());
  a.style.background = name === "You" ? "#475569" : color(name);
  a.setAttribute("aria-hidden", "true");
  return a;
};
const like = (id, count, glyph) => {
  const on = liked.has(id), b = el("button", "like", html(icon(glyph)), String(count + on));
  b.type = "button"; b.dataset.like = id;
  b.setAttribute("aria-pressed", on); b.setAttribute("aria-label", `Like, ${count + on}`);
  return b;
};
const likes = id => id.includes("-me-") ? 0 : [24, 3, 11, 1, 0][id.at(-1)];
const fact = (glyph, text = "") => el("span", "fact", html(icon(glyph)), text);
const sceneName = () => $("[name=scene]:checked").value;

function setText(text, from) {
  for (const box of panes.querySelectorAll("textarea")) if (box !== from) box.value = text;
}

function composer(scene) {
  const form = el("form", "composer"), input = el("input"), send = el("button", "", scene.action);
  Object.assign(input, { placeholder: scene.placeholder, maxLength: 200, autocomplete: "off", spellcheck: false });
  input.setAttribute("aria-label", scene.placeholder);
  send.disabled = true;
  form.append(avatar("You"), input, send);
  return form;
}

function messageList(name, all) {
  const list = el("ul", "messages");
  list.setAttribute("aria-label", "Messages");
  if (!SCENES[name].newestFirst) list.tabIndex = 0;
  for (const [id, [who, handle, time, text]] of all) {
    const words = el("p", "text", text), when = el("time", "", time);
    const li = el("li", who === "You" ? "me" : "");
    if (name === "chat") {
      const bubble = el("div", "bubble"), nick = el("b", "", who);
      nick.style.color = color(who);
      if (who === "You") when.append(html(icon("ticks")));
      bubble.append(nick, words, when);
      li.append(bubble);
    } else {
      const head = el("div", "head"), body = el("div", "body", head, words);
      if (name === "video") head.append(el("b", "", handle), when);
      else if (name === "post") head.append(el("b", "", who), el("span", "", handle), when);
      else head.append(el("b", "", who), when);
      if (name === "post") body.append(el("div", "facts", fact("reply"), fact("repost"), like(id, likes(id), "heart"), fact("share")));
      if (name === "video") body.append(el("div", "facts", like(id, likes(id), "thumb"), "Reply"));
      li.append(avatar(who), body);
    }
    list.append(li);
  }
  return list;
}

const BUILD = {
  post: (scene, all) => [
    el("header", "top", html(icon("back")), el("h2", "", "Post")),
    el("div", "author", avatar("Wildwood"), el("div", "", el("b", "", "Wildwood Kids"), el("span", "", "@wildwoodkids")), html(icon("more"))),
    el("p", "main", "We built a treehouse in one day! \u{1F333} Nobody measured anything. ", el("span", "link", "wildwood.example/treehouse")),
    html(PLAYER),
    el("p", "meta", "7:34 PM \u00b7 Apr 10 \u00b7 ", el("b", "", "1,524"), " Views"),
    el("div", "facts wide", fact("reply", String(all.length)), fact("repost", "2"), like("post-main", 7, "heart"), fact("save", "2"), fact("share")),
    composer(scene), messageList("post", all),
  ],
  video: (scene, all) => [
    html(PLAYER),
    el("h2", "", "We built a treehouse in ONE day"),
    el("div", "author", avatar("Wildwood"), el("div", "", el("b", "", "Wildwood Kids"), el("span", "", "48.2K subscribers")), el("span", "subscribe", "Subscribe"),
      el("div", "facts", like("video-main", 962, "thumb"), fact("share", "Share"))),
    el("p", "about", el("b", "", "18K views  3 hours ago"), "\nWatch us turn a pile of old wood into the best hideout ever. Tell us what to build next!"),
    el("h3", "", `${all.length} Comments`),
    composer(scene), messageList("video", all),
  ],
  chat: (scene, all) => [
    el("header", "top", html(icon("back")), avatar("Family"), el("div", "", el("h2", "", "Family Chat"), el("span", "", "Dad, Grandma, Mum, You")), html(icon("camera")), html(icon("phone"))),
    messageList("chat", all), composer(scene),
  ],
  game: (scene, all) => [
    el("header", "top", el("span", "hash", "#"), el("h2", "", "team-chat"), el("span", "", "Block Racers squad"), html(icon("people"))),
    messageList("game", all), composer(scene),
  ],
};

function drawScene() {
  const name = sceneName(), scene = sceneIn(name);
  for (const pane of panes.children) {
    const box = pane.querySelector(".scene"), top = box.scrollTop;
    const same = box.classList.contains(name);
    box.className = `scene ${scene ? name : ""}`;
    box.replaceChildren();
    if (!scene) continue;
    const seeds = scene.messages.map((m, i) => [`${name}-${i}`, m]);
    const mine = posted[name].map((text, i) => [`${name}-me-${i}`, ["You", "@you", "now", text]]);
    box.append(...BUILD[name](scene, scene.newestFirst ? [...mine.reverse(), ...seeds] : [...seeds, ...mine]));
    box.scrollTop = same ? top : 0;
  }
  scrollMessages();
}
// Chats open at the newest message. Hidden panes can't scroll, so this also runs when the font changes.
function scrollMessages() {
  for (const list of panes.querySelectorAll(":is(.chat, .game) .messages")) list.scrollTop = list.scrollHeight;
}

function drawControls() {
  const name = sceneName(), scene = sceneIn(name);
  const items = scene ? [...scene.posts, ["Reset", null]] : lang() === "en" ? TEXT_SAMPLES : [...LANGUAGES[lang()].samples, ["Clear", ""]];
  $(".samples").replaceChildren(...items.map(([label, text]) => {
    const b = el("button", "", label);
    b.type = "button";
    b.onclick = () => {
      if (scene) return text === null ? reset(name) : post(name, text);
      setText(text);
      if (!text) [...panes.querySelectorAll("textarea")].find(t => t.offsetParent)?.focus();
    };
    return b;
  }));
  $("#samples-title").textContent = scene ? "Post an example" : "Fill in an example";
}
function post(name, text) {
  posted[name].push(text);
  drawScene();
  if (!SCENES[name].newestFirst) return;
  // Bring the new reply into view inside each phone, and on the page if there is only one phone.
  for (const box of panes.querySelectorAll(".scene")) {
    if (!box.offsetParent) continue;
    const first = box.querySelector(".messages li"), frame = box.getBoundingClientRect();
    const scale = frame.width / box.offsetWidth;
    const below = (first.getBoundingClientRect().bottom - frame.bottom) / scale + 60;
    if (below > 0) box.scrollTop += below;
    if (tester.dataset.font !== "all") first.scrollIntoView({ block: "nearest" });
  }
}
function reset(name) { posted[name] = []; drawScene(); }

function sync() {
  tester.dataset.scene = sceneName();
  tester.dataset.lang = lang();
  panes.lang = lang();
  const file = "dist/" + LANGUAGES[lang()].font.replace(" ", "");
  $("#ttf").href = file + ".ttf"; $("#woff2").href = file + ".woff2";
  tester.dataset.font = $("[name=font]:checked").value;
  tester.dataset.style = $("[name=style]:checked").value;
  $("#style").disabled = !["childsafe", "all"].includes(tester.dataset.font); // other fonts hide nothing
  tester.style.setProperty("--size", $("#size").value + "px");
}

panes.addEventListener("input", e => {
  if (e.target.matches("textarea")) setText(e.target.value, e.target);
  else e.target.form.querySelector("button").disabled = !e.target.value.trim();
});
panes.addEventListener("click", e => {
  const id = e.target.closest("[data-like]")?.dataset.like;
  if (!id) return;
  const pane = e.target.closest(".pane");
  if (!liked.delete(id)) liked.add(id);
  drawScene();
  pane.querySelector(`[data-like="${id}"]`).focus({ preventScroll: true });
});
// In "Compare all", scrolling one pane scrolls the others to the same place.
panes.addEventListener("scroll", e => {
  const from = e.target, kind = from.matches(".messages") ? ".messages" : from.matches(".scene") ? ".scene" : null;
  if (!kind || !from.closest(".pane").matches(":hover, :focus-within")) return;
  const at = from.scrollTop / Math.max(1, from.scrollHeight - from.clientHeight);
  for (const to of panes.querySelectorAll(kind)) if (to !== from) to.scrollTop = at * (to.scrollHeight - to.clientHeight);
}, true);
panes.addEventListener("submit", e => {
  e.preventDefault();
  const text = e.target.querySelector("input").value.trim(), pane = e.target.closest(".pane");
  if (!text) return;
  post(sceneName(), text);
  pane.querySelector(".composer input").focus({ preventScroll: true });
});
// If the font is blocked or never arrives, the browser quietly shows a normal font and nothing is
// hidden. So check that Childsafe really hides a word: in vanish mode a swear word has no width.
async function checkFont() {
  const { font, probe: word } = LANGUAGES[lang()];
  if (tester.dataset.checked !== font) delete tester.dataset.works; // keep text blank while a font loads
  try { await document.fonts.load(`28px "${font}"`, word); } catch {} // the width below decides
  if (font !== LANGUAGES[lang()].font) return; // switched again in the meantime
  tester.dataset.checked = font;
  const probe = el("span", "", word);
  probe.setAttribute("aria-hidden", "true");
  probe.style.cssText = "position:absolute;visibility:hidden;white-space:nowrap";
  probe.style.font = `28px "${font}", sans-serif`;
  probe.style.fontFeatureSettings = '"ss01"'; // the line above resets it
  document.body.append(probe);
  const works = probe.getBoundingClientRect().width < 1;
  probe.remove();
  tester.dataset.works = works ? "yes" : "no";
  $(".notice").textContent = works ? "" : "The font didn't load, so the text is kept blank instead of showing uncensored. Check your connection, turn off any data saver or font blocker, then reload.";
}
document.fonts.addEventListener("loadingdone", checkFont);

// On phones the settings sit below the preview, so bring it back into view when one changes it.
const phone = matchMedia("(max-width: 860px)"), calm = matchMedia("(prefers-reduced-motion: reduce)");
function showPreview() {
  const box = $(".preview");
  if (phone.matches && box.getBoundingClientRect().top < 0) box.scrollIntoView({ behavior: calm.matches ? "auto" : "smooth" });
}
function showNewest() {
  const list = [...panes.querySelectorAll(".messages")].find(l => l.offsetParent);
  const item = SCENES[sceneName()].newestFirst ? list.firstElementChild : list.lastElementChild, r = item.getBoundingClientRect();
  if (phone.matches && (r.top < 0 || r.bottom > innerHeight)) scrollBy({ top: r.top - innerHeight / 2, behavior: calm.matches ? "auto" : "smooth" });
}
tester.addEventListener("click", e => { if (e.target.closest(".samples button")) sceneName() === "text" ? showPreview() : showNewest(); });
tester.addEventListener("change", e => {
  sync();
  if (e.target.name === "lang") {
    for (const name in posted) posted[name] = [];
    setText(LANGUAGES[lang()].samples[0][1]);
    drawScene(); drawControls(); checkFont();
    history.replaceState(null, "", lang() === "en" ? location.pathname : `?lang=${lang()}`);
  }
  if (e.target.name === "scene") { drawScene(); drawControls(); }
  if (e.target.name === "font") scrollMessages();
  if (["lang", "scene", "font", "style"].includes(e.target.name)) showPreview();
});
$("#size").addEventListener("input", sync);
if (phone.matches) $("#size").value = 22;
const asked = new URLSearchParams(location.search).get("lang"); // a link such as ?lang=es
if (Object.hasOwn(LANGUAGES, asked)) $(`[name=lang][value=${asked}]`).checked = true;
sync(); drawScene(); drawControls();
setText(LANGUAGES[lang()].samples[0][1]);
checkFont();
