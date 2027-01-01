// Phaser 3 world: animated title scene and the explorable house.
import Phaser from "phaser";
import { CHAR_H, CHAR_W, drawCharacter, drawPizza } from "../art/characters";
import type { CharId, Face, Pose } from "../art/characters";
import { drawItem, pawPrint } from "../art/items";
import kitchen from "../assets/kitchen.jpg";
import living from "../assets/living.jpg";
import bedroom from "../assets/bedroom.jpg";
import backyard from "../assets/backyard.jpg";
import title from "../assets/title.jpg";
import { ROOMS } from "../game/rooms";
import type { Exit, Hotspot } from "../game/rooms";
import { NAMES, ROOM_NAMES } from "../game/data";
import type { ClueId, RoomId } from "../game/data";
import { interact } from "../game/logic";
import { talkTo } from "../game/dialogue";
import { get, has, isBusy, setGame } from "../game/store";
import { sfx } from "../game/audio";

export const input = { keys: new Set<string>(), joy: { x: 0, y: 0 } };

const images: Record<string, HTMLImageElement> = {};
function preload() {
  return Promise.all(
    Object.entries({ kitchen, living, bedroom, backyard, title }).map(
      ([k, src]) =>
        new Promise<void>((res) => {
          const img = new Image();
          img.onload = img.onerror = () => {
            images[k] = img;
            res();
          };
          img.src = src;
        }),
    ),
  );
}

const CLUE_AT: Record<string, ClueId> = {
  box: "box", crumbs: "crumbs", prints: "footprints", counter: "sauce", fridge: "packet", sofa: "fur",
  shelf: "receipt", cattree: "smell", computer: "videos", scraps: "note", bed: "plate", drawer: "photo",
  bins: "fishbones", gprints: "pawmatch", doghouse: "hideout",
};

function canvasTex(scene: Phaser.Scene, key: string, w: number, h: number, draw?: (c: CanvasRenderingContext2D) => void) {
  if (scene.textures.exists(key)) return scene.textures.get(key) as Phaser.Textures.CanvasTexture;
  const t = scene.textures.createCanvas(key, w, h)!;
  draw?.(t.getContext());
  t.refresh();
  return t;
}
function addImages(scene: Phaser.Scene) {
  for (const [k, img] of Object.entries(images)) if (!scene.textures.exists(k) && img.width) scene.textures.addImage(k, img);
  canvasTex(scene, "dot", 16, 16, (c) => {
    const g = c.createRadialGradient(8, 8, 0, 8, 8, 8);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = g;
    c.fillRect(0, 0, 16, 16);
  });
  canvasTex(scene, "glow", 128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "rgba(255,240,180,0.9)");
    g.addColorStop(1, "rgba(255,240,180,0)");
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });
}

class Actor {
  img: Phaser.GameObjects.Image;
  shadow: Phaser.GameObjects.Ellipse;
  tex: Phaser.Textures.CanvasTexture;
  x: number;
  y: number;
  face: Face = "neutral";
  anim: Pose["anim"] = "idle";
  pizza = false;
  flip = false;
  private last = 0;
  scene: Phaser.Scene;
  id: CharId;
  base: number;
  constructor(scene: Phaser.Scene, id: CharId, x: number, y: number, base: number) {
    this.scene = scene;
    this.id = id;
    this.base = base;
    this.x = x;
    this.y = y;
    this.tex = canvasTex(scene, "actor-" + id, CHAR_W, CHAR_H);
    this.shadow = scene.add.ellipse(x, y, 130 * base, 30 * base, 0x000000, 0.35);
    this.img = scene.add.image(x, y, "actor-" + id).setOrigin(0.5, 303 / CHAR_H);
    this.render(0, true);
  }
  get scale() {
    return this.base * (0.9 + Phaser.Math.Clamp((this.y - 430) / 270, 0, 1) * 0.22);
  }
  render(time: number, force = false) {
    const s = this.scale;
    this.img.setPosition(this.x, this.y).setScale(s).setDepth(this.y).setFlipX(this.flip);
    this.shadow.setPosition(this.x, this.y).setDepth(this.y - 1).setScale(s / this.base);
    if (force || time - this.last > 66) {
      this.last = time;
      drawCharacter(this.tex.getContext(), this.id, { anim: this.anim, t: time / 1000, face: this.face, pizza: this.pizza });
      this.tex.refresh();
    }
  }
}

const CELL = 20;
function free(room: RoomId, x: number, y: number) {
  const r = ROOMS[room];
  const [wx, wy, ww, wh] = r.walk;
  if (x < wx || x > wx + ww || y < wy || y > wy + wh) return false;
  return !r.blocks.some(([bx, by, bw, bh]) => x > bx && x < bx + bw && y > by && y < by + bh);
}

/** Small A* so tap-to-walk goes around furniture. */
function findPath(room: RoomId, sx: number, sy: number, tx: number, ty: number) {
  const W = 1280 / CELL;
  const H = 720 / CELL;
  const key = (cx: number, cy: number) => cy * W + cx;
  const ok = (cx: number, cy: number) => cx >= 0 && cy >= 0 && cx < W && cy < H && free(room, cx * CELL + 10, cy * CELL + 10);
  const s = [Math.floor(sx / CELL), Math.floor(sy / CELL)];
  const g = [Math.floor(tx / CELL), Math.floor(ty / CELL)];
  const open = [{ x: s[0], y: s[1], c: 0, f: 0 }];
  const came = new Map<number, number>();
  const cost = new Map<number, number>([[key(s[0], s[1]), 0]]);
  let best = key(s[0], s[1]);
  let bestD = Infinity;
  while (open.length) {
    let bi = 0;
    for (let i = 1; i < open.length; i++) if (open[i].f < open[bi].f) bi = i;
    const n = open.splice(bi, 1)[0];
    const nk = key(n.x, n.y);
    const d = Math.hypot(n.x - g[0], n.y - g[1]);
    if (d < bestD) {
      bestD = d;
      best = nk;
    }
    if (d === 0) break;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
      const x = n.x + dx;
      const y = n.y + dy;
      if (!ok(x, y)) continue;
      const k = key(x, y);
      const c = n.c + Math.hypot(dx, dy);
      if (c >= (cost.get(k) ?? Infinity)) continue;
      cost.set(k, c);
      came.set(k, nk);
      open.push({ x, y, c, f: c + Math.hypot(x - g[0], y - g[1]) });
    }
  }
  const path: [number, number][] = [];
  let k = best;
  while (came.has(k)) {
    path.unshift([(k % W) * CELL + 10, Math.floor(k / W) * CELL + 10]);
    k = came.get(k)!;
  }
  if (free(room, tx, ty) && bestD <= 1) path.push([tx, ty]);
  return path;
}

type Target = { type: "npc" } | { type: "spot"; spot: Hotspot } | { type: "exit"; exit: Exit };

class RoomScene extends Phaser.Scene {
  room: RoomId = "kitchen";
  player!: Actor;
  npc!: Actor;
  path: [number, number][] = [];
  pending: Target | null = null;
  markers: { spot: Hotspot; ring: Phaser.GameObjects.Image; dot: Phaser.GameObjects.Text }[] = [];
  label!: Phaser.GameObjects.Text;
  prompt!: Phaser.GameObjects.Text;
  nameTag!: Phaser.GameObjects.Text;
  hoverPos: [number, number] | null = null;
  stepT = 0;
  wanderT = 2000;
  npcGoal: [number, number] | null = null;
  leaving = false;
  saveT = 0;

  constructor() {
    super("room");
  }

  create() {
    addImages(this);
    const g = get().game;
    this.room = g.room;
    const def = ROOMS[this.room];
    this.leaving = false;
    this.path = [];
    this.pending = null;
    this.npcGoal = null;
    this.markers = [];
    this.add.image(0, 0, this.room).setOrigin(0).setDisplaySize(1280, 720).setDepth(-10);
    this.ambience();

    if (this.room === "kitchen") {
      canvasTex(this, "trail", 420, 110, (c) => {
        for (let i = 0; i < 6; i++) pawPrint(c, 40 + i * 66, 66 + (i % 2) * -26, 30, 1.5, "rgba(250,240,215,0.85)");
      });
      this.add.image(390, 630, "trail").setDepth(-5).setAlpha(has("footprints") ? 0.9 : 0.2);
    }
    if (this.room === "backyard") {
      canvasTex(this, "mud", 260, 110, (c) => {
        for (let i = 0; i < 4; i++) pawPrint(c, 40 + i * 58, 66 + (i % 2) * -26, 30, 1.3, "rgba(60,30,10,0.75)");
      });
      this.add.image(715, 625, "mud").setDepth(-5);
    }

    for (const spot of def.hotspots) {
      if (spot.prop) {
        const p = spot.prop;
        canvasTex(this, "prop-" + p.art, 128, 128, (c) => drawItem(c, p.art, 0, 0, 128));
        this.add.image(p.x, p.y, "prop-" + p.art).setDisplaySize(p.size, p.size * 0.75).setDepth(-4);
      }
      const [x, y, w, h] = spot.rect;
      const mx = x + w / 2;
      const my = y + h / 2;
      const ring = this.add.image(mx, my, "glow").setDepth(900).setDisplaySize(54, 54).setBlendMode(Phaser.BlendModes.ADD);
      const dot = this.add
        .text(mx, my, "✦", { fontSize: "24px", color: "#fff6c2", stroke: "#5a3410", strokeThickness: 4 })
        .setOrigin(0.5)
        .setDepth(901);
      this.markers.push({ spot, ring, dot });
    }

    for (const e of def.exits) {
      const angle = { right: 0, down: 90, left: 180, up: 270 }[e.dir];
      canvasTex(this, "arrow", 90, 70, (c) => {
        c.fillStyle = "#ffd447";
        c.strokeStyle = "#3a1d0c";
        c.lineWidth = 6;
        c.lineJoin = "round";
        const p = new Path2D("M8 22 H46 V8 L84 35 L46 62 V48 H8 Z");
        c.fill(p);
        c.stroke(p);
      });
      const ay = e.dir === "down" ? e.y + 2 : e.y - 20;
      const a = this.add.image(e.x, ay, "arrow").setAngle(angle).setDepth(950).setScale(0.7);
      this.tweens.add({ targets: a, scale: 0.86, yoyo: true, repeat: -1, duration: 550, ease: "Sine.inOut" });
      this.add
        .text(Phaser.Math.Clamp(e.x, 90, 1190), ay - 46, ROOM_NAMES[e.to], {
          fontFamily: "Fredoka, Trebuchet MS", fontSize: "19px", color: "#fff3d6", backgroundColor: "#4a2512dd", padding: { x: 10, y: 4 },
        })
        .setOrigin(0.5)
        .setDepth(951);
    }

    this.player = new Actor(this, "detective", g.x, g.y, 0.82);
    this.npc = new Actor(this, def.npc.id, def.npc.x, def.npc.y, def.npc.scale);
    const txt = (size: number, bg: string, color: string) =>
      this.add
        .text(0, 0, "", { fontFamily: "Fredoka, Trebuchet MS", fontSize: size + "px", color, backgroundColor: bg, padding: { x: 12, y: 6 } })
        .setOrigin(0.5)
        .setDepth(2000)
        .setVisible(false);
    this.label = txt(22, "#fff3d6", "#3a1d0c");
    this.prompt = txt(20, "#3a1d0cee", "#fff3d6");
    this.nameTag = txt(17, "#00000088", "#ffffff").setVisible(true);
    this.nameTag.setText(NAMES[def.npc.id]).setDepth(960);
    this.cameras.main.fadeIn(280, 10, 5, 20);
  }

  ambience() {
    const particles = (config: Phaser.Types.GameObjects.Particles.ParticleEmitterConfig, depth = 800) =>
      this.add.particles(0, 0, "dot", config).setDepth(depth);
    const glow = (x: number, y: number, s: number, color: number, a: number, dur: number) => {
      const i = this.add.image(x, y, "glow").setDisplaySize(s, s).setTint(color).setAlpha(a).setBlendMode(Phaser.BlendModes.ADD).setDepth(-6);
      this.tweens.add({ targets: i, alpha: a * 0.45, yoyo: true, repeat: -1, duration: dur });
    };
    if (this.room !== "backyard")
      particles({ x: { min: 100, max: 1180 }, y: { min: 80, max: 600 }, lifespan: 7000, speedY: { min: -8, max: 10 }, speedX: { min: -8, max: 8 }, scale: { min: 0.15, max: 0.4 }, alpha: { start: 0.5, end: 0 }, frequency: 220 });
    if (this.room === "kitchen") {
      particles({ x: { min: 545, max: 590 }, y: 272, lifespan: 1900, speedY: { min: -40, max: -20 }, speedX: { min: -8, max: 8 }, scale: { start: 0.7, end: 2.6 }, alpha: { start: 0.25, end: 0 }, frequency: 160 }, -6);
      glow(815, 190, 360, 0xfff0c0, 0.25, 2600);
    }
    if (this.room === "living") glow(978, 252, 190, 0x88bbff, 0.55, 140);
    if (this.room === "bedroom") {
      glow(885, 300, 260, 0xffcc77, 0.45, 1900);
      glow(68, 350, 200, 0xffaa55, 0.5, 900);
    }
    if (this.room === "backyard") {
      glow(620, 170, 520, 0xffaa55, 0.3, 3000);
      particles({ x: { min: 20, max: 420 }, y: { min: 20, max: 200 }, lifespan: 6000, speedY: { min: 25, max: 55 }, speedX: { min: 10, max: 50 }, scale: { min: 0.45, max: 0.8 }, tint: [0x7cb342, 0xffb300, 0x9ccc65], rotate: { start: 0, end: 360 }, frequency: 480 });
      for (let i = 0; i < 3; i++) {
        const key = "fly" + i;
        canvasTex(this, key, 30, 24, (c) => {
          c.fillStyle = ["#ff8ad0", "#ffe14d", "#8fd3ff"][i];
          for (const s of [-1, 1]) {
            c.beginPath();
            c.ellipse(15 + s * 7, 9, 7, 8, s * 0.4, 0, 7);
            c.ellipse(15 + s * 6, 18, 5, 5, 0, 0, 7);
            c.fill();
          }
          c.fillStyle = "#3a1d0c";
          c.fillRect(14, 4, 3, 18);
        });
        const f = this.add.image(250 + i * 340, 380 + i * 30, key).setDepth(850).setScale(0.75);
        this.tweens.add({ targets: f, x: f.x + 160, y: f.y - 90, yoyo: true, repeat: -1, duration: 3600 + i * 700, ease: "Sine.inOut" });
        this.tweens.add({ targets: f, scaleX: 0.25, yoyo: true, repeat: -1, duration: 110 });
      }
    }
  }

  pick(x: number, y: number): Target | null {
    const def = ROOMS[this.room];
    const n = this.npc;
    const s = n.scale;
    if (Math.abs(x - n.x) < 75 * s && y < n.y + 10 && y > n.y - 260 * s) return { type: "npc" };
    const exit = def.exits.find((e) => Math.hypot(e.x - x, e.y - 20 - y) < 65);
    if (exit) return { type: "exit", exit };
    const hits = def.hotspots
      .filter((h) => x >= h.rect[0] && x <= h.rect[0] + h.rect[2] && y >= h.rect[1] && y <= h.rect[1] + h.rect[3])
      .sort((a, b) => a.rect[2] * a.rect[3] - b.rect[2] * b.rect[3]);
    return hits[0] ? { type: "spot", spot: hits[0] } : null;
  }

  click(x: number, y: number) {
    if (isBusy() || this.leaving) return;
    const t = this.pick(x, y);
    this.pending = t;
    let tx = x;
    let ty = y;
    if (t?.type === "spot") [tx, ty] = t.spot.stand;
    if (t?.type === "exit") [tx, ty] = [t.exit.x, t.exit.y];
    if (t?.type === "npc") {
      ty = this.npc.y + 10;
      tx = this.npc.x + (this.player.x < this.npc.x ? -120 : 120);
      if (!free(this.room, tx, ty)) tx = this.npc.x + (this.player.x < this.npc.x ? 120 : -120);
    }
    const [wx, wy, ww, wh] = ROOMS[this.room].walk;
    tx = Phaser.Math.Clamp(tx, wx + 2, wx + ww - 2);
    ty = Phaser.Math.Clamp(ty, wy + 2, wy + wh - 2);
    this.path = findPath(this.room, this.player.x, this.player.y, tx, ty);
    const ping = this.add.circle(tx, ty, 8).setStrokeStyle(4, 0xfff3b0).setDepth(899);
    this.tweens.add({ targets: ping, scale: 3, alpha: 0, duration: 450, onComplete: () => ping.destroy() });
    if (!this.path.length) this.arrive();
  }

  nearest(): Target | null {
    const p = this.player;
    const def = ROOMS[this.room];
    let best: Target | null = null;
    let bd = 1;
    const consider = (t: Target, x: number, y: number, range: number) => {
      const d = Math.hypot(p.x - x, (p.y - y) * 1.4) / range;
      if (d < bd) {
        bd = d;
        best = t;
      }
    };
    consider({ type: "npc" }, this.npc.x, this.npc.y, 150);
    def.hotspots.forEach((spot) => consider({ type: "spot", spot }, spot.stand[0], spot.stand[1], 100));
    def.exits.forEach((exit) => consider({ type: "exit", exit }, exit.x, exit.y, 90));
    return best;
  }

  activate(t: Target) {
    this.path = [];
    this.pending = null;
    input.keys.clear();
    if (t.type === "npc") {
      this.player.flip = this.npc.x < this.player.x;
      talkTo(ROOMS[this.room].npc.id);
    } else if (t.type === "spot") interact(t.spot.id);
    else this.leave(t.exit);
  }

  arrive() {
    const t = this.pending;
    this.pending = null;
    if (t) this.activate(t);
  }

  action() {
    if (isBusy() || this.leaving) return;
    const t = this.nearest();
    if (t) this.activate(t);
  }

  leave(e: Exit) {
    this.leaving = true;
    sfx("door");
    this.cameras.main.fadeOut(250, 10, 5, 20);
    this.time.delayedCall(270, () => setGame({ room: e.to, x: e.spawn[0], y: e.spawn[1] }));
  }

  hover(x: number, y: number) {
    this.hoverPos = [x, y];
  }

  update(time: number, delta: number) {
    const g = get().game;
    if (g.room !== this.room) {
      this.scene.restart();
      return;
    }
    const dt = Math.min(delta, 50) / 1000;
    const busy = isBusy();
    const p = this.player;
    let vx = 0;
    let vy = 0;
    if (!busy && !this.leaving) {
      const k = input.keys;
      vx = (k.has("arrowright") || k.has("d") ? 1 : 0) - (k.has("arrowleft") || k.has("a") ? 1 : 0) + input.joy.x;
      vy = (k.has("arrowdown") || k.has("s") ? 1 : 0) - (k.has("arrowup") || k.has("w") ? 1 : 0) + input.joy.y;
    }
    const manual = Math.hypot(vx, vy) > 0.2;
    let moving = false;
    const speed = 300;
    if (manual) {
      this.path = [];
      this.pending = null;
      const len = Math.max(1, Math.hypot(vx, vy));
      const nx = p.x + (vx / len) * speed * dt;
      const ny = p.y + (vy / len) * speed * 0.8 * dt;
      // axis-separated collision gives smooth sliding along furniture
      if (free(this.room, nx, p.y)) {
        moving ||= nx !== p.x;
        p.x = nx;
      }
      if (free(this.room, p.x, ny)) {
        moving ||= ny !== p.y;
        p.y = ny;
      }
      if (Math.abs(vx) > 0.2) p.flip = vx < 0;
      const exit = ROOMS[this.room].exits.find(
        (e) =>
          Math.hypot(e.x - p.x, e.y - p.y) < 46 &&
          ((e.dir === "right" && vx > 0.3) || (e.dir === "left" && vx < -0.3) || (e.dir === "down" && vy > 0.3) || (e.dir === "up" && vy < -0.3)),
      );
      if (exit) this.leave(exit);
    } else if (this.path.length && !busy) {
      const [tx, ty] = this.path[0];
      const d = Math.hypot(tx - p.x, ty - p.y);
      const st = speed * dt;
      if (Math.abs(tx - p.x) > 4) p.flip = tx < p.x;
      moving = true;
      if (d <= st) {
        p.x = tx;
        p.y = ty;
        this.path.shift();
        if (!this.path.length) this.arrive();
      } else {
        p.x += ((tx - p.x) / d) * st;
        p.y += ((ty - p.y) / d) * st;
      }
    }

    const d = get().dialogue;
    const speaking = d?.queue[0];
    p.anim = speaking?.w === "you" ? "talk" : moving ? "walk" : "idle";
    p.face = speaking?.w === "you" ? (speaking.f ?? "neutral") : "neutral";
    if (moving) {
      this.stepT -= delta;
      if (this.stepT <= 0) {
        sfx("step");
        this.stepT = 300;
      }
      this.saveT += delta;
    } else if (this.saveT > 0) {
      this.saveT = 0;
      setGame({ x: Math.round(p.x), y: Math.round(p.y) });
    }

    // NPC behaviour: gentle wandering, talking, reactions
    const n = this.npc;
    const def = ROOMS[this.room].npc;
    const npcTalking = speaking?.w === def.id;
    let npcMoving = false;
    if (d?.who === def.id) {
      this.npcGoal = null;
      n.flip = p.x < n.x;
    } else if (!busy) {
      this.wanderT -= delta;
      if (this.wanderT <= 0 && Math.abs(p.x - n.x) > 180) {
        this.wanderT = 3500 + Math.random() * 4000;
        const gx = def.x + (Math.random() - 0.5) * def.range * 2;
        const gy = def.y + (Math.random() - 0.5) * 30;
        if (free(this.room, gx, gy)) this.npcGoal = [gx, gy];
      }
      if (this.npcGoal && this.pending?.type !== "npc") {
        const [gx, gy] = this.npcGoal;
        const dist = Math.hypot(gx - n.x, gy - n.y);
        if (dist < 3) this.npcGoal = null;
        else {
          n.x += ((gx - n.x) / dist) * 60 * dt;
          n.y += ((gy - n.y) / dist) * 60 * dt;
          n.flip = gx < n.x;
          npcMoving = true;
        }
      }
    }
    n.anim = npcTalking ? "talk" : npcMoving ? "walk" : "idle";
    n.face = npcTalking
      ? (speaking.f ?? "neutral")
      : d?.who === def.id
        ? "neutral"
        : def.id === "bob" && Math.floor(time / 4000) % 2 ? "happy" : def.id === "steve" ? "nervous" : "neutral";
    p.render(time);
    n.render(time);
    this.nameTag.setPosition(n.x, n.y - 285 * n.scale);

    // markers
    const near = busy ? null : this.nearest();
    const hov = this.hoverPos && !busy ? this.pick(...this.hoverPos) : null;
    const pulse = 1 + Math.sin(time / 260) * 0.18;
    for (const m of this.markers) {
      const clue = CLUE_AT[m.spot.id];
      const done = clue ? has(clue) : false;
      const active = (hov?.type === "spot" && hov.spot === m.spot) || (near?.type === "spot" && near.spot === m.spot);
      m.ring.setDisplaySize((active ? 90 : done ? 26 : clue ? 56 : 34) * pulse, (active ? 90 : done ? 26 : clue ? 56 : 34) * pulse);
      m.dot.setText(done ? "✓" : "✦").setAlpha(active ? 1 : done ? 0.55 : 0.9).setScale(active ? 1.3 : done ? 0.7 : 1);
      // examined markers sit behind the characters so they never cover a face
      m.ring.setDepth(done && !active ? -2 : 900);
      m.dot.setDepth(done && !active ? -1 : 901);
      m.ring.setVisible(!busy);
      m.dot.setVisible(!busy);
    }
    const name = (t: Target) => (t.type === "npc" ? "Talk to " + NAMES[def.id] : t.type === "spot" ? t.spot.label : "Go to " + ROOM_NAMES[t.exit.to]);
    if (hov && this.hoverPos) {
      this.label.setText(name(hov)).setVisible(true);
      this.label.setPosition(Phaser.Math.Clamp(this.hoverPos[0], 130, 1150), Math.max(30, this.hoverPos[1] - 40));
    } else this.label.setVisible(false);
    this.game.canvas.parentElement!.style.cursor = hov ? "pointer" : "default";
    if (near) {
      this.prompt.setText("[E]  " + name(near)).setVisible(true);
      this.prompt.setPosition(Phaser.Math.Clamp(p.x, 160, 1120), Math.max(40, p.y - 300 * p.scale));
    } else this.prompt.setVisible(false);
  }
}

class MenuScene extends Phaser.Scene {
  bob!: Actor;
  dir = -1;
  pause = 0;
  constructor() {
    super("menu");
  }
  create() {
    addImages(this);
    const bg = this.add.image(640, 360, "title").setDisplaySize(1280, 720);
    this.tweens.add({ targets: bg, scaleX: bg.scaleX * 1.06, scaleY: bg.scaleY * 1.06, yoyo: true, repeat: -1, duration: 9000, ease: "Sine.inOut" });
    canvasTex(this, "slice", 100, 100, (c) => {
      const p = new Path2D("M12 20 Q50 0 88 20 L50 94 Z");
      c.fillStyle = "#ffd24d";
      c.fill(p);
      c.lineWidth = 4;
      c.strokeStyle = "#3a1d0c";
      c.stroke(p);
      c.strokeStyle = "#c9822f";
      c.lineWidth = 13;
      c.lineCap = "round";
      c.stroke(new Path2D("M14 19 Q50 1 86 19"));
      drawPizza(c, 40, 36, 10, 1);
      drawPizza(c, 60, 52, 9, 1);
    });
    for (let i = 0; i < 12; i++) {
      const x = 40 + ((i * 317) % 1200);
      const s = this.add.image(x, 800, "slice").setScale(0.3 + (i % 4) * 0.13).setAlpha(0.85).setAngle(i * 47);
      this.tweens.add({ targets: s, y: -80, angle: s.angle + (i % 2 ? 360 : -360), duration: 11000 + (i % 5) * 2600, delay: i * 800, repeat: -1 });
    }
    this.add.particles(0, 0, "dot", { x: { min: 700, max: 1200 }, y: { min: 40, max: 500 }, lifespan: 5000, speed: { min: 4, max: 18 }, scale: { min: 0.15, max: 0.45 }, alpha: { start: 0.8, end: 0 }, frequency: 160 });
    this.bob = new Actor(this, "bob", 1420, 712, 0.55);
    this.bob.pizza = true;
    this.bob.face = "smug";
    this.bob.img.setInteractive({ useHandCursor: true });
    this.dir = -1;
  }
  poke(x: number, y: number) {
    if (Math.abs(x - this.bob.x) < 60 && y > this.bob.y - 160) {
      this.pause = 1400;
      sfx("meow");
    }
  }
  update(time: number, delta: number) {
    const b = this.bob;
    if (this.pause > 0) {
      this.pause -= delta;
      b.anim = "idle";
      b.face = "surprised";
    } else {
      b.anim = "walk";
      b.face = "smug";
      b.x += this.dir * delta * 0.07;
      if (b.x < -100) this.dir = 1;
      if (b.x > 1420) this.dir = -1;
      b.flip = this.dir < 0;
    }
    b.render(time);
    b.img.setDepth(10);
    b.shadow.setDepth(9);
  }
}

let game: Phaser.Game | null = null;

export async function createGame(parent: HTMLElement) {
  await preload();
  if (game) return;
  game = new Phaser.Game({
    type: Phaser.CANVAS,
    parent,
    width: 1280,
    height: 720,
    backgroundColor: "#140d1f",
    scene: [],
    audio: { noAudio: true },
    input: { keyboard: false, mouse: false, touch: false },
    banner: false,
  });
  game.scene.add("menu", MenuScene, false);
  game.scene.add("room", RoomScene, false);
  game.events.once(Phaser.Core.Events.READY, () => showScene(get().screen));
  if (game.isBooted) showScene(get().screen);
}

let current = "";
export function showScene(screen: "menu" | "game") {
  if (!game?.isBooted) return;
  const key = screen === "menu" ? "menu" : "room";
  if (current === key && game.scene.isActive(key)) return;
  game.scene.stop(key === "menu" ? "room" : "menu");
  game.scene.start(key);
  current = key;
}

/** Restart the room, e.g. after loading a chapter while already in game. */
export function reloadRoom() {
  if (game?.scene.isActive("room")) game.scene.getScene("room").scene.restart();
}

const roomScene = () => (game?.scene.isActive("room") ? (game.scene.getScene("room") as RoomScene) : null);
export const pointerDown = (x: number, y: number) => {
  roomScene()?.click(x, y);
  if (game?.scene.isActive("menu")) (game.scene.getScene("menu") as MenuScene).poke(x, y);
};
export const pointerMove = (x: number, y: number) => roomScene()?.hover(x, y);
export const pressAction = () => roomScene()?.action();
