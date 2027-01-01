// Original vector-painted character sprites. One drawing routine powers both the
// in-world Phaser sprites and the dialogue / notebook portraits.
export type CharId = "detective" | "bob" | "grandma" | "penguin" | "steve";
export type Face = "neutral" | "happy" | "nervous" | "angry" | "surprised" | "sad" | "smug";

export interface Pose {
  anim: "idle" | "walk" | "talk";
  t: number; // seconds
  face: Face;
  pizza?: boolean;
}

export const CHAR_W = 240;
export const CHAR_H = 320;

const OUT = "#2a1710";
type C = CanvasRenderingContext2D;

function shape(c: C, path: () => void, fill: string | CanvasGradient, line = 4) {
  c.beginPath();
  path();
  c.fillStyle = fill;
  c.fill();
  if (line) {
    c.lineWidth = line;
    c.strokeStyle = OUT;
    c.lineJoin = "round";
    c.stroke();
  }
}
const ell = (c: C, x: number, y: number, rx: number, ry: number, fill: string | CanvasGradient, line = 4, rot = 0) =>
  shape(c, () => c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2), fill, line);
function grad(c: C, y0: number, y1: number, a: string, b: string) {
  const g = c.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, a);
  g.addColorStop(1, b);
  return g;
}
function limb(c: C, x1: number, y1: number, cx: number, cy: number, x2: number, y2: number, w: number, color: string) {
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(x1, y1);
  c.quadraticCurveTo(cx, cy, x2, y2);
  c.strokeStyle = OUT;
  c.lineWidth = w + 8;
  c.stroke();
  c.strokeStyle = color;
  c.lineWidth = w;
  c.stroke();
}
function curve(c: C, pts: number[], w = 4, color = OUT) {
  c.beginPath();
  c.moveTo(pts[0], pts[1]);
  c.quadraticCurveTo(pts[2], pts[3], pts[4], pts[5]);
  c.strokeStyle = color;
  c.lineWidth = w;
  c.lineCap = "round";
  c.stroke();
}

interface EyeOpts {
  x: number;
  y: number;
  gap: number;
  r: number;
  iris: string;
  slit?: boolean;
  lid: string;
}

function eyes(c: C, o: EyeOpts, face: Face, blink: boolean) {
  for (const s of [-1, 1]) {
    const ex = o.x + s * o.gap;
    const big = face === "surprised" ? 1.2 : 1;
    const rx = o.r * big;
    const ry = o.r * 1.15 * big;
    if (blink || face === "happy") {
      const up = face === "happy" ? -o.r : o.r * 0.6;
      curve(c, [ex - rx, o.y + 2, ex, o.y + up, ex + rx, o.y + 2], 4.5);
      continue;
    }
    ell(c, ex, o.y, rx, ry, "#fffaf0", 3);
    let px = ex - s * 1.5;
    let py = o.y + 1;
    if (face === "nervous") px += 4;
    if (face === "sad") py += 3;
    ell(c, px, py, rx * 0.62, ry * 0.62, o.iris, 0);
    ell(c, px, py, o.slit ? rx * 0.18 : rx * 0.34, o.slit ? ry * 0.55 : ry * 0.34, "#140a06", 0);
    ell(c, px - 3, py - 4, rx * 0.18, rx * 0.18, "#fff", 0);
    if (face === "smug" || face === "angry") {
      c.save();
      c.beginPath();
      c.ellipse(ex, o.y, rx + 2, ry + 2, 0, 0, Math.PI * 2);
      c.clip();
      const slant = face === "angry" ? -s * 7 : 0;
      shape(
        c,
        () => {
          c.moveTo(ex - rx - 4, o.y - ry - 6);
          c.lineTo(ex + rx + 4, o.y - ry - 6);
          c.lineTo(ex + rx + 4, o.y - 3 + slant);
          c.lineTo(ex - rx - 4, o.y - 3 - slant);
          c.closePath();
        },
        o.lid,
        3,
      );
      c.restore();
    }
  }
  // brows
  const by = o.y - o.r * 1.75;
  for (const s of [-1, 1]) {
    const ex = o.x + s * o.gap;
    let inner = 0;
    let outer = 0;
    if (face === "angry") inner = 8;
    if (face === "sad" || face === "nervous") inner = -8;
    if (face === "surprised") inner = outer = -7;
    if (face === "smug" && s === 1) inner = outer = -6;
    curve(c, [ex - s * o.r, by + inner, ex, by - 4 + (inner + outer) / 2, ex + s * o.r, by + outer], 4.5);
  }
  if (face === "nervous") {
    shape(
      c,
      () => {
        const sx = o.x + o.gap + o.r + 14;
        c.moveTo(sx, o.y - 30);
        c.quadraticCurveTo(sx + 11, o.y - 10, sx, o.y - 8);
        c.quadraticCurveTo(sx - 11, o.y - 10, sx, o.y - 30);
      },
      "#8fd8ff",
      2.5,
    );
  }
}

function mouth(c: C, x: number, y: number, w: number, face: Face, open: number) {
  if (open > 0.15 || face === "surprised") {
    const h = face === "surprised" && open <= 0.15 ? w * 0.6 : 4 + open * w * 0.65;
    const mw = face === "surprised" ? w * 0.45 : w * 0.7;
    ell(c, x, y + h / 3, mw, h, "#6b1d1d", 3);
    ell(c, x, y + h / 3 + h * 0.45, mw * 0.55, h * 0.35, "#e9717a", 0);
    return;
  }
  if (face === "happy") {
    shape(
      c,
      () => {
        c.moveTo(x - w, y - 3);
        c.quadraticCurveTo(x, y + w * 1.4, x + w, y - 3);
        c.closePath();
      },
      "#8a2a2a",
      3,
    );
  } else if (face === "sad" || face === "angry") curve(c, [x - w * 0.8, y + 7, x, y - 6, x + w * 0.8, y + 7]);
  else if (face === "smug") curve(c, [x - w * 0.8, y + 2, x + 4, y + 11, x + w, y - 6]);
  else if (face === "nervous") {
    curve(c, [x - w * 0.8, y + 3, x - w * 0.4, y - 4, x, y + 3]);
    curve(c, [x, y + 3, x + w * 0.4, y + 9, x + w * 0.8, y + 1]);
  } else curve(c, [x - w * 0.7, y, x, y + 8, x + w * 0.7, y]);
}

export function drawPizza(c: C, x: number, y: number, r: number, squash = 0.5) {
  c.save();
  c.translate(x, y);
  c.scale(1, squash);
  ell(c, 0, 0, r, r, "#c9822f", 4);
  ell(c, 0, 0, r * 0.84, r * 0.84, "#ffd24d", 0);
  for (const [a, b] of [[-0.4, -0.3], [0.35, -0.4], [0.1, 0.1], [-0.35, 0.4], [0.45, 0.3]])
    ell(c, a * r, b * r, r * 0.15, r * 0.15, "#c0392b", 2);
  c.restore();
}

export function drawCharacter(c: C, id: CharId, pose: Pose) {
  const { anim, t, face } = pose;
  c.clearRect(0, 0, CHAR_W, CHAR_H);
  c.save();
  const walking = anim === "walk";
  const ph = t * 10;
  const swing = walking ? Math.sin(ph) : 0;
  const lift = (s: number) => (walking ? Math.max(0, Math.sin(ph + (s > 0 ? 0 : Math.PI))) * 14 : 0);
  const bob = walking ? -Math.abs(Math.cos(ph)) * 6 : Math.sin(t * 2.4) * 2.2;
  const blink = t % 3.3 > 3.16;
  const open = anim === "talk" ? Math.abs(Math.sin(t * 13) * Math.sin(t * 4.7 + 1)) : 0;
  const tilt = anim === "talk" ? Math.sin(t * 5) * 0.04 : walking ? swing * 0.025 : Math.sin(t * 1.1) * 0.015;
  const head = (hx: number, hy: number, fn: () => void) => {
    c.save();
    c.translate(hx, hy + bob);
    c.rotate(tilt);
    c.translate(-hx, -hy);
    fn();
    c.restore();
  };
  const gest = anim === "talk" ? Math.sin(t * 6) * 16 : 0;

  if (id === "bob") {
    const fur = "#f39a36";
    const dk = "#c96a17";
    const cream = "#ffe8c2";
    // tail
    const tw = Math.sin(t * 3) * 18;
    limb(c, 160, 255 + bob, 222 + tw * 0.3, 260, 205 + tw, 180 + bob, 20, fur);
    ell(c, 205 + tw, 180 + bob, 10, 11, dk, 0);
    for (const s of [-1, 1]) {
      const x = 120 + s * 30 + s * swing * 4;
      limb(c, 120 + s * 26, 255 + bob, x, 275, x, 290 - lift(s), 30, fur);
      ell(c, x + s * 3, 296 - lift(s), 24, 13, cream);
    }
    ell(c, 120, 230 + bob, 64, 58, grad(c, 170, 290, "#ffab45", "#df7e1f"));
    ell(c, 120, 242 + bob, 40, 42, cream, 0);
    for (const s of [-1, 1]) {
      curve(c, [120 + s * 63, 212 + bob, 120 + s * 48, 216 + bob, 120 + s * 42, 224 + bob], 6, dk);
      curve(c, [120 + s * 64, 232 + bob, 120 + s * 50, 234 + bob, 120 + s * 45, 242 + bob], 6, dk);
    }
    if (pose.pizza) drawPizza(c, 120, 226 + bob, 72, 0.5);
    for (const s of [-1, 1]) {
      const ax = 120 + s * (pose.pizza ? 58 : 50);
      const ay = (pose.pizza ? 232 : 250) + bob - swing * s * 9 - (s > 0 && !pose.pizza ? Math.abs(gest) : 0);
      limb(c, 120 + s * 48, 205 + bob, 120 + s * 76, 225 + bob, ax, ay, 22, fur);
      ell(c, ax, ay + 2, 14, 13, cream);
    }
    // collar & bell
    shape(c, () => c.ellipse(120, 180 + bob, 42, 12, 0, 0, Math.PI), "#c8323c", 3);
    ell(c, 120, 195 + bob, 9, 9, "#ffd447", 3);
    head(120, 130, () => {
      for (const s of [-1, 1]) {
        const flick = s > 0 && t % 4 > 3.7 ? 5 : 0;
        shape(c, () => {
          c.moveTo(120 + s * 68, 100);
          c.quadraticCurveTo(120 + s * 72 + flick, 40, 120 + s * 60 + flick, 36);
          c.quadraticCurveTo(120 + s * 36, 44, 120 + s * 18, 66);
        }, fur);
        shape(c, () => {
          c.moveTo(120 + s * 57, 80);
          c.lineTo(120 + s * 57 + flick, 50);
          c.lineTo(120 + s * 34, 68);
        }, "#ffa3a3", 0);
      }
      ell(c, 120, 122, 78, 66, grad(c, 60, 190, "#ffb04a", "#ea8a25"));
      for (const dx of [-22, 0, 22]) curve(c, [120 + dx, 60, 120 + dx * 0.9, 72, 120 + dx * 0.8, dx ? 80 : 88], 8, dk);
      for (const s of [-1, 1]) {
        curve(c, [120 + s * 76, 120, 120 + s * 62, 122, 120 + s * 55, 128], 6, dk);
        curve(c, [120 + s * 73, 140, 120 + s * 62, 140, 120 + s * 56, 144], 6, dk);
      }
      ell(c, 103, 151, 27, 20, cream, 0);
      ell(c, 137, 151, 27, 20, cream, 0);
      eyes(c, { x: 120, y: 116, gap: 30, r: 16, iris: "#7cc23f", slit: true, lid: "#ea8a25" }, face, blink);
      shape(c, () => {
        c.moveTo(111, 138);
        c.quadraticCurveTo(120, 133, 129, 138);
        c.quadraticCurveTo(120, 152, 111, 138);
      }, "#e96f7a", 2.5);
      mouth(c, 120, 156, 17, face, open);
      for (const s of [-1, 1])
        for (const k of [-1, 0, 1])
          curve(c, [120 + s * 40, 148 + k * 6, 120 + s * 66, 144 + k * 10, 120 + s * 94, 146 + k * 15], 2, "#fff3df");
    });
  } else if (id === "penguin") {
    const body = grad(c, 70, 290, "#33405c", "#151b2c");
    const wob = walking ? swing * 0.09 : 0;
    for (const s of [-1, 1]) ell(c, 120 + s * 34 + s * swing * 3, 298 - lift(s), 30, 12, "#f6a02b");
    c.translate(120, 290);
    c.rotate(wob);
    c.translate(-120, -290);
    for (const s of [-1, 1]) {
      const flap = s > 0 ? Math.abs(gest) * 2 : swing * 10;
      limb(c, 120 + s * 60, 170 + bob, 120 + s * 100, 200 + bob, 120 + s * 88, 240 + bob - flap, 24, "#232c44");
    }
    head(120, 150, () => {
      shape(c, () => {
        c.moveTo(120, 62);
        c.bezierCurveTo(210, 62, 188, 170, 196, 215);
        c.bezierCurveTo(214, 300, 26, 300, 44, 215);
        c.bezierCurveTo(52, 170, 30, 62, 120, 62);
      }, body);
      shape(c, () => {
        c.moveTo(120, 104);
        c.bezierCurveTo(150, 74, 188, 110, 164, 160);
        c.bezierCurveTo(205, 300, 35, 300, 76, 160);
        c.bezierCurveTo(52, 110, 90, 74, 120, 104);
      }, "#fbf6ea", 0);
      curve(c, [112, 64, 110, 40, 134, 44], 6);
      eyes(c, { x: 120, y: 122, gap: 24, r: 14, iris: "#2a3a66", lid: "#fbf6ea" }, face, blink);
      ell(c, 82, 148, 10, 6, "#ffb3ab", 0);
      ell(c, 158, 148, 10, 6, "#ffb3ab", 0);
      const o = open * 18 + (face === "surprised" ? 9 : 0);
      shape(c, () => {
        c.moveTo(98, 148);
        c.quadraticCurveTo(120, 132, 142, 148);
        c.quadraticCurveTo(120, face === "happy" ? 168 : face === "sad" ? 152 : 160, 98, 148);
      }, "#ffb42e", 3);
      if (o > 2)
        shape(c, () => {
          c.moveTo(104, 156);
          c.quadraticCurveTo(120, 160 + o * 1.6, 136, 156);
          c.quadraticCurveTo(120, 160, 104, 156);
        }, "#e58a1a", 3);
      // bow tie
      for (const s of [-1, 1])
        shape(c, () => {
          c.moveTo(120, 184);
          c.lineTo(120 + s * 30, 170);
          c.lineTo(120 + s * 30, 198);
          c.closePath();
        }, "#d63d4f", 3);
      ell(c, 120, 184, 8, 8, "#a82a3a", 3);
    });
  } else {
    const isG = id === "grandma";
    const isS = id === "steve";
    const skin = isG ? "#f6c9a4" : isS ? "#e5ac82" : "#f2bd93";
    const top = isG ? "#8a5aa8" : isS ? "#4c9a6a" : "#b98a4d";
    const topD = isG ? "#6a4088" : isS ? "#2f7350" : "#8c6332";
    const pants = isG ? "#6a4088" : isS ? "#3d5a8a" : "#4a3a55";
    const shoe = isG ? "#c95b7a" : isS ? "#eee6da" : "#5a341f";
    // legs
    for (const s of [-1, 1]) {
      const x = 120 + s * 22 + s * swing * 5;
      limb(c, 120 + s * 20, 235 + bob, x, 265, x, 290 - lift(s), 24, isG ? skin : pants);
      ell(c, x + s * 6, 297 - lift(s), 23, 12, shoe);
    }
    // torso
    shape(c, () => {
      c.moveTo(84, 165 + bob);
      c.quadraticCurveTo(120, 148 + bob, 156, 165 + bob);
      c.quadraticCurveTo(isG ? 178 : 168, 220 + bob, isG ? 182 : 162, (isG ? 272 : id === "detective" ? 268 : 250) + bob);
      c.quadraticCurveTo(120, (isG ? 286 : 262) + bob, isG ? 58 : 78, (isG ? 272 : id === "detective" ? 268 : 250) + bob);
      c.quadraticCurveTo(isG ? 62 : 72, 220 + bob, 84, 165 + bob);
    }, grad(c, 160, 280, top, topD));
    if (isG) {
      shape(c, () => c.roundRect(90, 196 + bob, 60, 72, [8, 8, 26, 26]), "#fff3e0", 3);
      for (const [x, y] of [[104, 215], [136, 222], [112, 246], [134, 250]]) ell(c, x, y + bob, 4, 4, "#e77c8d", 0);
      curve(c, [92, 196 + bob, 100, 175 + bob, 104, 162 + bob], 4, "#fff3e0");
      curve(c, [148, 196 + bob, 140, 175 + bob, 136, 162 + bob], 4, "#fff3e0");
    } else if (isS) {
      shape(c, () => c.roundRect(92, 212 + bob, 56, 28, 10), "#3e8459", 3);
      curve(c, [110, 166 + bob, 108, 188 + bob, 110, 204 + bob], 3, "#eef");
      curve(c, [130, 166 + bob, 132, 184 + bob, 130, 198 + bob], 3, "#eef");
    } else {
      curve(c, [120, 168 + bob, 118, 215 + bob, 120, 262 + bob], 3);
      shape(c, () => c.rect(78, 220 + bob, 84, 13), "#6b4422", 3);
      shape(c, () => c.rect(110, 218 + bob, 20, 17), "#ffd447", 3);
      for (const s of [-1, 1])
        shape(c, () => {
          c.moveTo(120, 184 + bob);
          c.lineTo(120 + s * 38, 160 + bob);
          c.lineTo(120 + s * 20, 196 + bob);
          c.closePath();
        }, "#cfa066", 3);
    }
    // arms
    for (const s of [-1, 1]) {
      const raise = s > 0 ? Math.abs(gest) * 2.4 : 0;
      const hx = 120 + s * (64 + raise * 0.3) - s * swing * 2;
      const hy = 228 + bob + swing * s * 14 - raise;
      limb(c, 120 + s * 38, 175 + bob, 120 + s * 72, 190 + bob, hx, hy, 22, top);
      ell(c, hx, hy + 4, 11, 12, skin);
    }
    head(120, 115, () => {
      if (isG) {
        ell(c, 120, 42, 30, 26, "#dcdde6");
        curve(c, [92, 26, 130, 44, 152, 30], 5, "#c9782f");
        ell(c, 120, 100, 66, 62, "#dcdde6");
      }
      for (const s of [-1, 1]) ell(c, 120 + s * 56, 116, 12, 15, skin);
      ell(c, 120, 112, 56, 58, grad(c, 60, 180, skin, isS ? "#d79a70" : "#eab08a"));
      if (isG) {
        shape(c, () => {
          c.moveTo(64, 108);
          c.bezierCurveTo(58, 40, 182, 40, 176, 108);
          c.bezierCurveTo(160, 74, 132, 88, 120, 66);
          c.bezierCurveTo(108, 88, 80, 74, 64, 108);
        }, "#e6e7ef", 3);
      } else if (isS) {
        shape(c, () => {
          c.moveTo(62, 104);
          c.bezierCurveTo(48, 50, 90, 36, 104, 48);
          c.lineTo(108, 30);
          c.bezierCurveTo(130, 44, 150, 30, 152, 48);
          c.bezierCurveTo(190, 50, 184, 92, 178, 106);
          c.bezierCurveTo(166, 82, 150, 80, 138, 86);
          c.lineTo(140, 70);
          c.bezierCurveTo(112, 92, 82, 80, 62, 104);
        }, "#5a321f");
        curve(c, [58, 112, 56, 20, 182, 108], 9, "#262b38");
        for (const s of [-1, 1]) shape(c, () => c.roundRect(120 + s * 60 - 11, 94, 22, 40, 10), "#e4574c", 3);
      } else {
        shape(c, () => {
          c.moveTo(66, 96);
          c.quadraticCurveTo(90, 76, 110, 82);
          c.quadraticCurveTo(140, 70, 174, 96);
          c.lineTo(170, 72);
          c.lineTo(70, 72);
        }, "#7a3f1e", 3);
        shape(c, () => {
          c.moveTo(60, 80);
          c.bezierCurveTo(60, 16, 180, 16, 180, 80);
          c.closePath();
        }, "#a8743f");
        shape(c, () => c.ellipse(120, 80, 82, 13, 0, 0, Math.PI * 2), "#936032");
        curve(c, [92, 36, 100, 56, 96, 78], 3, "#6b4422");
        curve(c, [148, 36, 140, 56, 144, 78], 3, "#6b4422");
        ell(c, 120, 32, 12, 7, "#d63d4f", 3);
      }
      eyes(c, { x: 120, y: 112, gap: 22, r: 11, iris: isG ? "#4a78b0" : "#6a4022", lid: skin }, face, blink);
      ell(c, 120, 130, 8, 6, isS ? "#d28f65" : "#e9a27e", 2.5);
      ell(c, 85, 134, 11, 7, "rgba(240,100,100,0.4)", 0);
      ell(c, 155, 134, 11, 7, "rgba(240,100,100,0.4)", 0);
      mouth(c, 120, 148, 16, face, open);
      if (isG) {
        for (const s of [-1, 1]) ell(c, 120 + s * 22, 114, 18, 17, "rgba(200,230,255,0.18)", 3);
        curve(c, [103, 112, 120, 104, 137, 112], 3);
      }
    });
  }
  c.restore();
}
