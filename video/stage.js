// Draws the scenes listed in the page's own script. Every frame is drawn by render(t).
// A video can start with an INTRO, which pushes everything else back by its length.
const LEAD = typeof INTRO === "undefined" ? 0 : INTRO.length;
const CUES = [
  ...SCENES.flatMap(s => [["cut", s.start], ...s.typed.flatMap(a => [...typing(a), ["bleep", a.hit], ["send", a.send]]), ...s.messages.filter(m => m[0]).map(m => ["pop", m[0]])]),
  ...MORE_CUES, ["cut", END], ...typing(LINK),
].map(([kind, at, ...note]) => [kind, at + LEAD, ...note]).concat(LEAD ? INTRO.cues : []).sort((a, b) => a[1] - b[1]);

for (const s of SCENES) {
  const sec = s.sec = document.createElement("section");
  sec.className = "sc type"; sec.id = s.id; sec.style.background = s.bg;
  sec.innerHTML = `<span class="pilltag">${s.tag}</span><div class="demo"><span class="big"></span><i class="caret"></i></div>${s.html}<div class="sub"></div>`;
  if (s.font) sec.style.setProperty("--face", `"${s.font}"`);
  $("#end").before(sec);
  putInPhone($(".scene", sec), s.id);
  if ($(".game", sec)) Object.assign($(".screen", sec).style, { background: "#313338", color: "#fff" });
  else if (!$(".video", sec)) $(".screen", sec).style.background = "#f6f5f3";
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
  if (typeof STILL === "undefined") big.style.transform = `scale(${1 + bump(t, last.hit) * .03 + (last.reveal ? bump(t, last.reveal) * .04 : 0)})`;
  caret($(".caret", big), t < last.send);
  const sub = $(".sub", sec); // what the line means, once it has been typed
  sub.textContent = last.sub || "";
  show(sub, seg(t, last.keys.at(-1) + .1, .15), (1 - out(seg(t, last.keys.at(-1) + .1, .4))) * 40);
  const f = $(".field", sec);
  f.classList.toggle("empty", !live);
  f.innerHTML = live ? live.replace(/ $/, "&nbsp;") + '<i class="caret" style="width:1.5px"></i>' : f.dataset.hint;
  $(".send", sec).style.opacity = live ? 1 : .5;
  const on = s.list.filter(m => t >= m.at);
  $(".messages", sec).replaceChildren(...on.map(m => m.el));
  for (const m of on) show(m.el, 1, m.at ? (1 - out(seg(t, m.at, .3))) * 24 : 0);
}
const draw = {
  ...Object.fromEntries(SCENES.map(s => [s.id, t => drawScene(s, t)])),
  ...Object.fromEntries(Object.entries(MORE_SECTIONS).map(([id, s]) => [id, s.draw])),
  end(t) {
    $("#end").style.display = "grid";
    $("#end").style.clipPath = `inset(${(1 - out(seg(t, END, .4))) * 100}% 0 0 0)`;
    show($("#end .name"), 1, (1 - out(seg(t, END + .05, .5))) * 120);
    show($("#end .what"), seg(t, END + .15, .15), (1 - out(seg(t, END + .15, .45))) * 60);
    show($("#end .try"), seg(t, END + .2, .15), (1 - out(seg(t, END + .2, .45))) * 60);
    $("#end .try span").textContent = typedBy(LINK, t);
    caret($("#end .caret"), t < LINK.keys.at(-1) + .1 || t % .8 < .4);
  },
};
$("#end .try b").textContent = LINK.text;
const STARTS = [...SCENES.map(s => [s.id, s.start]), ...Object.entries(MORE_SECTIONS).map(([id, s]) => [id, s.start]), ["end", END]].sort((a, b) => a[1] - b[1]);
function render(time) {
  const t = time - LEAD, intro = t + 1e-6 < 0;
  if (LEAD) $("#" + INTRO.id).style.display = intro ? "block" : "none";
  if (intro) { for (const [id] of STARTS) $("#" + id).style.display = "none"; return INTRO.draw(time); }
  const now = STARTS.filter(([, at]) => t + 1e-6 >= at).length - 1;
  // Keep the previous scene underneath while the new one slides over it.
  STARTS.forEach(([id], i) => {
    const on = i === now || (i === now - 1 && t - STARTS[now][1] < .45);
    $("#" + id).style.display = on ? "block" : "none";
    $("#" + id).style.zIndex = i; // each scene slides over the one before it
    if (on) draw[id](i < now ? STARTS[now][1] - .001 : t);
  });
}
const ready = Promise.all([...SCENES.filter(s => s.font).flatMap(s => [`700 100px "${s.font}"`, `400 16px "${s.font}"`]), "800 100px Childsafe", "700 100px Childsafe", "600 60px Childsafe", "400 16px Childsafe", "500 40px 'Inter Web'", "600 40px 'Inter Web'", "700 40px 'Inter Web'"].map(f => document.fonts.load(f))).then(() => render(0));
// Open this page in a browser with #play to preview it without sound.
if (location.hash === "#play") ready.then(() => { const s = performance.now(); (function tick() { render((performance.now() - s) / 1000 % DURATION); requestAnimationFrame(tick); })(); });
