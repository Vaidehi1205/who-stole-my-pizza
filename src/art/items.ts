// Hand-drawn vector illustrations for clues, inventory items and hidden objects.
// Every drawing fits a 100x100 box.
import { drawPizza } from "./characters";

type C = CanvasRenderingContext2D;
const OUT = "#2a1710";

function p(c: C, d: string, fill: string, lw = 2.5) {
  const path = new Path2D(d);
  c.fillStyle = fill;
  c.fill(path);
  if (lw) {
    c.strokeStyle = OUT;
    c.lineWidth = lw;
    c.lineJoin = "round";
    c.stroke(path);
  }
}
function o(c: C, x: number, y: number, rx: number, ry: number, fill: string, lw = 2.5, rot = 0) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  c.fillStyle = fill;
  c.fill();
  if (lw) {
    c.lineWidth = lw;
    c.strokeStyle = OUT;
    c.stroke();
  }
}
function txt(c: C, s: string, x: number, y: number, size: number, color = OUT) {
  c.fillStyle = color;
  c.font = `bold ${size}px "Trebuchet MS", sans-serif`;
  c.textAlign = "center";
  c.fillText(s, x, y);
}
function line(c: C, d: string, color: string, w: number) {
  c.strokeStyle = color;
  c.lineWidth = w;
  c.lineCap = "round";
  c.stroke(new Path2D(d));
}

export function pawPrint(c: C, x: number, y: number, s: number, rot = 0, color = "#b5502a", toes = 4) {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.scale(s / 100, s / 100);
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(0, 18, 26, 21, 0, 0, Math.PI * 2);
  c.fill();
  for (let i = 0; i < toes; i++) {
    const a = toes === 1 ? 0 : -1 + (2 * i) / (toes - 1);
    c.beginPath();
    c.ellipse(a * 34, -16 - Math.cos(a * 1.3) * 16 + 4, 10, 13, a * 0.5, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
}

const ART: Record<string, (c: C) => void> = {
  box: (c) => {
    p(c, "M14 42 L28 3 L90 9 L82 50 Z", "#d9ac6d");
    p(c, "M12 46 L80 54 L72 84 L8 70 Z", "#c7924f");
    p(c, "M12 46 L30 36 L92 44 L80 54 Z", "#8b6233");
    p(c, "M80 54 L92 44 L84 72 L72 84 Z", "#a8773c");
    txt(c, "5-CHEESE", 56, 21, 11, "#a32b1f");
    txt(c, "0 SLICES", 54, 33, 9);
    o(c, 44, 48, 7, 3, "#ffd24d", 1);
  },
  crumbs: (c) => {
    for (const [x, y, r] of [[30, 50, 14], [58, 36, 10], [64, 66, 16], [36, 74, 8], [80, 48, 7], [20, 30, 5], [50, 55, 6], [82, 80, 5]])
      p(c, `M${x - r} ${y} L${x - r / 3} ${y - r} L${x + r} ${y - r / 3} L${x + r / 2} ${y + r} Z`, "#ffcf3f", 2);
    line(c, "M30 50 Q45 60 58 36", "#ffe68a", 3);
  },
  footprints: (c) => {
    o(c, 50, 50, 46, 46, "#e8cfa8");
    pawPrint(c, 30, 70, 34, -0.3);
    pawPrint(c, 55, 47, 34, 0.5);
    pawPrint(c, 68, 20, 30, 0.2);
  },
  sauce: (c) => {
    p(c, "M28 30 Q50 6 66 30 Q96 28 84 52 Q98 78 66 72 Q54 96 40 74 Q6 84 18 56 Q4 32 28 30 Z", "#c0291c");
    o(c, 40, 40, 9, 5, "#ef6a54", 0, -0.5);
    o(c, 86, 86, 6, 6, "#c0291c");
    pawPrint(c, 56, 52, 30, 0.4, "#8d1a10");
  },
  packet: (c) => {
    p(c, "M22 16 L78 10 L84 46 L70 52 L86 60 L80 90 L24 88 L18 56 L34 48 L20 40 Z", "#f3c63a");
    txt(c, "EXTRA", 52, 34, 15, "#a32b1f");
    txt(c, "CHEESE", 52, 76, 15, "#a32b1f");
    line(c, "M30 53 L44 58 L56 50 L70 56", OUT, 2);
    txt(c, "EMPTY!", 52, 63, 9);
  },
  fur: (c) => {
    o(c, 50, 55, 34, 26, "#f39a36", 0);
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * Math.PI * 2;
      const r = 26 + ((i * 37) % 17);
      line(c, `M50 55 Q${50 + Math.cos(a + 0.4) * r} ${55 + Math.sin(a + 0.4) * r * 0.8} ${50 + Math.cos(a) * (r + 10)} ${55 + Math.sin(a) * r * 0.8}`, i % 3 ? "#f39a36" : "#c96a17", 2);
    }
  },
  smell: (c) => {
    p(c, "M22 62 Q50 50 78 62 L72 90 Q50 98 28 90 Z", "#9c6b3f");
    for (const x of [30, 50, 70]) line(c, `M${x} 52 q-12 -10 0 -20 q12 -10 0 -22`, "#9ccc4a", 5);
    p(c, "M40 66 L62 70 L46 84 Z", "#ffd24d", 2);
  },
  receipt: (c) => {
    p(c, "M26 6 L76 8 L74 94 L68 88 L60 95 L52 88 L44 95 L36 88 L26 94 Z", "#fffdf4");
    txt(c, "CRUMBLY'S", 51, 22, 10);
    txt(c, "BAKERY", 51, 33, 10);
    txt(c, "24 cookies", 50, 50, 9);
    txt(c, "$12.00", 50, 62, 9);
    txt(c, "6:00 PM", 50, 77, 11, "#a32b1f");
  },
  videos: (c) => {
    p(c, "M6 14 H94 V74 H6 Z", "#273047");
    p(c, "M12 20 H88 V68 H12 Z", "#dbe7ff", 1);
    for (let i = 0; i < 3; i++) {
      p(c, `M16 ${24 + i * 15} h18 v11 h-18 Z`, "#e4574c", 1);
      line(c, `M39 ${29 + i * 15} h${44 - i * 7}`, "#55607a", 4);
    }
    p(c, "M40 74 H60 L66 90 H34 Z", "#55607a");
  },
  fishbones: (c) => {
    line(c, "M18 50 H74", "#f4efe2", 7);
    for (const x of [30, 42, 54, 66]) line(c, `M${x} 32 Q${x + 8} 50 ${x} 68`, "#f4efe2", 5);
    p(c, "M72 50 L94 30 L90 50 L94 70 Z", "#f4efe2");
    p(c, "M2 50 Q18 24 30 40 L30 60 Q18 76 2 50 Z", "#f4efe2");
    o(c, 17, 46, 4, 4, OUT, 0);
  },
  note: (c) => {
    p(c, "M14 12 L86 8 L90 90 L12 86 Z", "#fff1c9");
    txt(c, "BOB!", 50, 30, 14, "#a32b1f");
    txt(c, "No more people", 50, 48, 9);
    txt(c, "food. DIET!", 50, 61, 9);
    txt(c, "♥ Grandma", 58, 78, 9, "#6a4088");
    line(c, "M10 50 L30 44 L50 70 L70 66 L92 52", "rgba(90,60,30,0.5)", 1.5);
  },
  plate: (c) => {
    o(c, 50, 55, 44, 30, "#eef1f6");
    o(c, 50, 55, 30, 20, "#d4dbe6", 1.5);
    line(c, "M30 55 q10 -12 22 -4 t20 6", "#d9481f", 4);
    for (const [x, y] of [[40, 62], [62, 46], [55, 66]]) o(c, x, y, 3, 2, "#ffcf3f", 1);
    line(c, "M58 40 q14 -14 30 -12", "#f39a36", 2);
    line(c, "M62 42 q14 -6 28 2", "#f39a36", 2);
  },
  pawmatch: (c) => {
    p(c, "M6 10 H94 V90 H6 Z", "#caa06a");
    pawPrint(c, 30, 52, 44, -0.1, "#6b3d1f");
    pawPrint(c, 70, 52, 44, -0.1, "#c0291c");
    txt(c, "MATCH!", 50, 86, 13, "#1d6b34");
  },
  photo: (c) => {
    p(c, "M10 10 H90 V92 H10 Z", "#fffdf4");
    p(c, "M17 17 H83 V72 H17 Z", "#33405c", 1);
    p(c, "M30 72 Q26 40 44 38 L40 24 L52 34 L64 24 L62 40 Q76 48 70 72 Z", "#e08a2c", 1.5);
    o(c, 47, 46, 4, 4, "#b8ff6a", 1);
    o(c, 61, 46, 4, 4, "#b8ff6a", 1);
    drawPizza(c, 52, 63, 22, 0.35);
    txt(c, "6:15 PM", 50, 85, 10);
  },
  bell: (c) => {
    line(c, "M14 26 Q50 -6 86 26", "#c8323c", 10);
    o(c, 50, 56, 30, 30, "#ffd447");
    line(c, "M22 54 H78", "#b8860b", 4);
    o(c, 50, 72, 7, 7, OUT, 0);
    line(c, "M50 78 V86", OUT, 3);
    o(c, 39, 43, 7, 5, "#fff3b0", 0, -0.6);
    txt(c, "B.O.B", 50, 66, 9);
  },
  hideout: (c) => {
    p(c, "M10 46 L50 10 L90 46 V92 H10 Z", "#b83a32");
    p(c, "M4 48 L50 6 L96 48 L88 54 L50 20 L12 54 Z", "#4a4653");
    p(c, "M32 92 V62 Q50 38 68 62 V92 Z", "#1d120c");
    o(c, 43, 68, 4, 5, "#b8ff6a", 0);
    o(c, 57, 68, 4, 5, "#b8ff6a", 0);
    p(c, "M36 90 L52 76 L64 90 Z", "#ffd24d", 1.5);
  },
  magnifier: (c) => {
    line(c, "M62 62 L90 90", OUT, 16);
    line(c, "M62 62 L90 90", "#a8743f", 10);
    o(c, 40, 40, 30, 30, "#caa15a");
    o(c, 40, 40, 22, 22, "#bfe6ff");
    line(c, "M27 34 Q32 24 44 24", "#fff", 5);
  },
  tuna: (c) => {
    p(c, "M14 38 V72 Q50 94 86 72 V38 Z", "#4a86c8");
    o(c, 50, 38, 36, 15, "#d7dde6");
    o(c, 50, 38, 26, 9, "#b9c2d0", 1.5);
    txt(c, "TUNA", 50, 72, 17, "#fff");
  },
  sardines: (c) => {
    p(c, "M8 34 H92 V74 Q92 82 82 82 H18 Q8 82 8 74 Z", "#d6483c");
    p(c, "M8 34 L18 22 H82 L92 34 Z", "#cdd3dc");
    o(c, 44, 56, 22, 9, "#dbe6ee");
    p(c, "M64 56 L78 46 V66 Z", "#dbe6ee");
    o(c, 32, 54, 2, 2, OUT, 0);
  },
  cookie: (c) => {
    o(c, 50, 50, 38, 36, "#d99a4e");
    for (const [x, y] of [[34, 38], [60, 32], [66, 58], [42, 64], [50, 48], [28, 55]]) o(c, x, y, 6, 5, "#5a2f17", 0);
  },
  scraps: (c) => {
    p(c, "M10 30 L40 22 L46 48 L18 56 Z", "#fff1c9");
    p(c, "M48 40 L82 30 L90 60 L62 66 L56 52 Z", "#fff1c9");
    p(c, "M28 60 L54 66 L44 90 L22 82 Z", "#fff1c9");
    line(c, "M18 38 h20 M56 46 h22 M30 72 h14", "#6a5030", 2.5);
  },
  cutter: (c) => {
    line(c, "M52 50 L88 86", OUT, 16);
    line(c, "M52 50 L88 86", "#d6483c", 10);
    o(c, 36, 36, 28, 28, "#cdd3dc");
    o(c, 36, 36, 6, 6, "#777f8c");
  },
  glasses: (c) => {
    o(c, 28, 54, 20, 17, "#cfeaff");
    o(c, 72, 54, 20, 17, "#cfeaff");
    line(c, "M46 50 Q50 42 54 50 M8 50 L4 34 M92 50 L96 34", OUT, 4);
  },
  mug: (c) => {
    line(c, "M68 42 Q96 44 86 62 Q80 72 66 68", OUT, 12);
    line(c, "M68 42 Q96 44 86 62 Q80 72 66 68", "#5fb39a", 6);
    p(c, "M18 26 H72 V76 Q72 88 58 88 H32 Q18 88 18 76 Z", "#5fb39a");
    o(c, 45, 26, 27, 8, "#5a2f17");
    txt(c, "#1", 45, 64, 20, "#fff");
  },
  spoon: (c) => {
    line(c, "M44 48 L84 88", OUT, 13);
    line(c, "M44 48 L84 88", "#c98f55", 8);
    o(c, 32, 34, 16, 24, "#c98f55", 2.5, -0.8);
  },
  whisk: (c) => {
    line(c, "M62 62 L90 90", OUT, 13);
    line(c, "M62 62 L90 90", "#4a86c8", 8);
    for (const k of [-20, -7, 7, 20]) line(c, `M62 62 Q${10 - k} ${40 + k} 18 18 Q${40 + k} ${10 - k} 62 62`, "#d7dde6", 2.5);
  },
  apple: (c) => {
    p(c, "M50 30 C82 14 98 54 72 86 Q62 92 50 84 Q38 92 28 86 C2 54 18 14 50 30 Z", "#d6483c");
    line(c, "M50 30 Q50 16 60 8", "#5a341f", 5);
    o(c, 34, 46, 6, 10, "#f08a7a", 0, 0.5);
  },
  jar: (c) => {
    p(c, "M24 28 H76 V86 Q76 94 66 94 H34 Q24 94 24 86 Z", "#bfe6ff");
    p(c, "M28 48 H72 V88 H28 Z", "#e0a33a", 0);
    p(c, "M28 14 H72 V28 H28 Z", "#d6483c");
    txt(c, "JAM", 50, 70, 15);
  },
  cheese: (c) => {
    p(c, "M8 62 L72 22 L92 46 V74 L8 84 Z", "#ffd24d");
    p(c, "M8 62 L92 46 L72 22 Z", "#ffe48a");
    for (const [x, y, r] of [[30, 72, 6], [58, 66, 8], [78, 62, 4]]) o(c, x, y, r, r, "#d9a320", 1.5);
  },
  bread: (c) => {
    p(c, "M10 52 Q10 24 50 24 Q90 24 90 52 Q90 62 82 62 V82 H18 V62 Q10 62 10 52 Z", "#d99a4e");
    line(c, "M32 34 l8 14 M50 32 l8 14 M68 34 l8 14", "#a86a2a", 4);
  },
  egg: (c) => {
    p(c, "M50 12 C72 12 84 52 80 68 C74 92 26 92 20 68 C16 52 28 12 50 12 Z", "#fff4dc");
    o(c, 40, 38, 6, 11, "#fff", 0, 0.5);
  },
  carrot: (c) => {
    p(c, "M58 30 Q76 40 68 50 L12 90 Q8 88 10 84 L46 30 Q52 22 58 30 Z", "#f0852a");
    line(c, "M58 30 Q70 6 74 12 M60 32 Q88 20 88 28 M56 28 Q56 8 60 8", "#3f8a3a", 6);
  },
  bottle: (c) => {
    p(c, "M40 8 H60 V28 Q72 38 72 52 V90 H28 V52 Q28 38 40 28 Z", "#6aab55");
    p(c, "M28 56 H72 V76 H28 Z", "#fff1c9", 1.5);
    txt(c, "OIL", 50, 72, 14);
  },
  pizza: (c) => drawPizza(c, 50, 52, 44, 0.85),
};

export function drawItem(c: C, id: string, x: number, y: number, size: number) {
  c.save();
  c.translate(x, y);
  c.scale(size / 100, size / 100);
  (ART[id] ?? ART.magnifier)(c);
  c.restore();
}

const cache = new Map<string, string>();
export function itemURL(id: string, size = 200) {
  const key = id + size;
  let url = cache.get(key);
  if (!url) {
    const cv = document.createElement("canvas");
    cv.width = cv.height = size;
    drawItem(cv.getContext("2d")!, id, 0, 0, size);
    url = cv.toDataURL();
    cache.set(key, url);
  }
  return url;
}
