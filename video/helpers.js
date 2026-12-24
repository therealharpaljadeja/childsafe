// Small functions that the scene lists (beat.js, languages.js) and stage.js share.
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
const chat = (title, people, hint = "Message", send = "Send") => `<div class="scene chat"><header class="top">${avatar(title, "#1d4ed8")}<div><h2>${title}</h2><span>${people}</span></div></header><ul class="messages"></ul>${field(hint, send)}</div>`;
const PLAYER = `<div class="player" aria-hidden="true"><svg viewBox="0 0 640 360" preserveAspectRatio="xMidYMid slice"><path fill="#9fd3f5" d="M0 0h640v360H0z"/><circle cx="540" cy="70" r="32" fill="#ffd66b"/><path fill="#fff" d="M70 90a22 22 0 0 1 42-9 18 18 0 0 1 30 14 14 14 0 0 1-4 27H76a16 16 0 0 1-6-32z"/><path fill="#8fc98a" d="M0 260q160-70 330-20t310-30v150H0z"/><path fill="#5fa565" d="M0 300q200-40 400-8t240-12v80H0z"/><path fill="#7d5537" d="M296 190h48l10 140h-68z"/><g fill="#3f8a52"><circle cx="240" cy="130" r="62"/><circle cx="400" cy="130" r="62"/><circle cx="320" cy="82" r="76"/></g><path fill="#5c3d26" d="M216 208h208v12H216z"/><path fill="#d99a5b" d="M244 132h152v76H244z"/><path fill="#b9553d" d="m228 134 92-58 92 58z"/><path fill="#5c3d26" d="M304 160h32v48h-32z"/><path fill="#fff3cf" d="M260 152h28v26h-28zM352 152h28v26h-28z"/><path stroke="#5c3d26" stroke-width="5" d="M374 220l14 112M396 220l14 112M377 240h22M380 264h22M383 288h22M386 312h22"/></svg></div>`;
const typing = a => a.keys.map((k, i) => [a.text[i] === " " ? "space" : "key", k]);
