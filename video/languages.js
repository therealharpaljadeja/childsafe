// The languages video: a dare, typing that jumps between languages, two family chats, then
// the same word in all five.
// The music runs at 0.4s per beat; cuts and bars land on beats.
const DURATION = 30.4;
// The dare. It is complete on the very first frame, because that is what people see in a feed.
// The 20: one here, ten in the opening, two in each family chat and five in the finale.
// All other times in this file count from the end of the dare.
const INTRO = { id: "dare", length: 2.4, cues: [["bleep", .4]], draw(t) {
  $("#dare .demo").style.transform = `scale(${1 + .03 * t / 2.4})`;
  $("#dare .bar").style.transform = `scale(${1 + bump(t, .4, .3) * .06})`;
  caret($("#dare .caret"), t % .8 < .4);
} };

// "salope" is a swear word, but "salopette" is a pair of dungarees, so the bar lifts again.
const DUNGAREES = { text: "une salopette", sub: "(just dungarees)", hit: 16.8, reveal: 17.6, size: 150, send: 18.4,
  keys: [15.6, 15.7, 15.8, 15.95, 16.1, 16.25, 16.4, 16.6, 16.8, 17, 17.6, 17.8, 18] };
const SCENES = [
  { id: "es", start: 8.4, bg: "#f64932", tag: "Español", font: "Childsafe Spanish", html: chat("Familia", "Abuela, Mamá, Leo, Tú", "Mensaje", "Enviar"),
    typed: [{ ...line("¿quién se comió mi puta pizza?", "puta", 8.8, 9.6, 10.1, 10.4), sub: "who ate my fucking pizza?" }], sent: t => bubble("", "", t, "20:14", true),
    messages: [[0, bubble("Mamá", "#be185d", "ya estoy en casa", "20:12")], [0, bubble("Leo", "#0f766e", "yo no fui", "20:13")], [11.2, bubble("Abuela", "#6d28d9", "¡esa boca, coño!", "20:15")]] },
  { id: "fr", start: 12.4, bg: "#ffb110", tag: "Français", font: "Childsafe French", html: chat("Famille", "Maman, Papa, Léa, Toi", "Message", "Envoyer"),
    typed: [{ ...line("merde, je suis en retard", "merd", 12.9, 13.2, 14.4, 14.8), sub: "shit, I\u2019m late" }, DUNGAREES], sent: t => bubble("", "", t, "18:47", true),
    messages: [[0, bubble("Papa", "#6d28d9", "on part dans dix minutes !", "18:41")], [0, bubble("Maman", "#0f766e", "prenez le pique-nique", "18:43")], [15.2, bubble("Maman", "#0f766e", "tu mets quoi ?", "18:47")], [19.2, bubble("Maman", "#0f766e", "putain, j\u2019adore", "18:48")]] },
];
const END = 24.4;
const LINK = { text: "childsafe.harpaljadeja.com", keys: spread("childsafe.harpaljadeja.com", 24.8, 25.7) };

// The same word five times, one bar on each beat.
const WORDS = [["English", "Childsafe", "shit", 4], ["Español", "Childsafe Spanish", "mierda", 5], ["Português", "Childsafe Portuguese", "merda", 4], ["Français", "Childsafe French", "merde", 4], ["Deutsch", "Childsafe German", "Scheiße", 6]]
  .map(([name, font, text, covered], i) => {
    const hit = 21.2 + i * .4, step = .3 / (covered - 1);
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
const MORE_SECTIONS = { opening, words: { start: 20.4, draw(t) {
  $("#words").style.clipPath = `inset(0 0 0 ${(1 - out(seg(t, 20.4, .35))) * 100}%)`;
  document.querySelectorAll("#words .row").forEach((row, i) => {
    const w = WORDS[i], word = row.lastChild;
    show(row.firstChild, seg(t, w.hit - .4, .1), (1 - out(seg(t, w.hit - .4, .35))) * 50);
    word.textContent = typedBy(w, t);
    word.style.transform = `scale(${1 + bump(t, w.hit) * .05})`;
  });
} } };
const MORE_CUES = [...OPENING_CUES, ["band", 1.2], ["bleep", 11.2, 3], ["bleep", 19.2, 3], ["stop", 15.2], ["ding", DUNGAREES.reveal], ["cut", 20.4], ["resume", 20.4],
  ...WORDS.flatMap((w, i) => [...w.keys.map(k => ["key", k]), ["bleep", w.hit, [0, 3, 5, 8, 12][i]]])];
