import type { CharId } from "../art/characters";

export type Suspect = "bob" | "grandma" | "penguin" | "steve";
export const SUSPECTS: Suspect[] = ["bob", "grandma", "penguin", "steve"];
export type RoomId = "kitchen" | "living" | "bedroom" | "backyard";
export type MinigameId = "footprints" | "note" | "search" | "pawmatch" | "drawer";

export const ROOM_NAMES: Record<RoomId, string> = {
  kitchen: "Kitchen",
  living: "Living Room",
  bedroom: "Bedroom",
  backyard: "Backyard",
};

export const NAMES: Record<CharId | "you", string> = {
  you: "You",
  detective: "You",
  bob: "Bob the Cat",
  grandma: "Grandma",
  penguin: "Mr. Penguin",
  steve: "Steve",
};

export const PROFILES: Record<Suspect, { title: string; bio: string; alibi: string; likes: string }> = {
  bob: { title: "The Lazy Gourmand", bio: "Household cat. Sleeps 19 hours a day and spends the other 5 thinking about cheese.", alibi: "“I was napping on the sofa. All day. Extremely.”", likes: "Cheese, tuna, knocking things off tables." },
  grandma: { title: "The Sweet Master Chef", bio: "Award-winning baker (self-awarded). Knows 400 recipes and everyone's secrets.", alibi: "“I was baking cookies all evening, darling.”", likes: "Doilies, gossip, winning." },
  penguin: { title: "The Hungry Neighbour", bio: "Moved in next door last week. Nobody asked why a penguin lives in the suburbs.", alibi: "“I was at home looking for fish. Only fish.”", likes: "Fish. Bow ties. Your fridge." },
  steve: { title: "The Nervous Roommate", bio: "Has been 'about to study' since September. Flinches at the word 'exam'.", alibi: "“I was at my desk studying with headphones on.”", likes: "Videos about studying, snacks, naps." },
};

export type ClueId =
  | "box" | "crumbs" | "footprints" | "sauce" | "packet" | "fur" | "smell" | "receipt"
  | "videos" | "fishbones" | "note" | "plate" | "pawmatch" | "photo" | "bell" | "hideout";

export const CLUES: Record<ClueId, { name: string; desc: string; room: RoomId }> = {
  box: { name: "Empty Pizza Box", room: "kitchen", desc: "Your 5-CHEESE SUPREME is gone. Slices left: 0. The box smells of betrayal. There are tiny scratches on the lid." },
  crumbs: { name: "Cheese Crumbs", room: "kitchen", desc: "A trail of gooey crumbs leads away from the table... toward the living room." },
  footprints: { name: "Tiny Paw Prints", room: "kitchen", desc: "Little floury prints with four toe beans each. Definitely not a sock, a slipper or a flipper." },
  sauce: { name: "Tomato Sauce Smear", room: "kitchen", desc: "Fresh pizza sauce on the counter, with a small round print pressed into it." },
  packet: { name: "Missing Cheese Packet", room: "kitchen", desc: "Your emergency extra-cheese packet has been torn open and emptied. This thief is a cheese specialist." },
  fur: { name: "Orange Cat Fur", room: "living", desc: "A tuft of orange fur stuck to the sofa with... mozzarella. Still slightly warm." },
  smell: { name: "Suspicious Smell", room: "living", desc: "The cat tree reeks of garlic and parmesan. Cat trees are not normally this delicious." },
  receipt: { name: "Bakery Receipt", room: "living", desc: "Crumbly's Bakery: 24 cookies, paid at 6:00 PM. Signed with a very neat, very grandmotherly 'G'." },
  videos: { name: "Video History", room: "bedroom", desc: "37 videos watched since 5 PM: 'How To Study', 'Study Harder', then 36 minutes of 'Satisfying Cheese Pulls'. Paused at 6:14." },
  fishbones: { name: "Fish Bones", room: "backyard", desc: "A freshly licked fish skeleton in YOUR bin, next to one black-and-white feather." },
  note: { name: "Torn Note", room: "bedroom", desc: "'BOB! No more people food. The vet says DIET. Only dry kibble. Love, Grandma.' A very hungry motive." },
  plate: { name: "Hidden Plate", room: "bedroom", desc: "A licked plate stashed under the bed, with cheese strings and two orange whiskers." },
  pawmatch: { name: "Paw Print Match", room: "backyard", desc: "The garden prints match the kitchen prints exactly: four toes, round pad, slightly chubby. That's Bob's paw." },
  photo: { name: "Suspicious Photograph", room: "bedroom", desc: "A frame from Steve's study timelapse at 6:15 PM: a round orange blur with green eyes, carrying a pizza." },
  bell: { name: "Collar Bell", room: "bedroom", desc: "A little golden bell engraved 'B.O.B', sticky with cheese. Steve found it by the kitchen door." },
  hideout: { name: "Secret Hideout", room: "backyard", desc: "Inside the doghouse: a cheese wrapper nest, a tiny sleeping mask, and a hand-drawn map: 'X = UNDER SOFA'. Bob's secret pantry!" },
};
export const CLUE_IDS = Object.keys(CLUES) as ClueId[];

export type ItemId = "magnifier" | "scraps" | "tuna" | "sardines" | "cookie" | "cutter";
export const ITEMS: Record<ItemId, { name: string; desc: string }> = {
  magnifier: { name: "Magnifying Glass", desc: "Standard detective issue. Makes crumbs look enormous." },
  scraps: { name: "Note Scraps", desc: "Torn paper pieces from the bedroom floor. Could be reassembled." },
  tuna: { name: "Can of Tuna", desc: "Extremely persuasive to certain suspects. Try giving it to someone." },
  sardines: { name: "Sardine Tin", desc: "A gourmet tin. A certain neighbour would love this." },
  cookie: { name: "'Homemade' Cookie", desc: "A gift from Grandma. Good bribe for a stressed student." },
  cutter: { name: "Lucky Pizza Cutter", desc: "Found in the cupboard. You'll need it if you ever see your pizza again." },
};

/** Meaningful evidence-board connections. */
export const LINKS: Record<string, string> = {
  "footprints-bob": "Four-toed prints lead straight from the table. Bob walked through the crime scene!",
  "pawmatch-bob": "The prints are a perfect match for Bob's paw.",
  "fur-bob": "Orange fur + mozzarella = one greasy cat on the sofa.",
  "photo-bob": "That orange blur with green eyes is unmistakably Bob.",
  "bell-bob": "Bob's own collar bell was dropped at the scene.",
  "note-bob": "MOTIVE! A cat on a strict diet is a desperate cat.",
  "smell-bob": "Bob's cat tree smells like a pizzeria.",
  "plate-bob": "Orange whiskers on the plate. Bob had seconds.",
  "sauce-bob": "The print in the sauce is a little round paw.",
  "hideout-bob": "Bob's secret pantry, complete with a treasure map!",
  "receipt-grandma": "Grandma was at the bakery, not baking. She fibbed — but about cookies, not pizza.",
  "videos-steve": "Steve wasn't studying. But he was busy watching cheese, not eating it.",
  "fishbones-penguin": "Mr. Penguin was in your bins. Guilty of fish crimes only.",
};

export const CHAPTERS = [
  { n: 1, title: "The Missing Pizza", goal: "Examine the crime scene: the pizza box, the crumbs, and search the floor for prints." },
  { n: 2, title: "The House of Suspects", goal: "Explore every room, meet all four suspects and collect at least 8 clues." },
  { n: 3, title: "Everyone Is Lying", goal: "Break all four alibis! Talk to a suspect and PRESENT the evidence that contradicts them." },
  { n: 4, title: "The Secret of the Cat", goal: "Open Steve's locked drawer and find Bob's secret hiding place in the backyard." },
  { n: 5, title: "The Final Accusation", goal: "Connect evidence to Bob on the Evidence Board (4+), then make your accusation." },
];

export const ACHIEVEMENTS: Record<string, { name: string; desc: string }> = {
  first: { name: "Sharp Eyes", desc: "Find your first clue." },
  ten: { name: "Clue Hoarder", desc: "Collect 10 clues." },
  all: { name: "No Crumb Left Behind", desc: "Collect all 16 clues." },
  liar: { name: "Lie Detector", desc: "Break all four alibis." },
  games: { name: "Puzzle Master", desc: "Win all five mini-games." },
  friend: { name: "Tuna Diplomacy", desc: "Bribe a cat." },
  secret: { name: "Keeper of Secrets", desc: "Unlock a secret conversation." },
  oops: { name: "Oops!", desc: "Accuse an innocent suspect." },
  detective: { name: "Pizza Detective", desc: "Catch the pizza thief." },
  master: { name: "Master Detective", desc: "Solve the case with every clue." },
};

export type EndingId = "master" | "solved" | "partners" | "noproof" | "grandma" | "penguin" | "steve";
export const ENDINGS: Record<EndingId, string> = {
  master: "The Perfect Case",
  solved: "Case Closed",
  partners: "Partners in Crumbs",
  noproof: "The Cat's Lawyer",
  grandma: "Never Accuse Grandma",
  penguin: "A Fishy Accusation",
  steve: "Exam Meltdown",
};
