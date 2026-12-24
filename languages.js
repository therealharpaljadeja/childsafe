// Example text for each language's font. "scenes" replaces the text of the five messages in each
// mock-up in app.js, in the same order, and "posts" the four examples under it.
const POST_LABELS = ["Plain swear", "Disguised", "Lookalike", "No-curse insult"];
const LANGUAGES = {
  en: { font: "Childsafe", probe: "shit" },
  es: {
    font: "Childsafe Spanish", probe: "mierda",
    samples: [
      ["Curse words", "¿Qué coño haces? ¡Puta madre!\nEsto es una mierda, cabrón."],
      ["Disguised", "m1erda, p*ta, c4brón\nmieeeerda, puuuta\nm.i.e.r.d.a y m i e r d a"],
      ["Innocent lookalikes", "¡Feliz año! Un cono de helado, por favor.\nLa diputada de Culiacán disputa el puñetazo."],
      ["English too", "What the fuck, tío. Esto es bullshit."],
    ],
    scenes: {
      post: ["Parece que aguanta. ¿Lo mediste?", "No medí nada. La puerta es una mierda.", "Esa boca. Los niños hicieron lo que pudieron.", "Menuda puta chapuza.", "un cono de helado en el tejado, qué arte"],
      video: ["4:12 el techo se hunde y ellos siguen", "joder, se va a caer", "ayudé en una obra parecida el año pasado", "¿qué coño hace esa viga ahí?", "qué bonito el follaje alrededor"],
      chat: ["La cena está lista desde las seis", "El tráfico era una mierda. Ya voy.", "Supongo que saliste a tiempo", "La comida está fría, cabrón", "hola, di cuánto te falta"],
      game: ["me cerraste en los bloques azules", "esta pista es una puta mierda", "supongo que ves la línea", "m i e r d a de bloques azules", "qué cabrón en la última curva"],
    },
    posts: {
      post: ["esto es una mierda", "ingeniería de m1erda", "un cono de helado", "eres un zoquete"],
      video: ["qué coño es esto", "p*ta madre, ese techo", "qué bonito follaje", "menudo circo"],
      chat: ["vaya mierda", "tráfico de m1erda", "feliz año", "no sirves para nada"],
      game: ["vaya mierda", "c4brón", "disputa la carrera", "conduces como un bebé"],
    },
  },
  pt: {
    font: "Childsafe Portuguese", probe: "merda",
    samples: [
      ["Curse words", "Que merda é essa, caralho?\nPorra, vai tomar no cu!"],
      ["Disguised", "m3rda, p*ta, c4ralho\nmerdaaaa, pooorra\nm.e.r.d.a e p o r r a"],
      ["Innocent lookalikes", "Água de coco, não cocô.\nO deputado viu um cágado no viaduto. Que cuidado!"],
      ["English too", "What the fuck, cara. Isso é bullshit."],
    ],
    scenes: {
      post: ["Parece que aguenta. Você mediu?", "Não medi nada. A porta é uma merda.", "Olha a boca. As crianças fizeram o melhor.", "Que porra de carpintaria.", "uma água de coco no telhado cairia bem"],
      video: ["4:12 o telhado afunda e eles continuam", "caralho, vai cair", "ajudei numa obra parecida no ano passado", "que porra essa viga tá fazendo aí?", "que cuidado com as telhas, lindo"],
      chat: ["O jantar está pronto desde as seis", "O trânsito tava uma merda. Já vou.", "Imagino que você saiu na hora", "A comida esfriou, cuzão", "olá, só diz quanto falta"],
      game: ["você me fechou nos blocos azuis", "essa pista é uma merda", "imagino que dá pra ver a linha", "p o r r a de blocos azuis", "que babaca na última curva"],
    },
    posts: {
      post: ["isso é uma merda", "engenharia de m3rda", "água de coco", "você é um tonto"],
      video: ["que porra é essa", "c4ralho, esse telhado", "que cuidado bonito", "que circo"],
      chat: ["que merda", "trânsito de m3rda", "um coco gelado", "você não serve pra nada"],
      game: ["que merda", "p*ta que pariu", "disputa boa", "você dirige feito um bebê"],
    },
  },
  fr: {
    font: "Childsafe French", probe: "merde",
    samples: [
      ["Curse words", "Putain, qui a mangé mon sandwich ?\nC'est de la merde, espèce de con !"],
      ["Disguised", "m3rde, p*tain, c0nnard\nmerdeeee, puuutain\nm.e.r.d.e et m e r d e"],
      ["Innocent lookalikes", "Une salopette pour le pique-nique, au fond du cul-de-sac.\nUn baiser après le concert de Sean Connery."],
      ["English too", "What the fuck, mec. C'est du bullshit."],
    ],
    scenes: {
      post: ["Ça a l'air de tenir. Tu as mesuré ?", "Rien mesuré. La porte, c'est de la merde.", "Ton langage. Les enfants ont fait de leur mieux.", "Quel bordel, cette charpente.", "parfait pour un pique-nique sur le toit"],
      video: ["4:12 le toit s'affaisse et ils continuent", "putain, ça va tomber", "j'ai aidé sur un chantier pareil l'an dernier", "elle fout quoi cette poutre, merde ?", "jolie coquille sur la porte"],
      chat: ["Le dîner est prêt depuis six heures", "Trafic de merde. J'arrive.", "J'imagine que tu es parti à l'heure", "C'est froid, connard", "salut, dis juste combien de temps"],
      game: ["tu m'as coupé aux blocs bleus", "cette piste c'est de la merde", "j'imagine que tu vois la ligne", "m e r d e aux blocs bleus", "quel enfoiré au dernier virage"],
    },
    posts: {
      post: ["c'est de la merde", "ingénierie de m3rde", "vive le pique-nique", "tu es un nigaud"],
      video: ["putain, c'est quoi ça", "p*tain de toit", "jolie coquille", "un vrai cirque"],
      chat: ["quelle merde", "trafic de m3rde", "un baiser à tous", "tu ne sers à rien"],
      game: ["quelle merde", "c0nnard", "en plein concert", "tu conduis comme un bébé"],
    },
  },
  de: {
    font: "Childsafe German", probe: "scheiße",
    samples: [
      ["Curse words", "Scheiße, wer hat mein Brot gegessen?\nVerpiss dich, du Arschloch!"],
      ["Disguised", "Sch3iße, f1cken, W1chser\nScheeeeiße, Arschlochhh\nf.i.c.k und a r s c h"],
      ["Innocent lookalikes", "Moses nutzte die Straße für den Marsch.\nDie Vögel sind dick, der Barsch ist harsch."],
      ["English too", "What the fuck, Alter. Das ist bullshit."],
    ],
    scenes: {
      post: ["Sieht stabil aus. Hast du gemessen?", "Nichts gemessen. Die Tür ist scheiße.", "Na, na. Die Kinder haben ihr Bestes getan.", "So eine beschissene Zimmerei.", "dicke Vögel auf dem Dach, wie schön"],
      video: ["4:12 das Dach sackt ab und sie machen weiter", "Scheiße, das kracht gleich runter", "ich habe letztes Jahr bei sowas geholfen", "was zum Fick macht der Balken da?", "der Marsch durch den Garten ist super"],
      chat: ["Das Essen ist seit sechs fertig", "Verkehr war scheiße. Bin unterwegs.", "Du bist sicher pünktlich los", "Das Essen ist kalt, du Arschloch", "hallo, sag einfach wie lange noch"],
      game: ["du hast mich bei den blauen Blöcken geschnitten", "die Strecke ist beschissen", "du siehst doch die Linie", "a r s c h bei den blauen Blöcken", "was für ein Wichser in der letzten Kurve"],
    },
    posts: {
      post: ["das ist scheiße", "Sch3iß Technik", "dicke Vögel", "du bist ein Dussel"],
      video: ["was zum Fick", "sch3iß Dach", "ein langer Marsch", "so ein Zirkus"],
      chat: ["so eine Scheiße", "Sch3iß Verkehr", "er nutzte den Bus", "du bist zu nichts nütze"],
      game: ["so eine Scheiße", "W1chser", "harsch, aber fair", "du fährst wie ein Baby"],
    },
  },
};
