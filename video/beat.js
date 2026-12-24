// Opening line, then four places where kids run into swearing, typed live in the real font.
// Every frame is drawn by render(t). The music runs at 0.4s per beat; cuts and bars land on beats.
const DURATION = 24.4;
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
const LINK = { text: "childsafe.harpaljadeja.com", keys: spread("childsafe.harpaljadeja.com", 21.2, 22.1) };
const MORE_CUES = [...typing(HOOK), ["bleep", HOOK.hit], ...typing(REST), ["bleep", 5.2, 3], ["bleep", 19.6, 3], ["stop", 15.6], ["ding", MUSHROOM.reveal]];
const MORE_SECTIONS = { hook: { start: 0, draw(t) {
    $("#h1").textContent = typedBy(HOOK, t); $("#h2").textContent = typedBy(REST, t);
    $("#hook .demo").style.transform = `scale(${1 + bump(t, HOOK.hit) * .03})`;
  } } }; // id: { start, draw }
