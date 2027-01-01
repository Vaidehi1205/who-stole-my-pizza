import type { RoomId, Suspect } from "./data";

export interface Hotspot {
  id: string;
  label: string;
  rect: [number, number, number, number];
  stand: [number, number];
  /** small illustrated prop drawn in the world */
  prop?: { art: string; x: number; y: number; size: number };
}
export interface Exit {
  to: RoomId;
  x: number;
  y: number;
  dir: "left" | "right" | "down" | "up";
  spawn: [number, number];
}
export interface RoomDef {
  walk: [number, number, number, number]; // x, y, w, h
  blocks: [number, number, number, number][];
  hotspots: Hotspot[];
  exits: Exit[];
  npc: { id: Suspect; x: number; y: number; range: number; scale: number };
}

export const ROOMS: Record<RoomId, RoomDef> = {
  kitchen: {
    walk: [40, 490, 1200, 210],
    blocks: [[0, 0, 215, 550], [690, 480, 390, 150], [1200, 0, 80, 570]],
    npc: { id: "grandma", x: 500, y: 525, range: 80, scale: 0.86 },
    exits: [
      { to: "living", x: 1160, y: 520, dir: "right", spawn: [120, 600] },
      { to: "backyard", x: 260, y: 684, dir: "down", spawn: [330, 630] },
    ],
    hotspots: [
      { id: "box", label: "Pizza Box", rect: [775, 322, 190, 112], stand: [880, 660] },
      { id: "table", label: "Dining Table", rect: [700, 440, 370, 180], stand: [660, 590] },
      { id: "fridge", label: "Refrigerator", rect: [0, 140, 200, 390], stand: [250, 545] },
      { id: "cabinets", label: "Kitchen Cabinets", rect: [405, 92, 115, 125], stand: [440, 500] },
      { id: "counter", label: "Counter & Sink", rect: [205, 260, 310, 200], stand: [390, 500] },
      { id: "stove", label: "Stove", rect: [520, 270, 148, 205], stand: [600, 500] },
      { id: "crumbs", label: "Cheese Crumbs", rect: [600, 620, 110, 60], stand: [590, 660], prop: { art: "crumbs", x: 655, y: 650, size: 62 } },
      { id: "prints", label: "Faint Marks on Floor", rect: [330, 590, 160, 80], stand: [410, 640] },
    ],
  },
  living: {
    walk: [40, 430, 1200, 272],
    blocks: [],
    npc: { id: "bob", x: 690, y: 500, range: 140, scale: 0.72 },
    exits: [
      { to: "kitchen", x: 55, y: 600, dir: "left", spawn: [1120, 540] },
      { to: "bedroom", x: 1228, y: 600, dir: "right", spawn: [330, 640] },
    ],
    hotspots: [
      { id: "shelf", label: "Bookshelves", rect: [30, 45, 250, 370], stand: [200, 445] },
      { id: "sofa", label: "Sofa", rect: [285, 205, 470, 165], stand: [420, 445] },
      { id: "undersofa", label: "Under the Sofa", rect: [330, 372, 380, 55], stand: [580, 445] },
      { id: "tv", label: "Television", rect: [915, 135, 185, 170], stand: [990, 445] },
      { id: "cattree", label: "Cat Tree", rect: [1128, 210, 130, 215], stand: [1150, 455] },
      { id: "plant", label: "Potted Plant", rect: [780, 210, 105, 175], stand: [830, 440] },
    ],
  },
  bedroom: {
    walk: [40, 520, 1200, 182],
    blocks: [[0, 0, 395, 590]],
    npc: { id: "steve", x: 720, y: 545, range: 90, scale: 0.88 },
    exits: [{ to: "living", x: 260, y: 684, dir: "down", spawn: [1140, 600] }],
    hotspots: [
      { id: "bed", label: "Under the Bed", rect: [0, 420, 380, 160], stand: [430, 570] },
      { id: "computer", label: "Steve's Computer", rect: [672, 246, 135, 105], stand: [740, 525] },
      { id: "sticky", label: "Sticky Notes", rect: [598, 222, 70, 72], stand: [600, 525] },
      { id: "books", label: "Study Books", rect: [565, 400, 100, 105], stand: [590, 530] },
      { id: "drawer", label: "Locked Drawer", rect: [852, 380, 108, 122], stand: [900, 530] },
      { id: "wardrobe", label: "Wardrobe", rect: [985, 100, 262, 405], stand: [1110, 530] },
      { id: "scraps", label: "Paper Scraps", rect: [470, 590, 110, 70], stand: [520, 660], prop: { art: "scraps", x: 525, y: 628, size: 74 } },
    ],
  },
  backyard: {
    walk: [40, 440, 1200, 262],
    blocks: [[0, 0, 200, 475], [990, 0, 290, 520]],
    npc: { id: "penguin", x: 520, y: 500, range: 120, scale: 0.76 },
    exits: [{ to: "kitchen", x: 260, y: 684, dir: "down", spawn: [340, 630] }],
    hotspots: [
      { id: "bins", label: "Trash Bins", rect: [15, 318, 165, 130], stand: [220, 485] },
      { id: "garden", label: "Flower Beds", rect: [190, 300, 280, 100], stand: [330, 450] },
      { id: "doghouse", label: "Old Doghouse", rect: [778, 268, 170, 135], stand: [860, 450] },
      { id: "shed", label: "Garden Shed", rect: [950, 100, 300, 300], stand: [960, 460] },
      { id: "gprints", label: "Muddy Prints", rect: [640, 590, 150, 80], stand: [660, 640] },
    ],
  },
};
