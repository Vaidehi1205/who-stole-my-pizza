// What happens when the player interacts with the world, and mini-game rewards.
import { CLUES, ITEMS } from "./data";
import type { ClueId, ItemId, MinigameId, Suspect } from "./data";
import { sfx } from "./audio";
import {
  achieve, addClue, addItem, addNote, checkChapter, flag, get, has, say, set, setFlag,
} from "./store";
import type { Line } from "./store";

function look(art: string, title: string, text: string, then?: () => void) {
  sfx("pickup");
  set({ closeup: { art, title, text, then } });
}

export function showClue(c: ClueId, then?: () => void) {
  const fresh = !has(c);
  sfx(fresh ? "discover" : "page");
  set({ closeup: { art: c, title: CLUES[c].name, text: CLUES[c].desc, clue: true, then } });
  if (fresh) addClue(c);
}

function gain(i: ItemId) {
  addItem(i);
  look(i, "Got: " + ITEMS[i].name, ITEMS[i].desc);
}

const think = (t: string): Line[] => [{ w: "you", t }];

function play(m: MinigameId) {
  sfx("page");
  set({ minigame: m });
}

export function interact(id: string) {
  const g = get().game;
  switch (id) {
    case "box":
      return showClue("box");
    case "crumbs":
      return showClue("crumbs");
    case "table":
      if (!has("box")) return say(think("The empty box is sitting right there on the table. Deep breaths. Examine it."));
      return look("box", "Dining Table", "Crime scene number one. One chair is suspiciously scratched. The box label reads '5-CHEESE SUPREME'.");
    case "prints":
      if (has("footprints")) return showClue("footprints");
      return play("footprints");
    case "counter":
      return showClue("sauce");
    case "fridge":
      return showClue("packet");
    case "cabinets":
      if (flag("game_search")) return look("jar", "Kitchen Cabinets", "Everything's back where it belongs. Well, except the pizza.");
      return say(think("Things are missing from these cupboards... Let me search and find them all."), null, () => play("search"));
    case "stove":
      return look("egg", "The Cold Stove", "Stone cold. Nobody has baked anything here today... Interesting, considering Grandma's 'cookies'.", () =>
        addNote("The oven is stone cold — Grandma can't have been baking."));
    case "sofa":
      return showClue("fur");
    case "shelf":
      return showClue("receipt");
    case "cattree":
      return showClue("smell");
    case "tv":
      return look("videos", "Television", "A cooking channel is still playing: '100 Ways To Melt Cheese'. The remote has teeny tooth marks.");
    case "plant":
      return look("apple", "Potted Plant", "You dig around. No pizza. Someone did try to 'bury' a hair tie here, though. Very cat-like.");
    case "undersofa":
      if (!has("hideout"))
        return say(think("It's dark under there... I hear purring? No. I can't go poking around without a reason. I need more proof first."));
      return say(
        think("The map said X is under the sofa! But if I grab it now, the thief can deny everything. Time for a proper ACCUSATION — open my notebook!"),
        null,
        () => set({ panel: "notebook", tab: "accuse" }),
      );
    case "computer":
      return showClue("videos");
    case "sticky":
      setFlag("read_sticky");
      addNote("Drawer code = toes on a cat's paw print · pizza slices left in the box · number of suspects · cheeses on my pizza.");
      return look("note", "Steve's Sticky Note", "'DRAWER CODE (don't forget!!): toes on a cat's paw print · pizza slices left in the box · suspects in the house · cheeses on that pizza'");
    case "books":
      return look("receipt", "Study Books", "'Advanced Economics' — still in plastic wrap. The bookmark is a takeaway menu.");
    case "wardrobe":
      return look("glasses", "Wardrobe", "Seven identical green hoodies. One has a crumb on it... it's just toast. False alarm.");
    case "bed":
      return showClue("plate");
    case "scraps":
      if (has("note")) return showClue("note");
      if (!g.items.includes("scraps")) {
        addItem("scraps");
        sfx("paper");
      }
      return say(think("Torn-up paper! Someone didn't want this read. Let's piece it back together."), null, () => play("note"));
    case "drawer":
      if (flag("game_drawer")) return showClue("photo", has("bell") ? undefined : () => showClue("bell"));
      if (!flag("read_sticky"))
        return say(think("A combination lock with four dials. Steve probably wrote the code down somewhere — he forgets everything. Check around the desk."));
      return play("drawer");
    case "bins":
      return showClue("fishbones");
    case "garden":
      return look("carrot", "Flower Beds", "Grandma's prize petunias. Something round and furry has been rolling in them.");
    case "gprints":
      if (has("pawmatch")) return showClue("pawmatch");
      if (!has("footprints"))
        return say(think("Muddy prints... but I have nothing to compare them with. I should look for prints in the KITCHEN first."));
      return play("pawmatch");
    case "shed":
      return look("spoon", "Garden Shed", "Locked, and covered in cobwebs. Nobody has opened this since 2019. The doghouse, though...");
    case "doghouse":
      if (has("hideout")) return showClue("hideout");
      if (g.chapter < 4)
        return say([
          { w: "you", t: "An old doghouse. We don't even have a dog. I can't see anything... maybe someone saw something out here." },
          { w: "you", t: "I should crack everyone's alibis first." },
        ]);
      return say(think("Mr. Penguin saw an orange blur by this doghouse... Let's look inside. Whoa!"), null, () => showClue("hideout"));
  }
}

export function winMinigame(m: MinigameId) {
  setFlag("game_" + m);
  set({ minigame: null });
  if (m === "footprints") showClue("footprints");
  else if (m === "note") showClue("note");
  else if (m === "pawmatch") showClue("pawmatch");
  else if (m === "drawer") {
    showClue("photo", () => showClue("bell"));
  } else {
    addItem("sardines");
    addItem("cutter");
    gain("tuna");
    toast3();
  }
  if (["footprints", "note", "search", "pawmatch", "drawer"].every((k) => flag("game_" + k))) achieve("games");
  checkChapter();
}

function toast3() {
  addNote("Found a tuna can, sardines and my pizza cutter in the cupboards. Suspects might like gifts.");
}

export function giveGift(who: Suspect, item: ItemId) {
  addNote(`Gave the ${ITEMS[item].name} to a suspect.`);
  if (who === "bob" && item === "tuna") {
    setFlag("bob_friend");
    achieve("friend");
  }
}
