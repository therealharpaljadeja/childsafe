// Opening line, then four places where kids run into swearing, typed live in the real font.
// Every frame is drawn by render(t). The music runs at 0.4s per beat; cuts and bars land on beats.
const DURATION = 23.6;
const $ = (s, el = document) => el.querySelector(s);
const clamp = x => Math.min(1, Math.max(0, x));
const seg = (t, a, d) => clamp((t - a) / d);
const out = x => 1 - (1 - x) ** 4;
const bump = (t, a, d = .22) => Math.sin(Math.PI * seg(t, a, d));
const show = (el, o, y = 0) => { el.style.opacity = o; el.style.transform = `translateY(${y}px)`; };
const caret = (el, on) => { el.style.opacity = on ? 1 : 0; };
const spread = (text, from, to) => [...text].map((_, i) => from + (to - from) * i / (text.length - 1));
const typedBy = (a, t) => a.text.slice(0, a.keys.filter(k => t + 1e-6 >= k).length);
/** Times for a line whose covered word ends on `hit`; whatever follows is typed by `done`. */
function line(text, cover, from, hit, done, send) {
  const n = text.indexOf(cover) + cover.length;
  return { text, hit, send, size: 128, keys: [...spread(text.slice(0, n), from, hit), ...[...text.slice(n)].map((_, i, r) => hit + (done - hit) * (i + 1) / r.length)] };
}

const avatar = (n, c) => `<span class="avatar" style="background:${c}">${n.replace("@", "")[0].toUpperCase()}</span>`;
const bubble = (n, c, text, time, me) => `<li class="${me ? "me" : ""}"><div class="bubble"><b style="color:${c}">${n}</b><p class="text">${text}</p><time>${time}</time></div></li>`;
const row = (n, c, text, time) => `<li>${avatar(n, c)}<div class="body"><div class="head"><b>${n}</b><time>${time}</time></div><p class="text">${text}</p></div></li>`;
const field = (hint, send) => `<div class="composer"><div class="field empty" data-hint="${hint}">${hint}</div><span class="send">${send}</span></div>`;
const chat = (title, people) => `<div class="scene chat"><header class="top">${avatar(title, "#1d4ed8")}<div><h2>${title}</h2><span>${people}</span></div></header><ul class="messages"></ul>${field("Message", "Send")}</div>`;
const PLAYER = `<div class="player" aria-hidden="true"><svg viewBox="0 0 640 360" preserveAspectRatio="xMidYMid slice"><path fill="#9fd3f5" d="M0 0h640v360H0z"/><circle cx="540" cy="70" r="32" fill="#ffd66b"/><path fill="#fff" d="M70 90a22 22 0 0 1 42-9 18 18 0 0 1 30 14 14 14 0 0 1-4 27H76a16 16 0 0 1-6-32z"/><path fill="#8fc98a" d="M0 260q160-70 330-20t310-30v150H0z"/><path fill="#5fa565" d="M0 300q200-40 400-8t240-12v80H0z"/><path fill="#7d5537" d="M296 190h48l10 140h-68z"/><g fill="#3f8a52"><circle cx="240" cy="130" r="62"/><circle cx="400" cy="130" r="62"/><circle cx="320" cy="82" r="76"/></g><path fill="#5c3d26" d="M216 208h208v12H216z"/><path fill="#d99a5b" d="M244 132h152v76H244z"/><path fill="#b9553d" d="m228 134 92-58 92 58z"/><path fill="#5c3d26" d="M304 160h32v48h-32z"/><path fill="#fff3cf" d="M260 152h28v26h-28zM352 152h28v26h-28z"/><path stroke="#5c3d26" stroke-width="5" d="M374 220l14 112M396 220l14 112M377 240h22M380 264h22M383 288h22M386 312h22"/></svg></div>`;

// The font covers "shiit", then lifts the bar once the next letter shows it is a real word.
const MUSHROOM = { text: "shiitake", hit: 17.2, reveal: 18, size: 200, send: 18.8, keys: [16.4, 16.6, 16.8, 17, 17.2, 18, 18.2, 18.4] };
// Messages are [time they appear, html]. Typed lines are added when they are sent.
const SCENES = [
  { id: "bully", start: 2.4, bg: "#f64932", tag: "Bullying", html: chat("Class 5B", "Jake, Mia, Zoe, You"),
    typed: [line("no, you're such a bitch", "bitch", 2.85, 4, 4, 4.4)], sent: t => bubble("", "", t, "16:02", true),
    messages: [[0, bubble("Mia", "#6d28d9", "hi everyone!", "16:01")], [0, bubble("Mia", "#6d28d9", "can I join your group?", "16:02")], [5.2, bubble("Jake", "#0f766e", "lol what a dumbass", "16:03")]] },
  { id: "game", start: 6.4, bg: "#0075de", tag: "Game chats",
    html: `<div class="scene game"><header class="top"><span class="hash">#</span><h2>team-chat</h2><span>Block Racers squad</span></header><ul class="messages"></ul>${field("Message #team-chat", "Send")}</div>`,
    typed: [line("f u c k the blue blocks", "f u c k", 6.95, 7.6, 8.4, 8.8)], sent: t => row("You", "#475569", t, "Today at 17:36"),
    messages: [[0, row("Speedster", "#0f766e", "you cut me off at the blue blocks", "Today at 17:33")], [0, row("RacerX", "#4d7c0f", "this track is pure bullshit", "Today at 17:34")], [0, row("Champ", "#be185d", "asshole move on the last turn", "Today at 17:35")]] },
  { id: "video", start: 9.6, bg: "#62aef0", tag: "Comments", newestFirst: true,
    html: `<div class="scene video">${PLAYER}<h2>We built a treehouse in ONE day</h2><h3 style="margin-top:20px">Comments</h3>${field("Add a comment...", "Comment")}<ul class="messages"></ul></div>`,
    typed: [line("what the fuck is that beam supposed to do", "fuck", 10.15, 10.8, 11.6, 12)], sent: t => row("@karen", "#be185d", t, "now"),
    messages: [[0, row("@tom", "#0f766e", "I assisted on a similar build last year", "3 hours ago")], [0, row("@linda", "#6d28d9", "oh shit it's going to come down", "4 hours ago")], [0, row("@dave", "#c2410c", "4:12 the roof sags and they just keep going", "5 hours ago")]] },
  { id: "family", start: 12.8, bg: "#ffb110", tag: "Family chats", html: chat("Family Chat", "Dad, Grandma, Mum, You"),
    typed: [line("The food is cold you bastard", "bastard", 13.35, 14.8, 14.8, 15.2), MUSHROOM], sent: t => bubble("", "", t, "18:47", true),
    messages: [[0, bubble("", "", "Dinner's been ready since six", "18:22", true)], [0, bubble("Dad", "#0f766e", "Traffic was shit. On the way now.", "18:41")], [0, bubble("Grandma", "#6d28d9", "I assume you left on time", "18:43")], [15.6, bubble("Dad", "#0f766e", "what did you make?", "18:47")], [19.6, bubble("Dad", "#0f766e", "oh shit, I love mushrooms", "18:48")]] },
];
const END = 20.8;
const HOOK = { text: "shit", keys: spread("shit", .4, .8), hit: .8 }, REST = { text: " in this font.", keys: spread(" in this font.", 1, 1.5) };
const DARE = { text: "Go on, try it.", keys: spread("Go on, try it.", 21.3, 22) };

const typing = a => a.keys.map((k, i) => [a.text[i] === " " ? "space" : "key", k]);
const CUES = [
  ...typing(HOOK), ["bleep", HOOK.hit], ...typing(REST),
  ...SCENES.flatMap(s => [["cut", s.start], ...s.typed.flatMap(a => [...typing(a), ["bleep", a.hit], ["send", a.send]]), ...s.messages.filter(m => m[0]).map(m => ["pop", m[0]])]),
  ["bleep", 5.2, 3], ["bleep", 19.6, 3], ["stop", 15.6], ["ding", MUSHROOM.reveal], ["cut", END], ...typing(DARE),
].sort((a, b) => a[1] - b[1]);

for (const s of SCENES) {
  const sec = s.sec = document.createElement("section");
  sec.className = "sc type"; sec.id = s.id; sec.style.background = s.bg;
  sec.innerHTML = `<span class="pilltag">${s.tag}</span><div class="demo"><span class="big"></span><i class="caret"></i></div>${s.html}`;
  $("#end").before(sec);
  putInPhone($(".scene", sec), s.id);
  if (s.id === "game") Object.assign($(".screen", sec).style, { background: "#313338", color: "#fff" });
  else if (s.id !== "video") $(".screen", sec).style.background = "#f6f5f3";
  s.list = [...s.messages, ...s.typed.map(a => [a.send, s.sent(a.text)])].map(([at, html]) => {
    const ul = document.createElement("ul"); ul.innerHTML = html; return { at, el: ul.firstElementChild };
  }).sort((a, b) => a.at - b.at);
  if (s.newestFirst) s.list = [...s.list.filter(m => m.at), ...s.list.filter(m => !m.at)];
}

function drawScene(s, t) {
  const { sec } = s, now = s.typed.find(a => t < a.send), live = now ? typedBy(now, t) : "";
  sec.style.clipPath = `inset(0 0 0 ${(1 - out(seg(t, s.start, .35))) * 100}%)`;
  show($(".pilltag", sec), 1, (1 - out(seg(t, s.start, .45))) * 60);
  $(".iphone", sec).style.transform = `translateY(${(1 - out(seg(t, s.start + .05, .5))) * 260}px)`;
  const last = s.typed.filter(a => t + 1e-6 >= a.keys[0]).pop() || s.typed[0], big = $(".demo", sec);
  big.style.fontSize = last.size + "px";
  $(".big", big).textContent = typedBy(last, t);
  big.style.transform = `scale(${1 + bump(t, last.hit) * .03 + (last.reveal ? bump(t, last.reveal) * .04 : 0)})`;
  caret($(".caret", big), t < last.send);
  const f = $(".field", sec);
  f.classList.toggle("empty", !live);
  f.innerHTML = live ? live.replace(/ $/, "&nbsp;") + '<i class="caret" style="width:1.5px"></i>' : f.dataset.hint;
  $(".send", sec).style.opacity = live ? 1 : .5;
  const on = s.list.filter(m => t >= m.at);
  $(".messages", sec).replaceChildren(...on.map(m => m.el));
  for (const m of on) show(m.el, 1, m.at ? (1 - out(seg(t, m.at, .3))) * 24 : 0);
}
const draw = {
  hook(t) {
    $("#h1").textContent = typedBy(HOOK, t); $("#h2").textContent = typedBy(REST, t);
    $("#hook .demo").style.transform = `scale(${1 + bump(t, HOOK.hit) * .03})`;
  },
  ...Object.fromEntries(SCENES.map(s => [s.id, t => drawScene(s, t)])),
  end(t) {
    $("#end").style.display = "grid";
    $("#end").style.clipPath = `inset(${(1 - out(seg(t, END, .4))) * 100}% 0 0 0)`;
    show($("#end .name"), 1, (1 - out(seg(t, END + .05, .5))) * 120);
    show($("#end .what"), seg(t, END + .15, .15), (1 - out(seg(t, END + .15, .45))) * 60);
    show($("#end .try"), seg(t, END + .2, .15), (1 - out(seg(t, END + .2, .45))) * 60);
    show($("#end .url"), seg(t, END + .3, .15), (1 - out(seg(t, END + .3, .45))) * 60);
    $("#end .try span").textContent = typedBy(DARE, t);
    caret($("#end .caret"), t < 22.1 || t % .8 < .4);
  },
};
$("#end .try b").textContent = DARE.text;
const STARTS = [["hook", 0], ...SCENES.map(s => [s.id, s.start]), ["end", END]];
function render(t) {
  const now = STARTS.filter(([, at]) => t + 1e-6 >= at).length - 1;
  // Keep the previous scene underneath while the new one slides over it.
  STARTS.forEach(([id], i) => {
    const on = i === now || (i === now - 1 && t - STARTS[now][1] < .45);
    $("#" + id).style.display = on ? "block" : "none";
    if (on) draw[id](i < now ? STARTS[now][1] - .001 : t);
  });
}
const ready = Promise.all(["800 100px Childsafe", "700 100px Childsafe", "600 60px Childsafe", "400 16px Childsafe", "500 40px 'Inter Web'", "600 40px 'Inter Web'", "700 40px 'Inter Web'"].map(f => document.fonts.load(f))).then(() => render(0));
// Open this page in a browser with #play to preview it without sound.
if (location.hash === "#play") ready.then(() => { const s = performance.now(); (function tick() { render((performance.now() - s) / 1000 % DURATION); requestAnimationFrame(tick); })(); });
