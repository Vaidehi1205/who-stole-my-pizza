// Branching interrogation trees.
import type { ClueId, ItemId, Suspect } from "./data";
import { CLUES, SUSPECTS } from "./data";
import { sfx } from "./audio";
import {
  achieve, addItem, addNote, addTrust, alibisBroken, checkChapter, flag, get, has,
  removeItem, say, set, setFlag, setGame,
} from "./store";
import type { Line } from "./store";
import { giveGift } from "./logic";

export interface Choice {
  label: string;
  lines: Line[];
  effect?: () => void;
}
export interface Topic {
  id: string;
  label: string;
  kind?: "alibi" | "secret" | "sorry";
  lines: Line[];
  choices?: Choice[];
  show?: () => boolean;
  effect?: () => void;
  statement?: string;
}

const y = (t: string, f?: Line["f"]): Line => ({ w: "you", t, f });
const mk = (w: Suspect) => (t: string, f?: Line["f"]): Line => ({ w, t, f });
const B = mk("bob");
const G = mk("grandma");
const P = mk("penguin");
const S = mk("steve");

export const GREETING: Record<Suspect, Line[]> = {
  bob: [B("*yaaawn* Oh. It's the human. I have absolutely no idea where your pizza is. Meow. Also, do you have any tuna?", "smug")],
  grandma: [G("Darling, I was only making cookies. Why is everyone looking at me?", "happy")],
  penguin: [P("Oh! Hello, neighbour. I was looking for fish. Definitely not pizza. Fish. Yes.", "nervous")],
  steve: [S("AH! I was studying! Well... watching videos about studying. Which counts. Legally.", "nervous")],
};

export const GRUMPY: Record<Suspect, Line> = {
  bob: B("Hmph. I'm not talking to rude humans. ...Fine, I'm talking, but with attitude.", "angry"),
  grandma: G("Well! After the way you spoke to me, no cookie for you.", "angry"),
  penguin: P("You were very shouty. I am a sensitive bird.", "sad"),
  steve: S("Dude, you're stressing me out worse than finals.", "sad"),
};

const softOrHard = (who: Suspect, soft: Line[], hard: Line[]): Choice[] => [
  { label: "Gently: “Are you sure about that?”", lines: soft, effect: () => addTrust(who, 1) },
  { label: "Dramatically: “LIAR! CONFESS!”", lines: hard, effect: () => addTrust(who, -2) },
];

export const TOPICS: Record<Suspect, Topic[]> = {
  bob: [
    {
      id: "where", label: "Where were you at 6 o'clock?",
      lines: [y("Where were you around six, Bob?"), B("Napping. On the sofa. All day. I'm a professional.", "neutral"), B("I didn't move a single whisker. Ask the sofa.", "smug")],
      statement: "Bob says he napped on the sofa all day and never moved.",
    },
    {
      id: "cheese", label: "How do you feel about cheese?",
      lines: [y("Quick question. Thoughts on cheese?"), B("Cheese? Never heard of her.", "neutral"), B("Gooey... stretchy... golden... *drool*... I MEAN. Yuck. Dairy.", "surprised"), y("Mm-hm.", "smug")],
      statement: "Bob claims to have 'never heard of' cheese, while drooling.",
    },
    {
      id: "others", label: "Who do you think did it?",
      lines: [y("If not you, who?"), B("The penguin. Look at him. He's wearing a bow tie. Criminals dress up.", "smug"), B("Also Grandma's 'cookies' taste suspiciously like a shop.", "neutral")],
      statement: "Bob says Grandma's cookies taste like they come from a shop.",
    },
    {
      id: "alibi", label: "Challenge his alibi", kind: "alibi", lines: [y("You never left the sofa? Really?")],
      choices: softOrHard("bob",
        [B("Sure as sure. Bring me proof, detective. Something with paws on it.", "smug")],
        [B("HISSS! How dare you. I shall now lick my paw aggressively.", "angry")]),
    },
    {
      id: "diet", label: "About this diet of yours...", show: () => has("note"),
      lines: [y("Grandma's note says you're on a diet."), B("DIET?! That word is not spoken in this house.", "angry"), B("Dry kibble. Every day. Do you know what that does to a cat's soul?", "sad")],
      statement: "Bob is furious about his diet. Dry kibble only.",
    },
    {
      id: "secret", label: "Secret: Tell me something, Bob", kind: "secret", show: () => flag("bob_friend") && get().game.trust.bob >= 4,
      lines: [B("...Okay. Tuna friend to tuna friend.", "neutral"), B("Sometimes when you're at work I sit on your pillow because it smells like you.", "sad"), B("And sometimes a cat makes... mistakes. Cheesy mistakes. Hypothetically.", "nervous"), y("Hypothetically.", "happy")],
      effect: () => { achieve("secret"); addNote("Bob hinted at 'hypothetical cheesy mistakes'. He may just want to share."); },
    },
  ],
  grandma: [
    {
      id: "where", label: "Where were you at 6 o'clock?",
      lines: [y("Grandma, where were you at six?"), G("Right here, sweetie. Baking my famous cookies from scratch, all evening.", "happy"), G("I never left. Not for one minute.", "neutral")],
      statement: "Grandma says she baked cookies from scratch all evening and never left.",
    },
    {
      id: "cookie", label: "Could I have a cookie?", show: () => !flag("got_cookie") && get().game.trust.grandma >= 2,
      lines: [y("Those cookies smell amazing. May I?"), G("Of course! Here. Notice how perfectly identical they all are. Pure talent.", "happy")],
      effect: () => { setFlag("got_cookie"); addItem("cookie"); sfx("pickup"); },
    },
    {
      id: "bobq", label: "What's Bob been up to?",
      lines: [y("Have you seen Bob?"), G("That chunky angel? I put him on a diet this morning. Wrote him a little note.", "happy"), G("He read it, tore it to bits and stomped off to the bedroom.", "sad")],
      statement: "Grandma put Bob on a diet; he tore up her note and took it to the bedroom.",
    },
    {
      id: "alibi", label: "Challenge her alibi", kind: "alibi", lines: [y("All evening? The oven feels awfully cold...")],
      choices: softOrHard("grandma",
        [G("Ovens cool down, dear. It's called physics. I looked it up once.", "nervous")],
        [G("Young one, I changed your diapers. Do NOT take that tone.", "angry")]),
    },
    {
      id: "secret", label: "Secret: Your true recipe?", kind: "secret", show: () => flag("broke_grandma") && get().game.trust.grandma >= 4,
      lines: [y("Between us... can you actually bake?"), G("Sixty years of 'homemade' cookies. I once set a salad on fire.", "sad"), G("If you tell the bridge club, I'll tell everyone you slept with a nightlight until you were twelve.", "smug"), y("Deal. Absolute deal.", "nervous")],
      effect: () => { achieve("secret"); addNote("Grandma's darkest secret: she can't bake. She once set a salad on fire."); },
    },
  ],
  penguin: [
    {
      id: "where", label: "Where were you at 6 o'clock?",
      lines: [y("Mr. Penguin, where were you at six?"), P("At my house. Next door. Looking for fish in my own fridge.", "neutral"), P("I was not in your garden. What garden? Gardens are a myth.", "nervous")],
      statement: "Mr. Penguin says he was at home and never entered your garden.",
    },
    {
      id: "why", label: "Why do you live in the suburbs?",
      lines: [y("I have to ask. Why is there a penguin next door?"), P("Global warming. Also, excellent school district.", "neutral"), P("Also your fridge light is very inviting at night.", "happy"), y("My WHAT?", "surprised")],
    },
    {
      id: "pizzaq", label: "Do you like pizza?",
      lines: [y("Do you like pizza?"), P("Only with anchovies. Yours smelled of zero anchovies. Tragic.", "sad"), y("How do you know what it smelled like?"), P("...Neighbourly nose.", "nervous")],
      statement: "Mr. Penguin only eats pizza with anchovies. Yours had none.",
    },
    {
      id: "alibi", label: "Challenge his alibi", kind: "alibi", lines: [y("Never in my garden? You've got grass on your feet.")],
      choices: softOrHard("penguin",
        [P("That is... foot decoration. Very fashionable in Antarctica.", "nervous")],
        [P("SQUAWK! I want my lawyer! He is a walrus and he is very slow!", "surprised")]),
    },
    {
      id: "secret", label: "Secret: Why are you really here?", kind: "secret", show: () => flag("broke_penguin") && get().game.trust.penguin >= 4,
      lines: [P("I will tell you the truth. I have no friends on this street.", "sad"), P("I go through your bins because it feels like being invited to dinner.", "sad"), y("...Come round Friday. We're having fish.", "happy"), P("*happy flapping noises*", "happy")],
      effect: () => { achieve("secret"); addNote("Mr. Penguin is just lonely. He's invited for fish on Friday."); },
    },
  ],
  steve: [
    {
      id: "where", label: "Where were you at 6 o'clock?",
      lines: [y("Steve. Six o'clock. Go."), S("At my desk! Headphones on! Studying so hard! Didn't see, hear or smell anything!", "nervous"), S("Textbooks. So many textbooks. I read them all.", "neutral")],
      statement: "Steve says he studied at his desk all evening and saw nothing.",
    },
    {
      id: "exam", label: "How's the studying going?",
      lines: [y("What's the exam on?"), S("It's about... the economy of... things.", "nervous"), S("I made a very colourful timetable. It took four days.", "happy"), S("I even set up a timelapse camera to film myself being productive.", "neutral")],
      statement: "Steve has a timelapse camera recording his 'study sessions'.",
    },
    {
      id: "drawerq", label: "What's in your locked drawer?",
      lines: [y("What's in the drawer, Steve?"), S("Nothing! Timelapse printouts. And things I found on the floor.", "surprised"), S("I can never remember the code so I stuck a note on the wall. Wait. Forget that part.", "nervous")],
      statement: "Steve's drawer holds printouts and things he found. The code is on a note on the wall.",
    },
    {
      id: "alibi", label: "Challenge his alibi", kind: "alibi", lines: [y("Your textbooks are still shrink-wrapped.")],
      choices: softOrHard("steve",
        [S("I'm... absorbing them through the plastic. It's a technique.", "nervous")],
        [S("OKAY OKAY OKAY— wait, no. I admit nothing! *hides in hoodie*", "surprised")]),
    },
    {
      id: "secret", label: "Secret: You seem stressed", kind: "secret", show: () => flag("broke_steve") && get().game.trust.steve >= 4,
      lines: [y("You okay, man? Seriously."), S("I failed this exam twice. The cheese videos are the only thing that calms me.", "sad"), y("We'll study together. Over pizza. If I ever find it."), S("That's the nicest threat I've ever heard.", "happy")],
      effect: () => { achieve("secret"); addNote("Steve watches cheese videos to cope with exam stress. Study date scheduled."); },
    },
  ],
};

export const APOLOGY: Topic = {
  id: "sorry", label: "Apologise", kind: "sorry", lines: [y("Sorry. I got carried away. Pizza grief.", "sad")],
};

/** Evidence that breaks each alibi. */
export const CONTRADICTION: Record<Suspect, { clue: ClueId; lines: Line[]; statement: string; also?: () => void }> = {
  bob: {
    clue: "pawmatch",
    lines: [
      y("Then explain THIS. Your paw prints, from the kitchen to the garden!", "angry"),
      B("MRROW?! L-lots of creatures have paws!", "surprised"),
      y("With four toes, a chubby pad and flour on them?"),
      B("Okay, fine. I walked through the kitchen. For water. ...Cheesy water.", "nervous"),
    ],
    statement: "CONTRADICTION: Bob admits he did walk through the kitchen.",
  },
  grandma: {
    clue: "receipt",
    lines: [
      y("A receipt. Crumbly's Bakery. 24 cookies. Six PM!", "smug"),
      G("WHERE did you get that?!", "surprised"),
      G("Fine! I buy them! I was out from 5:45 until 6:20.", "sad"),
      G("When I came back the box was already empty... and I heard a little bell jingling away.", "nervous"),
    ],
    statement: "CONTRADICTION: Grandma was at the bakery. On return she heard a little bell.",
  },
  penguin: {
    clue: "fishbones",
    lines: [
      y("Then why are there fish bones and a feather in MY bin?", "smug"),
      P("THE FEATHER BETRAYED ME!", "surprised"),
      P("Yes, I was in your garden. I saw a round orange creature drag a golden moon of cheese past the doghouse.", "nervous"),
    ],
    statement: "CONTRADICTION: Mr. Penguin was in the garden and saw an orange creature with cheese by the doghouse.",
  },
  steve: {
    clue: "videos",
    lines: [
      y("Studying, huh? 36 minutes of 'Satisfying Cheese Pulls'. Paused at 6:14.", "smug"),
      S("You checked my HISTORY?! That's the most private thing a man has!", "surprised"),
      S("Okay! At 6:14 I smelled pizza and got up. The box was open, but I took NOTHING.", "sad"),
      S("My timelapse camera was running the whole time. The printouts are in my drawer.", "nervous"),
    ],
    statement: "CONTRADICTION: Steve left his desk at 6:14. His timelapse printouts are in the drawer.",
  },
};

const REACT: Record<Suspect, Partial<Record<ClueId, Line[]>>> = {
  bob: {
    box: [B("A box! I love boxes. Can I sit in it? ...Asking for no reason.", "happy")],
    fur: [B("That's not mine. Mine is a much more glamorous orange.", "smug")],
    photo: [B("That is clearly a blurry pumpkin. With eyes. Carrying a pizza.", "nervous")],
    bell: [B("My bell! I mean... A bell. A random bell. With my initials.", "surprised")],
    note: [B("I've never seen that note. I certainly didn't tear it into six pieces.", "nervous")],
    hideout: [B("You've been in my SUMMER HOUSE?!", "surprised")],
    footprints: [B("Pfft. Could be any cat. Find a matching print and then we'll talk.", "smug")],
  },
  grandma: {
    note: [G("Yes, that's my note. That cat was as round as a dumpling. It was for his own good.", "neutral")],
    bell: [G("That's the little jingle I heard when I got in! I knew it!", "surprised")],
    photo: [G("Oh, look at that chunky thief. I mean, angel.", "happy")],
  },
  penguin: {
    photo: [P("Yes! That is the orange moon-carrier!", "surprised")],
    packet: [P("Cheese is not fish. I have standards.", "neutral")],
    fur: [P("Too orange to be mine. I only come in black and white.", "neutral")],
  },
  steve: {
    photo: [S("My timelapse! I knew I saw something furry. I thought it was the exam stress.", "surprised")],
    bell: [S("Yeah, I found that by the kitchen door. I keep things I find. Like a crow.", "nervous")],
    plate: [S("That was under MY bed? Something's been snacking in my room!", "surprised")],
  },
};

const SHRUG: Record<Suspect, string[]> = {
  bob: ["Fascinating. Is it edible? No? Then wake me later.", "I'd knock that off a table, but that's all I know."],
  grandma: ["That's nice, dear. Would you like it laminated?", "In my day we didn't wave evidence at our elders."],
  penguin: ["I do not know what that is. Is it fish-adjacent?", "Hmm. I will pretend to think about it. Hmmmm."],
  steve: ["Is that going to be on the exam?", "I have never seen that in my life. I think. I don't sleep much."],
};

export function present(who: Suspect, clue: ClueId) {
  const c = CONTRADICTION[who];
  if (c.clue === clue && !flag("broke_" + who)) {
    sfx("correct");
    setFlag("broke_" + who);
    const st = get().game.statements;
    setGame({ statements: [...st, { who, text: c.statement }] });
    addNote(c.statement);
    say(c.lines, who, () => {
      if (alibisBroken() === 4) achieve("liar");
      checkChapter();
    });
    return;
  }
  sfx(who === "bob" ? "meow" : "funny");
  const lines = REACT[who][clue] ?? [mk(who)(SHRUG[who][Math.floor(Math.random() * 2)], "neutral")];
  say([y(`What do you make of this? (${CLUES[clue].name})`), ...lines], who);
}

export function askTopic(who: Suspect, t: Topic, choice?: Choice) {
  const key = `${who}:${t.id}`;
  const g = get().game;
  if (t.statement && !g.asked.includes(key)) setGame({ statements: [...g.statements, { who, text: t.statement }] });
  if (!g.asked.includes(key)) setGame({ asked: [...get().game.asked, key] });
  if (t.kind === "sorry") {
    addTrust(who, 2);
    return say([...t.lines, mk(who)(who === "bob" ? "Apology accepted. Tuna would help it along." : "Oh, alright. Forgiven.", "happy")], who);
  }
  t.effect?.();
  choice?.effect?.();
  say(choice ? [...t.lines, ...choice.lines] : t.lines, who);
}

export const GIFTS: Record<Suspect, ItemId> = { bob: "tuna", penguin: "sardines", steve: "cookie", grandma: "cutter" };

const GIFT_LINES: Record<Suspect, Line[]> = {
  bob: [B("TUNA?! For ME?", "surprised"), B("*nom nom* You are now my favourite human. I will remember this at your trial. My trial. A trial.", "happy")],
  penguin: [P("Sardines! Nobody has ever given me sardines on purpose!", "happy"), P("Here is a free tip: the orange one has a summer house.", "neutral")],
  steve: [S("A cookie! Brain fuel.", "happy"), S("Tip: my drawer note is on the wall, left of the monitor.", "neutral")],
  grandma: [G("A pizza cutter! I'll frame it. Now listen: that cat only tiptoes when he's guilty.", "happy")],
};

export function gift(who: Suspect) {
  const item = GIFTS[who];
  removeItem(item);
  addTrust(who, 2);
  setFlag("gift_" + who);
  sfx(who === "bob" ? "meow" : "correct");
  giveGift(who, item);
  say(GIFT_LINES[who], who);
}

export function talkTo(who: Suspect) {
  const first = !flag("met_" + who);
  sfx(who === "bob" ? "meow" : "click");
  const line = get().game.trust[who] < 2 ? [GRUMPY[who]] : first ? GREETING[who] : [mk(who)(
    { bob: "You again. Did you bring snacks this time?", grandma: "Yes, sweetie?", penguin: "Greetings. Still not fish?", steve: "Please don't ask about the exam." }[who],
    who === "bob" ? "smug" : who === "grandma" ? "happy" : "nervous",
  )];
  set({ dialogue: { who, queue: line } });
  if (first) {
    setFlag("met_" + who);
    if (SUSPECTS.every((s) => flag("met_" + s))) addNote("I've met all four suspects.");
    checkChapter();
  }
}

