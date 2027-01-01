import { useCallback, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { drawItem, pawPrint } from "../art/items";
import { sfx } from "../game/audio";
import { winMinigame } from "../game/logic";
import { set, useGame } from "../game/store";
import type { MinigameId } from "../game/data";
import { Art, Btn, Confetti, Modal, localPoint } from "./common";

type Result = "play" | "won" | "lost";
interface GameProps {
  onEnd: (r: "won" | "lost", why?: string) => void;
  over: boolean;
}

function useTimer(seconds: number, over: boolean, onOut: () => void) {
  const [t, setT] = useState(seconds);
  useEffect(() => {
    if (over) return;
    const id = setInterval(() => setT((v) => Math.max(0, v - 1)), 1000);
    return () => clearInterval(id);
  }, [over]);
  useEffect(() => {
    if (t === 0 && !over) onOut();
  }, [t, over, onOut]);
  return [t, setT] as const;
}

const Bar = ({ children }: { children: ReactNode }) => <div className="mb-2 flex items-center justify-between px-2 text-2xl font-semibold">{children}</div>;

/* ---------- 1. Find the hidden footprints ---------- */
const FW = 900;
const FH = 440;
function scatter(n: number, taken: [number, number][], w: number, h: number, gap: number) {
  const out: [number, number][] = [];
  let guard = 0;
  while (out.length < n && guard++ < 3000) {
    const p: [number, number] = [60 + Math.random() * (w - 120), 50 + Math.random() * (h - 100)];
    if ([...taken, ...out].every((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) > gap)) out.push(p);
  }
  return out;
}

function Footprints({ onEnd, over }: GameProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [data] = useState(() => {
    const prints = scatter(7, [], FW, FH, 100).map(([x, y]) => ({ x, y, r: Math.random() * 6 }));
    const decoys = scatter(7, prints.map((p) => [p.x, p.y]), FW, FH, 90).map(([x, y], i) => ({ x, y, k: i % 2 }));
    return { prints, decoys };
  });
  const [found, setFound] = useState<number[]>([]);
  const [lives, setLives] = useState(5);
  const light = useRef<[number, number]>([450, 220]);
  const down = useRef<[number, number] | null>(null);
  const misses = useRef<[number, number][]>([]);
  const [time] = useTimer(75, over, useCallback(() => onEnd("lost", "Your flashlight battery died."), [onEnd]));

  const draw = useCallback(() => {
    const c = ref.current?.getContext("2d");
    if (!c) return;
    for (let x = 0; x < FW; x += 90)
      for (let y = 0; y < FH; y += 88) {
        c.fillStyle = (x / 90 + y / 88) % 2 ? "#b5623f" : "#e6caa0";
        c.fillRect(x, y, 90, 88);
        c.strokeStyle = "rgba(60,30,10,0.35)";
        c.strokeRect(x, y, 90, 88);
      }
    data.decoys.forEach((d) => {
      c.fillStyle = "rgba(70,35,15,0.55)";
      c.beginPath();
      if (d.k) {
        c.ellipse(d.x, d.y, 14, 30, 0.6, 0, 7);
        c.fill();
      } else {
        for (const [dx, dy, r] of [[0, 0, 17], [20, 8, 6], [-16, -14, 5], [4, 22, 4]]) {
          c.moveTo(d.x + dx + r, d.y + dy);
          c.arc(d.x + dx, d.y + dy, r, 0, 7);
        }
        c.fill();
      }
    });
    data.prints.forEach((p, i) => pawPrint(c, p.x, p.y, 44, p.r, found.includes(i) ? "#ffe14d" : "rgba(255,250,230,0.8)"));
    const [lx, ly] = light.current;
    const g = c.createRadialGradient(lx, ly, 40, lx, ly, 150);
    g.addColorStop(0, "rgba(10,5,30,0)");
    g.addColorStop(1, "rgba(10,5,30,0.96)");
    c.fillStyle = g;
    c.fillRect(0, 0, FW, FH);
    found.forEach((i) => {
      const p = data.prints[i];
      pawPrint(c, p.x, p.y, 44, p.r, "#ffe14d");
    });
    c.strokeStyle = "#ff6a55";
    c.lineWidth = 5;
    misses.current.forEach(([x, y]) => {
      c.beginPath();
      c.moveTo(x - 10, y - 10);
      c.lineTo(x + 10, y + 10);
      c.moveTo(x + 10, y - 10);
      c.lineTo(x - 10, y + 10);
      c.stroke();
    });
  }, [data, found]);
  useEffect(draw, [draw, lives]);

  const tap = (x: number, y: number) => {
    if (over) return;
    const i = data.prints.findIndex((p) => Math.hypot(p.x - x, p.y - y) < 34);
    if (i >= 0) {
      if (found.includes(i)) return;
      sfx("squeak");
      const next = [...found, i];
      setFound(next);
      if (next.length === data.prints.length) onEnd("won");
    } else {
      sfx("wrong");
      misses.current.push([x, y]);
      setLives(lives - 1);
      if (lives <= 1) onEnd("lost", "Too many false alarms!");
    }
  };

  return (
    <>
      <Bar>
        <span>Paw prints: {found.length}/7</span>
        <span className="text-[#c8323c]">{"♥".repeat(Math.max(0, lives))}</span>
        <span>⏱ {time}s</span>
      </Bar>
      <canvas
        ref={ref}
        width={FW}
        height={FH}
        className="cursor-crosshair touch-none rounded-xl border-4 border-[#3a1d0c]"
        onPointerDown={(e) => {
          const p = localPoint(e, ref.current!, FW, FH);
          down.current = p;
          light.current = p;
          draw();
        }}
        onPointerMove={(e) => {
          light.current = localPoint(e, ref.current!, FW, FH);
          draw();
        }}
        onPointerUp={(e) => {
          const [x, y] = localPoint(e, ref.current!, FW, FH);
          if (down.current && Math.hypot(x - down.current[0], y - down.current[1]) < 20) tap(x, y);
          down.current = null;
        }}
      />
    </>
  );
}

/* ---------- 2. Reconstruct the torn note ---------- */
const PTS: [number, number][][] = [
  [[0, 0], [150, 0], [300, 0], [450, 0]],
  [[0, 160], [135, 180], [315, 140], [450, 165]],
  [[0, 320], [165, 320], [285, 320], [450, 320]],
];
const PIECES = Array.from({ length: 6 }, (_, i) => {
  const c = i % 3;
  const r = Math.floor(i / 3);
  const a = PTS[r][c], b = PTS[r][c + 1], d = PTS[r + 1][c + 1], e = PTS[r + 1][c];
  const jag = (p: [number, number], q: [number, number]) => {
    const edge = (p[0] === q[0] && (p[0] === 0 || p[0] === 450)) || (p[1] === q[1] && (p[1] === 0 || p[1] === 320));
    if (edge) return `L${q[0]} ${q[1]}`;
    const [m, n] = p[0] + p[1] < q[0] + q[1] ? [p, q] : [q, p];
    const dx = n[0] - m[0], dy = n[1] - m[1], len = Math.hypot(dx, dy);
    const pts = [1, 2, 3, 4, 5].map((k) => {
      const off = (k % 2 ? 9 : -9) / len;
      return [m[0] + (dx * k) / 6 - dy * off, m[1] + (dy * k) / 6 + dx * off];
    });
    if (m !== p) pts.reverse();
    return pts.map((v) => `L${v[0]} ${v[1]}`).join("") + `L${q[0]} ${q[1]}`;
  };
  return `M${a[0]} ${a[1]}${jag(a, b)}${jag(b, d)}${jag(d, e)}${jag(e, a)}Z`;
});
const STARTS = [[-255,10],[375,0],[-535,190],[455,-150],[-385,-40],[245,40]];
const NX = 275;
const NY = 60;

function TornNote({ onEnd, over }: GameProps) {
  const ref = useRef<SVGSVGElement>(null);
  const [off, setOff] = useState(() => STARTS.map(([x, y]) => [x, y]));
  const drag = useRef<{ i: number; x: number; y: number } | null>(null);
  const [order, setOrder] = useState([0, 1, 2, 3, 4, 5]);
  const [time] = useTimer(90, over, useCallback(() => onEnd("lost", "A draught scattered the pieces again!"), [onEnd]));
  const placed = off.filter(([x, y]) => !x && !y).length;
  const up = () => {
    const d = drag.current;
    if (!d) return;
    drag.current = null;
    const [x, y] = off[d.i];
    if (Math.hypot(x, y) < 40) {
      sfx("correct");
      const next = off.map((o, k) => (k === d.i ? [0, 0] : o));
      setOff(next);
      setOrder((o) => [d.i, ...o.filter((k) => k !== d.i)]);
      if (next.every(([a, b]) => !a && !b)) onEnd("won");
    } else sfx("paper");
  };
  return (
    <>
      <Bar>
        <span>Pieces in place: {placed}/6</span>
        <span className="text-lg">Drag each scrap onto the dashed outline.</span>
        <span>⏱ {time}s</span>
      </Bar>
      <svg
        ref={ref}
        width={1000}
        height={440}
        className="touch-none rounded-xl border-4 border-[#3a1d0c] bg-[#8a5a34]"
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d) return;
          const [x, y] = localPoint(e, ref.current!, 1000, 440);
          setOff((o) => o.map((v, k) => (k === d.i ? [x - d.x, y - d.y] : v)));
        }}
        onPointerUp={up}
        onPointerLeave={up}
      >
        <rect x={NX} y={NY} width={450} height={320} fill="rgba(0,0,0,0.2)" stroke="#fff3d6" strokeWidth="3" strokeDasharray="10 8" />
        {order.map((i) => {
          const done = !off[i][0] && !off[i][1];
          return (
            <g
              key={i}
              transform={`translate(${NX + off[i][0]} ${NY + off[i][1]})`}
              style={{ cursor: done ? "default" : "grab" }}
              onPointerDown={(e) => {
                if (done || over) return;
                const [x, y] = localPoint(e, ref.current!, 1000, 440);
                drag.current = { i, x: x - off[i][0], y: y - off[i][1] };
                sfx("paper");
                setOrder((o) => [...o.filter((k) => k !== i), i]);
              }}
            >
              <clipPath id={"piece" + i}><path d={PIECES[i]} /></clipPath>
              <g clipPath={`url(#piece${i})`} fontFamily="Fredoka, cursive" fontWeight="600" textAnchor="middle" fill="#3a1d0c">
                <rect x="-10" y="-10" width="470" height="340" fill="#fff1c9" />
                {[80, 125, 170, 215, 260].map((y) => <path key={y} d={`M10 ${y + 10}H440`} stroke="#bcd3ee" strokeWidth="2" />)}
                <text x="225" y="62" fontSize="46" fill="#a32b1f">BOB!</text>
                <text x="225" y="122" fontSize="34">No more people food.</text>
                <text x="225" y="167" fontSize="34">The vet says DIET.</text>
                <text x="225" y="212" fontSize="34">Only dry kibble for you.</text>
                <text x="290" y="280" fontSize="38" fill="#6a4088">♥ Love, Grandma</text>
              </g>
              <path d={PIECES[i]} fill="none" stroke={done ? "rgba(120,80,40,0.35)" : "#3a1d0c"} strokeWidth={done ? 1.5 : 3} />
            </g>
          );
        })}
      </svg>
    </>
  );
}

/* ---------- 3. Search the kitchen cupboards ---------- */
const TARGETS = ["tuna", "sardines", "cutter", "glasses", "mug", "whisk"];
const TNAMES: Record<string, string> = { tuna: "Tuna can", sardines: "Sardines", cutter: "Pizza cutter", glasses: "Grandma's glasses", mug: "#1 mug", whisk: "Whisk" };
const JUNK = ["spoon", "apple", "jar", "cheese", "bread", "egg", "carrot", "bottle"];

function Search({ onEnd, over }: GameProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [items] = useState(() => {
    const all = [...TARGETS, ...Array.from({ length: 34 }, (_, i) => JUNK[i % JUNK.length])].sort(() => Math.random() - 0.5);
    return all.map((id, i) => ({
      id,
      x: 55 + (i % 10) * 88 + Math.random() * 16 - 8,
      y: 62 + Math.floor(i / 10) * 108 + Math.random() * 14 - 7,
      s: 66 + Math.random() * 20,
      r: Math.random() * 0.5 - 0.25,
    }));
  });
  const [found, setFound] = useState<string[]>([]);
  const [time, setTime] = useTimer(60, over, useCallback(() => onEnd("lost", "Grandma shooed you out of the cupboards!"), [onEnd]));
  useEffect(() => {
    const c = ref.current!.getContext("2d")!;
    c.fillStyle = "#6b3f22";
    c.fillRect(0, 0, 900, 440);
    for (let r = 0; r < 4; r++) {
      c.fillStyle = "#4a2a15";
      c.fillRect(0, r * 108 + 8, 900, 96);
      c.fillStyle = "#b9793f";
      c.fillRect(0, r * 108 + 102, 900, 14);
    }
    items.forEach((it) => {
      if (found.includes(it.id)) return;
      c.save();
      c.translate(it.x, it.y);
      c.rotate(it.r);
      drawItem(c, it.id, -it.s / 2, -it.s / 2, it.s);
      c.restore();
    });
  }, [items, found]);
  return (
    <>
      <div className="mb-2 flex items-center justify-between gap-2">
        {TARGETS.map((t) => (
          <div key={t} className={"card flex w-[128px] flex-col items-center py-1 " + (found.includes(t) ? "!bg-[#c9f5a8] opacity-60" : "")}>
            <Art id={t} size={44} />
            <span className="text-[13px] font-semibold">{found.includes(t) ? "✔ " : ""}{TNAMES[t]}</span>
          </div>
        ))}
        <span className="w-20 text-right text-2xl font-semibold">⏱ {time}s</span>
      </div>
      <canvas
        ref={ref}
        width={900}
        height={440}
        className="mx-auto cursor-pointer rounded-xl border-4 border-[#3a1d0c]"
        onPointerDown={(e) => {
          if (over) return;
          const [x, y] = localPoint(e, e.currentTarget, 900, 440);
          const hit = [...items].reverse().find((it) => !found.includes(it.id) && Math.hypot(it.x - x, it.y - y) < it.s * 0.52);
          if (!hit) return;
          if (TARGETS.includes(hit.id)) {
            sfx("pickup");
            const next = [...found, hit.id];
            setFound(next);
            if (next.length === TARGETS.length) onEnd("won");
          } else {
            sfx("wrong");
            e.currentTarget.animate([{ transform: "translateX(-12px)" }, { transform: "translateX(12px)" }, { transform: "none" }], 250);
            setTime((t) => Math.max(0, t - 3));
          }
        }}
      />
      <p className="text-center text-lg">Wrong items cost 3 seconds.</p>
    </>
  );
}

/* ---------- 4. Match the paw prints ---------- */
interface Print { toes: number; pad: "round" | "tri" | "slipper" | "web"; claws?: boolean; spot?: number }
const BOB: Print = { toes: 4, pad: "round" };
const ROUNDS: { q: string; options: Print[] }[] = [
  { q: "Which reference print matches the muddy evidence?", options: [BOB, { toes: 3, pad: "web" }, { toes: 0, pad: "slipper" }, { toes: 5, pad: "round" }] },
  { q: "Look closer: count the toes and check for claws.", options: [BOB, { toes: 4, pad: "round", claws: true }, { toes: 5, pad: "round" }, { toes: 4, pad: "tri" }] },
  { q: "The evidence has a tiny scar on the pad. Find the exact paw.", options: [{ ...BOB, spot: 1 }, { ...BOB, spot: 2 }, { ...BOB, spot: 3 }, BOB] },
];

function PrintView({ p, rot, color, size }: { p: Print; rot: number; color: string; size: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!.getContext("2d")!;
    c.clearRect(0, 0, 200, 200);
    c.save();
    c.translate(100, 100);
    c.rotate(rot);
    c.fillStyle = color;
    if (p.pad === "slipper") {
      c.beginPath();
      c.ellipse(0, 0, 38, 72, 0, 0, 7);
      c.fill();
    } else if (p.pad === "web") {
      c.fill(new Path2D("M0 60 L-68 -38 Q-48 -30 -36 -44 L-18 -24 L0 -68 L18 -24 L36 -44 Q48 -30 68 -38 Z"));
    } else if (p.pad === "tri") {
      pawPrint(c, 0, 0, 130, 0, color, p.toes);
      c.globalCompositeOperation = "destination-out";
      c.fillRect(-60, -2, 120, 70);
      c.globalCompositeOperation = "source-over";
      c.fill(new Path2D("M0 0 L38 48 L-38 48 Z"));
    } else pawPrint(c, 0, 0, 130, 0, color, p.toes);
    if (p.claws)
      for (const x of [-48, -17, 17, 48]) {
        const y = Math.abs(x) > 30 ? -54 : -70;
        c.fill(new Path2D(`M${x - 5} ${y + 8} L${x} ${y - 14} L${x + 5} ${y + 8}Z`));
      }
    if (p.spot) {
      const [x, y] = [[-18, 24], [16, 22], [0, 38]][p.spot - 1];
      c.globalCompositeOperation = "destination-out";
      c.beginPath();
      c.arc(x, y, 9, 0, 7);
      c.fill();
    }
    c.restore();
  }, [p, rot, color]);
  return <canvas ref={ref} width={200} height={200} style={{ width: size, height: size }} />;
}

function PawMatch({ onEnd, over }: GameProps) {
  const [round, setRound] = useState(0);
  const [lives, setLives] = useState(2);
  const [bad, setBad] = useState<number[]>([]);
  const [shuffles] = useState(() => ROUNDS.map((r) => ({
    order: r.options.map((_, i) => i).sort(() => Math.random() - 0.5),
    rot: Math.random() * 1.6 - 0.8,
  })));
  const r = ROUNDS[round];
  const sh = shuffles[round];
  return (
    <>
      <Bar>
        <span>Round {round + 1}/3</span>
        <span className="text-xl">{r.q}</span>
        <span className="text-[#c8323c]">{"♥".repeat(Math.max(0, lives))}</span>
      </Bar>
      <div className="flex flex-col items-center">
        <div className="card flex items-center gap-4 !bg-[#a9774a] px-8">
          <span className="text-2xl font-semibold text-white">EVIDENCE</span>
          <PrintView p={r.options[0]} rot={sh.rot} color="#3f2410" size={180} />
        </div>
        <div className="mt-4 flex gap-4">
          {sh.order.map((i, k) => (
            <button
              key={`${round}-${i}`}
              className={"card anim-rise p-2 transition hover:-translate-y-2 " + (bad.includes(i) ? "anim-shake !bg-[#ffb4a4]" : "")}
              style={{ animationDelay: k * 0.08 + "s" }}
              onClick={() => {
                if (over || bad.includes(i)) return;
                if (i === 0) {
                  sfx("correct");
                  setBad([]);
                  if (round === 2) onEnd("won");
                  else setRound(round + 1);
                } else {
                  sfx("wrong");
                  setBad([...bad, i]);
                  setLives(lives - 1);
                  if (lives <= 1) onEnd("lost", "The prints all blur together...");
                }
              }}
            >
              <PrintView p={r.options[i]} rot={0} color="#6b3d1f" size={190} />
            </button>
          ))}
        </div>
      </div>
    </>
  );
}

/* ---------- 5. Unlock the secret drawer ---------- */
const CODE = [4, 0, 4, 5];
const LABELS = ["Paw toes", "Slices left", "Suspects", "Cheeses"];

function Drawer({ onEnd, over }: GameProps) {
  const [dials, setDials] = useState([1, 7, 2, 9]);
  const [tries, setTries] = useState(5);
  const [marks, setMarks] = useState<boolean[] | null>(null);
  const [opened, setOpened] = useState(false);
  const turn = (i: number, d: number) => {
    if (over || opened) return;
    sfx("click");
    setMarks(null);
    setDials(dials.map((v, k) => (k === i ? (v + d + 10) % 10 : v)));
  };
  const pull = () => {
    if (over || opened) return;
    const m = dials.map((v, i) => v === CODE[i]);
    setMarks(m);
    if (m.every(Boolean)) {
      sfx("drawer");
      setOpened(true);
      setTimeout(() => onEnd("won"), 900);
    } else {
      sfx("wrong");
      setTries(tries - 1);
      if (tries <= 1) onEnd("lost", "The lock jammed. Give it a moment and try again.");
    }
  };
  return (
    <>
      <Bar>
        <span>Attempts left: {tries}</span>
        <span className="text-lg">Sticky note: toes on a paw · slices left · suspects · cheeses on that pizza</span>
      </Bar>
      <div className={"mx-auto w-[700px] rounded-2xl border-8 border-[#3a1d0c] bg-gradient-to-b from-[#a8702f] to-[#704318] p-5 transition-transform duration-700 " + (opened ? "translate-y-6 scale-110" : "") + (marks && !opened ? " anim-shake" : "")} key={tries}>
        <div className="flex justify-center gap-5">
          {dials.map((v, i) => (
            <div key={i} className="flex flex-col items-center gap-2">
              <Btn aria-label="up" className="!w-24" onClick={() => turn(i, 1)}>▲</Btn>
              <div className="font-title flex h-28 w-24 items-center justify-center rounded-xl border-4 border-[#3a1d0c] bg-gradient-to-b from-[#8b8f99] via-white to-[#8b8f99] text-7xl">{v}</div>
              <Btn aria-label="down" className="!w-24" onClick={() => turn(i, -1)}>▼</Btn>
              <div className={"h-5 w-5 rounded-full border-2 border-black " + (marks ? (marks[i] ? "bg-green-400" : "bg-red-500") : "bg-gray-600")} />
              <span className="text-base text-amber-100">{LABELS[i]}</span>
            </div>
          ))}
        </div>
        <div className="mt-3 text-center"><Btn className="green !text-3xl" onClick={pull}>PULL DRAWER</Btn></div>
      </div>
      <p className="mt-6 text-center text-lg">Tip: check your clues — the box, the paw prints and the suspect list hold every answer.</p>
    </>
  );
}

const GAMES: Record<MinigameId, { title: string; Comp: (p: GameProps) => ReactNode }> = {
  footprints: { title: "FIND THE HIDDEN FOOTPRINTS", Comp: Footprints },
  note: { title: "RECONSTRUCT THE TORN NOTE", Comp: TornNote },
  search: { title: "KITCHEN SEARCH", Comp: Search },
  pawmatch: { title: "MATCH THE PAW PRINTS", Comp: PawMatch },
  drawer: { title: "THE SECRET DRAWER", Comp: Drawer },
};

function Shell({ id }: { id: MinigameId }) {
  const [result, setResult] = useState<Result>("play");
  const [why, setWhy] = useState("");
  const [run, setRun] = useState(0);
  const onEnd = useCallback((r: "won" | "lost", w = "") => {
    sfx(r === "won" ? "victory" : "fail");
    setResult(r);
    setWhy(w);
  }, []);
  const { title, Comp } = GAMES[id];
  return (
    <Modal title={title} w={1060} onClose={() => set({ minigame: null })}>
      <div key={run}>
        <Comp onEnd={onEnd} over={result !== "play"} />
      </div>
      {result !== "play" && (
        <div className="anim-fade absolute inset-0 z-20 flex flex-col items-center justify-center rounded-2xl bg-[#160c26]/75">
          {result === "won" && <Confetti art="" />}
          <p className={"title-text anim-pop text-7xl " + (result === "won" ? "text-[#ffe14d]" : "anim-shake text-[#ff8a75]")}>
            {result === "won" ? "SUCCESS!" : "OH NO!"}
          </p>
          <p className="mt-3 mb-6 text-2xl text-white">{result === "won" ? "Brilliant detective work." : why}</p>
          <div className="relative flex gap-6">
            {result === "won" ? (
              <Btn className="green !text-3xl" onClick={() => winMinigame(id)}>COLLECT</Btn>
            ) : (
              <>
                <Btn className="green" onClick={() => { setResult("play"); setRun(run + 1); }}>TRY AGAIN</Btn>
                <Btn className="red" onClick={() => set({ minigame: null })}>LEAVE</Btn>
              </>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}

export function Minigames() {
  const { minigame } = useGame();
  return minigame ? <Shell key={minigame} id={minigame} /> : null;
}
