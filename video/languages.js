// The languages video: one scene for each new font, then the same word in all five.
// The music runs at 0.4s per beat; cuts and bars land on beats.
const DURATION = 28.4;
const game = (title, people, hint, send) => `<div class="scene game"><header class="top"><span class="hash">#</span><h2>${title}</h2><span>${people}</span></header><ul class="messages"></ul>${field(hint, send)}</div>`;
const video = (title, comments, hint, send) => `<div class="scene video">${PLAYER}<h2>${title}</h2><h3 style="margin-top:20px">${comments}</h3>${field(hint, send)}<ul class="messages"></ul></div>`;

// "salope" is a swear word, but "salopette" is a pair of dungarees, so the bar lifts again.
const DUNGAREES = { text: "une salopette", sub: "(just dungarees)", hit: 17.2, reveal: 18, size: 150, send: 18.8,
  keys: [16, 16.1, 16.2, 16.35, 16.5, 16.65, 16.8, 17, 17.2, 17.4, 18, 18.2, 18.4] };
const SCENES = [
  { id: "es", start: 2.4, bg: "#f64932", tag: "Español", font: "Childsafe Spanish", html: chat("Familia", "Abuela, Mamá, Leo, Tú", "Mensaje", "Enviar"),
    typed: [{ ...line("¿quién se comió mi puta pizza?", "puta", 2.8, 3.6, 4.1, 4.4), sub: "who ate my fucking pizza?" }], sent: t => bubble("", "", t, "20:14", true),
    messages: [[0, bubble("Mamá", "#be185d", "ya estoy en casa", "20:12")], [0, bubble("Leo", "#0f766e", "yo no fui", "20:13")], [5.2, bubble("Abuela", "#6d28d9", "¡esa boca, coño!", "20:15")]] },
  { id: "pt", start: 6.4, bg: "#0075de", tag: "Português", font: "Childsafe Portuguese", html: game("chat-do-time", "Corrida de Blocos", "Mensagem", "Enviar"),
    typed: [{ ...line("que porra de pista é essa", "porra", 6.95, 7.6, 8.4, 8.8), sub: "what the fuck is this track" }], sent: t => row("Você", "#475569", t, "Hoje às 17:36"),
    messages: [[0, row("Bia", "#0f766e", "você me fechou nos blocos azuis", "Hoje às 17:33")], [0, row("Caio", "#4d7c0f", "essa curva é uma merda", "Hoje às 17:34")], [0, row("Duda", "#be185d", "água de coco pra quem ganhar", "Hoje às 17:35")]] },
  { id: "de", start: 9.6, bg: "#62aef0", tag: "Deutsch", font: "Childsafe German", newestFirst: true, html: video("Baumhaus an EINEM Tag gebaut", "Kommentare", "Kommentieren...", "Senden"),
    typed: [{ ...line("Scheiße, das kracht gleich runter", "Scheiß", 10.15, 10.8, 11.6, 12), sub: "shit, that\u2019s about to come down" }], sent: t => row("@karen", "#be185d", t, "jetzt"),
    messages: [[0, row("@tom", "#0f766e", "dicke Vögel auf dem Dach, wie schön", "vor 3 Stunden")], [0, row("@linda", "#6d28d9", "wer hat das gebaut, du Arschloch?", "vor 4 Stunden")], [0, row("@dave", "#c2410c", "4:12 das Dach sackt ab", "vor 5 Stunden")]] },
  { id: "fr", start: 12.8, bg: "#ffb110", tag: "Français", font: "Childsafe French", html: chat("Les copines", "Chloé, Inès, Léa, Toi", "Message", "Envoyer"),
    typed: [{ ...line("merde, je suis en retard", "merd", 13.3, 13.6, 14.8, 15.2), sub: "shit, I\u2019m late" }, DUNGAREES], sent: t => bubble("", "", t, "18:47", true),
    messages: [[0, bubble("Inès", "#6d28d9", "on part dans dix minutes !", "18:41")], [0, bubble("Chloé", "#0f766e", "prenez le pique-nique", "18:43")], [15.6, bubble("Chloé", "#0f766e", "tu mets quoi ?", "18:47")], [19.6, bubble("Chloé", "#0f766e", "putain, j\u2019adore", "18:48")]] },
];
const END = 24.8;
const HOOK = { text: "shit", keys: spread("shit", .4, .8), hit: .8 }, REST = { text: " in 5 languages.", keys: spread(" in 5 languages.", 1, 1.6) };
const LINK = { text: "childsafe.harpaljadeja.com", keys: spread("childsafe.harpaljadeja.com", 25.2, 26.1) };

// The same word five times, one bar on each beat.
const WORDS = [["English", "Childsafe", "shit", 4], ["Español", "Childsafe Spanish", "mierda", 5], ["Português", "Childsafe Portuguese", "merda", 4], ["Français", "Childsafe French", "merde", 4], ["Deutsch", "Childsafe German", "Scheiße", 6]]
  .map(([name, font, text, covered], i) => {
    const hit = 21.6 + i * .4, step = .3 / (covered - 1);
    return { name, font, text, hit, keys: [...text].map((_, k) => hit + (k - covered + 1) * (k < covered ? step : .06)) };
  });
$("#words .rows").innerHTML = WORDS.map(w => `<div class="row"><b>${w.name}</b><span style='font-family:"${w.font}"'></span></div>`).join("");
const MORE_SECTIONS = { words: { start: 20.8, draw(t) {
  $("#words").style.clipPath = `inset(0 0 0 ${(1 - out(seg(t, 20.8, .35))) * 100}%)`;
  document.querySelectorAll("#words .row").forEach((row, i) => {
    const w = WORDS[i], word = row.lastChild;
    show(row.firstChild, seg(t, w.hit - .4, .1), (1 - out(seg(t, w.hit - .4, .35))) * 50);
    word.textContent = typedBy(w, t);
    word.style.transform = `scale(${1 + bump(t, w.hit) * .05})`;
  });
} } };
const MORE_CUES = [["bleep", 5.2, 3], ["bleep", 19.6, 3], ["stop", 15.6], ["ding", DUNGAREES.reveal], ["cut", 20.8], ["resume", 20.8],
  ...WORDS.flatMap((w, i) => [...w.keys.map(k => ["key", k]), ["bleep", w.hit, [0, 3, 5, 8, 12][i]]])];
