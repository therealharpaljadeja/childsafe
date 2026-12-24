// The languages video: typing that jumps between languages, one scene for each new font, then
// the same word in all five.
// The music runs at 0.4s per beat; cuts and bars land on beats.
const DURATION = 34.4;
const game = (title, people, hint, send) => `<div class="scene game"><header class="top"><span class="hash">#</span><h2>${title}</h2><span>${people}</span></header><ul class="messages"></ul>${field(hint, send)}</div>`;
const video = (title, comments, hint, send) => `<div class="scene video">${PLAYER}<h2>${title}</h2><h3 style="margin-top:20px">${comments}</h3>${field(hint, send)}<ul class="messages"></ul></div>`;

// "salope" is a swear word, but "salopette" is a pair of dungarees, so the bar lifts again.
const DUNGAREES = { text: "une salopette", sub: "(just dungarees)", hit: 23.2, reveal: 24, size: 150, send: 24.8,
  keys: [22, 22.1, 22.2, 22.35, 22.5, 22.65, 22.8, 23, 23.2, 23.4, 24, 24.2, 24.4] };
const SCENES = [
  { id: "es", start: 8.4, bg: "#f64932", tag: "Español", font: "Childsafe Spanish", html: chat("Familia", "Abuela, Mamá, Leo, Tú", "Mensaje", "Enviar"),
    typed: [{ ...line("¿quién se comió mi puta pizza?", "puta", 8.8, 9.6, 10.1, 10.4), sub: "who ate my fucking pizza?" }], sent: t => bubble("", "", t, "20:14", true),
    messages: [[0, bubble("Mamá", "#be185d", "ya estoy en casa", "20:12")], [0, bubble("Leo", "#0f766e", "yo no fui", "20:13")], [11.2, bubble("Abuela", "#6d28d9", "¡esa boca, coño!", "20:15")]] },
  { id: "pt", start: 12.4, bg: "#0075de", tag: "Português", font: "Childsafe Portuguese", html: game("chat-do-time", "Corrida de Blocos", "Mensagem", "Enviar"),
    typed: [{ ...line("que porra de pista é essa", "porra", 12.95, 13.6, 14.4, 14.8), sub: "what the fuck is this track" }], sent: t => row("Você", "#475569", t, "Hoje às 17:36"),
    messages: [[0, row("Bia", "#0f766e", "você me fechou nos blocos azuis", "Hoje às 17:33")], [0, row("Caio", "#4d7c0f", "essa curva é uma merda", "Hoje às 17:34")], [0, row("Duda", "#be185d", "água de coco pra quem ganhar", "Hoje às 17:35")]] },
  { id: "de", start: 15.6, bg: "#62aef0", tag: "Deutsch", font: "Childsafe German", newestFirst: true, html: video("Baumhaus an EINEM Tag gebaut", "Kommentare", "Kommentieren...", "Senden"),
    typed: [{ ...line("Scheiße, das kracht gleich runter", "Scheiß", 16.15, 16.8, 17.6, 18), sub: "shit, that\u2019s about to come down" }], sent: t => row("@karen", "#be185d", t, "jetzt"),
    messages: [[0, row("@tom", "#0f766e", "dicke Vögel auf dem Dach, wie schön", "vor 3 Stunden")], [0, row("@linda", "#6d28d9", "wer hat das gebaut, du Arschloch?", "vor 4 Stunden")], [0, row("@dave", "#c2410c", "4:12 das Dach sackt ab", "vor 5 Stunden")]] },
  { id: "fr", start: 18.8, bg: "#ffb110", tag: "Français", font: "Childsafe French", html: chat("Les copines", "Chloé, Inès, Léa, Toi", "Message", "Envoyer"),
    typed: [{ ...line("merde, je suis en retard", "merd", 19.3, 19.6, 20.8, 21.2), sub: "shit, I\u2019m late" }, DUNGAREES], sent: t => bubble("", "", t, "18:47", true),
    messages: [[0, bubble("Inès", "#6d28d9", "on part dans dix minutes !", "18:41")], [0, bubble("Chloé", "#0f766e", "prenez le pique-nique", "18:43")], [21.6, bubble("Chloé", "#0f766e", "tu mets quoi ?", "18:47")], [25.6, bubble("Chloé", "#0f766e", "putain, j\u2019adore", "18:48")]] },
];
const END = 30.8;
const LINK = { text: "childsafe.harpaljadeja.com", keys: spread("childsafe.harpaljadeja.com", 31.2, 32.1) };

// The same word five times, one bar on each beat.
const WORDS = [["English", "Childsafe", "shit", 4], ["Español", "Childsafe Spanish", "mierda", 5], ["Português", "Childsafe Portuguese", "merda", 4], ["Français", "Childsafe French", "merde", 4], ["Deutsch", "Childsafe German", "Scheiße", 6]]
  .map(([name, font, text, covered], i) => {
    const hit = 27.6 + i * .4, step = .3 / (covered - 1);
    return { name, font, text, hit, keys: [...text].map((_, k) => hit + (k - covered + 1) * (k < covered ? step : .06)) };
  });
$("#words .rows").innerHTML = WORDS.map(w => `<div class="row"><b>${w.name}</b><span style='font-family:"${w.font}"'></span></div>`).join("");

// The opening. Every language types the same sentence, and the screen keeps switching between them
// mid-word: once round for the first swear word, then again for the second.
const OPENING = [
  ["English", "Childsafe", "#02093a", "what the fuck are you doing, bastard", "fuck", "bastard"],
  ["Español", "Childsafe Spanish", "#f64932", "¿qué coño estás haciendo, cabrón?", "coño", "cabrón"],
  ["Português", "Childsafe Portuguese", "#0075de", "que merda você tá fazendo, babaca", "merd", "babaca"],
  ["Français", "Childsafe French", "#ffb110", "putain, tu fais quoi là, enfoiré", "putain", "enfoir"],
  ["Deutsch", "Childsafe German", "#62aef0", "was zum Fick soll das, du Arsch", "Fick", "Arsch"],
];
const SWITCHES = [1, 2].flatMap(lap => OPENING.map(([name, font, color, text, ...swears], i) => {
  const from = lap === 1 ? (i && .4 + i * .8) : 4.4 + i * .8, first = lap === 1 && i === 0;
  const hit = from + (first ? .8 : .4), until = from + (first ? 1.2 : .8);
  const covered = text.lastIndexOf(swears[lap - 1]) + swears[lap - 1].length;
  // The bar lands on the beat. Letters before it that don't fit since the switch are already there.
  const gap = first ? .052 : .062, keys = [...text].map((_, k) => hit + (k + 1 - covered) * gap);
  return { i, name, font, color, text, from, until, hit, keys };
}));
$("#opening .names").innerHTML = OPENING.map(([name]) => `<b>${name}</b>`).join("");
const opening = { start: 0, draw(t) {
  const s = SWITCHES.findLast(x => t + 1e-6 >= x.from), big = $("#opening .demo");
  $("#opening").style.background = s.color;
  big.style.fontFamily = `"${s.font}"`;
  big.style.transform = `scale(${1 + bump(t, s.hit) * .03})`;
  $(".big", big).textContent = typedBy(s, t);
  document.querySelectorAll("#opening .names b").forEach((b, i) => b.classList.toggle("on", i === s.i));
} };
const OPENING_CUES = SWITCHES.flatMap(s => [["bleep", s.hit], ...(s.from ? [["flip", s.from]] : []),
  ...typing(s).filter(([, k]) => k >= s.from && k < s.until)]);
const MORE_SECTIONS = { opening, words: { start: 26.8, draw(t) {
  $("#words").style.clipPath = `inset(0 0 0 ${(1 - out(seg(t, 20.8, .35))) * 100}%)`;
  document.querySelectorAll("#words .row").forEach((row, i) => {
    const w = WORDS[i], word = row.lastChild;
    show(row.firstChild, seg(t, w.hit - .4, .1), (1 - out(seg(t, w.hit - .4, .35))) * 50);
    word.textContent = typedBy(w, t);
    word.style.transform = `scale(${1 + bump(t, w.hit) * .05})`;
  });
} } };
const MORE_CUES = [...OPENING_CUES, ["band", 1.2], ["bleep", 11.2, 9], ["bleep", 25.6, 9], ["stop", 21.6], ["ding", DUNGAREES.reveal], ["cut", 26.8], ["resume", 26.8],
  ...WORDS.flatMap((w, i) => [...w.keys.map(k => ["key", k]), ["bleep", w.hit, [0, 3, 5, 8, 12][i]]])];
