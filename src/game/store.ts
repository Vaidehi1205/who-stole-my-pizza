import { useSyncExternalStore } from "react";
import type { CharId, Face } from "../art/characters";
import { ACHIEVEMENTS, CHAPTERS, CLUE_IDS, LINKS, SUSPECTS } from "./data";
import type { ClueId, EndingId, ItemId, MinigameId, RoomId, Suspect } from "./data";
import { setVolumes, sfx } from "./audio";

export interface Line {
  w: CharId | "you" | "narrator";
  t: string;
  f?: Face;
}

export interface Progress {
  chapter: number;
  room: RoomId;
  x: number;
  y: number;
  clues: ClueId[];
  items: ItemId[];
  flags: Record<string, boolean>;
  asked: string[];
  statements: { who: Suspect; text: string }[];
  notes: string[];
  memo: string;
  links: string[];
  trust: Record<Suspect, number>;
}

export interface Meta {
  settings: { music: number; sfx: number; voice: number; muted: boolean; fast: boolean };
  achievements: string[];
  endings: EndingId[];
  maxChapter: number;
}

export type Panel = "notebook" | "inventory" | "pause" | "settings" | "howto" | "credits" | "chapters" | "map" | null;

export interface State {
  screen: "menu" | "game";
  game: Progress;
  meta: Meta;
  hasSave: boolean;
  panel: Panel;
  tab: string;
  dialogue: { who: Suspect | null; queue: Line[]; then?: () => void } | null;
  closeup: { art: string; title: string; text: string; clue?: boolean; then?: () => void } | null;
  minigame: MinigameId | null;
  ending: EndingId | null;
  toasts: { id: number; title: string; text: string; art: string }[];
  banner: { n: number; id: number } | null;
}

const SAVE_KEY = "pizza-detective-save";
const META_KEY = "pizza-detective-meta";

function read<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}
function write(key: string, v: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(v));
  } catch {
    /* storage unavailable: play without saving */
  }
}

export function freshProgress(): Progress {
  return {
    chapter: 1, room: "kitchen", x: 290, y: 620,
    clues: [], items: ["magnifier"], flags: {}, asked: [], statements: [], notes: [], memo: "", links: [],
    trust: { bob: 3, grandma: 3, penguin: 3, steve: 3 },
  };
}

const defaultMeta: Meta = {
  settings: { music: 0.5, sfx: 0.8, voice: 0.7, muted: false, fast: false },
  achievements: [], endings: [], maxChapter: 1,
};

const savedMeta = read<Meta>(META_KEY);
const savedGame = read<Progress>(SAVE_KEY);

let state: State = {
  screen: "menu",
  game: { ...freshProgress(), ...savedGame },
  meta: { ...defaultMeta, ...savedMeta, settings: { ...defaultMeta.settings, ...savedMeta?.settings } },
  hasSave: !!savedGame,
  panel: null, tab: "suspects", dialogue: null, closeup: null, minigame: null, ending: null, toasts: [], banner: null,
};
setVolumes(state.meta.settings);

const subs = new Set<() => void>();
export const get = () => state;
export function set(patch: Partial<State>) {
  state = { ...state, ...patch };
  subs.forEach((f) => f());
}
export const useGame = () =>
  useSyncExternalStore((cb) => {
    subs.add(cb);
    return () => void subs.delete(cb);
  }, get);

export function setGame(patch: Partial<Progress>, persist = true) {
  set({ game: { ...state.game, ...patch } });
  if (persist) {
    write(SAVE_KEY, state.game);
    if (!state.hasSave) set({ hasSave: true });
  }
}
export function setMeta(patch: Partial<Meta>) {
  set({ meta: { ...state.meta, ...patch } });
  write(META_KEY, state.meta);
  setVolumes(state.meta.settings);
}
export const saveNow = () => setGame({});

export const isBusy = () =>
  state.screen !== "game" || !!(state.panel || state.dialogue || state.closeup || state.minigame || state.ending);

let toastId = 1;
export function toast(title: string, text: string, art = "magnifier") {
  const id = toastId++;
  set({ toasts: [...state.toasts.slice(-2), { id, title, text, art }] });
  window.setTimeout(() => set({ toasts: state.toasts.filter((t) => t.id !== id) }), 3800);
}

export function achieve(id: string) {
  if (state.meta.achievements.includes(id)) return;
  setMeta({ achievements: [...state.meta.achievements, id] });
  sfx("achievement");
  toast("Achievement: " + ACHIEVEMENTS[id].name, ACHIEVEMENTS[id].desc, "pizza");
}

export const has = (c: ClueId) => state.game.clues.includes(c);
export const flag = (f: string) => !!state.game.flags[f];
export const setFlag = (f: string, v = true) => setGame({ flags: { ...state.game.flags, [f]: v } });
export const addNote = (n: string) => {
  if (!state.game.notes.includes(n)) setGame({ notes: [...state.game.notes, n] });
};
export const addItem = (i: ItemId) => {
  if (!state.game.items.includes(i)) setGame({ items: [...state.game.items, i] });
};
export const removeItem = (i: ItemId) => setGame({ items: state.game.items.filter((x) => x !== i) });
export const addTrust = (who: Suspect, d: number) =>
  setGame({ trust: { ...state.game.trust, [who]: Math.max(0, Math.min(5, state.game.trust[who] + d)) } });

export function addClue(c: ClueId) {
  if (has(c)) return false;
  setGame({ clues: [...state.game.clues, c] });
  const n = state.game.clues.length;
  toast("Clue added to notebook", `${n} of ${CLUE_IDS.length} clues found`, c);
  achieve("first");
  if (n >= 10) achieve("ten");
  if (n >= CLUE_IDS.length) achieve("all");
  checkChapter();
  return true;
}

export const alibisBroken = () => SUSPECTS.filter((s) => flag("broke_" + s)).length;
export const bobLinks = () => state.game.links.filter((l) => l.endsWith("-bob")).length;

function chapterDone(ch: number) {
  if (ch === 1) return has("box") && has("crumbs") && has("footprints");
  if (ch === 2) return state.game.clues.length >= 8 && SUSPECTS.every((s) => flag("met_" + s));
  if (ch === 3) return alibisBroken() === 4;
  if (ch === 4) return has("photo") && has("hideout");
  return false;
}

export function checkChapter() {
  let ch = state.game.chapter;
  while (ch < 5 && chapterDone(ch)) ch++;
  if (ch !== state.game.chapter) {
    setGame({ chapter: ch });
    if (ch > state.meta.maxChapter) setMeta({ maxChapter: ch });
    addNote(`Chapter ${ch}: ${CHAPTERS[ch - 1].title} — ${CHAPTERS[ch - 1].goal}`);
    set({ banner: { n: ch, id: Date.now() } });
  }
}

export function connect(clue: ClueId, suspect: Suspect): "new" | "dup" | "no" {
  const key = `${clue}-${suspect}`;
  if (state.game.links.includes(key)) return "dup";
  if (!LINKS[key]) return "no";
  setGame({ links: [...state.game.links, key] });
  addNote("Link: " + LINKS[key]);
  return "new";
}

export function say(queue: Line[], who: Suspect | null = null, then?: () => void) {
  set({ dialogue: { who, queue, then } });
}

/** Builds a plausible save for starting at a given chapter. */
export function presetForChapter(n: number): Progress {
  const g = freshProgress();
  g.chapter = n;
  const add = (...c: ClueId[]) => g.clues.push(...c);
  if (n >= 2) add("box", "crumbs", "footprints");
  if (n >= 3) {
    add("fur", "receipt", "videos", "fishbones", "sauce");
    SUSPECTS.forEach((s) => (g.flags["met_" + s] = true));
    g.flags.met_intro = true;
  }
  if (n >= 4) {
    add("pawmatch");
    SUSPECTS.forEach((s) => (g.flags["broke_" + s] = true));
    g.flags.game_footprints = g.flags.game_pawmatch = true;
  }
  if (n >= 5) {
    add("photo", "bell", "hideout", "note");
    g.items.push("scraps");
    g.flags.game_drawer = g.flags.game_note = true;
  }
  if (n >= 2) g.flags.intro = g.flags.game_footprints = true;
  g.notes.push(`Chapter ${n}: ${CHAPTERS[n - 1].title} — ${CHAPTERS[n - 1].goal}`);
  return g;
}

export function startGame(progress: Progress) {
  set({ screen: "game", panel: null, dialogue: null, closeup: null, minigame: null, ending: null, toasts: [], game: progress });
  saveNow();
  set({ banner: { n: progress.chapter, id: Date.now() } });
  if (!progress.flags.intro) {
    setFlag("intro");
    say([
      { w: "narrator", t: "6:30 PM. You rush home after the longest day ever, dreaming of one thing: your 5-CHEESE SUPREME pizza." },
      { w: "you", t: "Pizza, my beautiful pizza! I'm coming for yo—", f: "happy" },
      { w: "you", t: "...The box. The box is EMPTY. WHO. STOLE. MY. PIZZA?!", f: "angry" },
      { w: "narrator", t: "Four suspects are in the house. Move with WASD / arrows, or tap the floor. Tap glowing spots (or press E) to investigate." },
    ]);
  }
}

export function continueGame() {
  const g = { ...freshProgress(), ...read<Progress>(SAVE_KEY) };
  set({ screen: "game", panel: null, dialogue: null, closeup: null, minigame: null, ending: null, game: g, banner: { n: g.chapter, id: Date.now() } });
}

export function toMenu() {
  set({ screen: "menu", panel: null, dialogue: null, closeup: null, minigame: null, ending: null, banner: null });
}

export function wipeSave() {
  try {
    localStorage.removeItem(SAVE_KEY);
    localStorage.removeItem(META_KEY);
  } catch {
    /* ignore */
  }
  set({ hasSave: false, game: freshProgress(), meta: { ...defaultMeta, settings: state.meta.settings } });
}
