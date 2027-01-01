import { useEffect, useRef, useState } from "react";
import { CHAPTERS, CLUE_IDS, ROOM_NAMES } from "../game/data";
import { sfx } from "../game/audio";
import { alibisBroken, bobLinks, get, isBusy, set, setMeta, useGame } from "../game/store";
import { input, pressAction } from "../phaser/engine";
import { Art, Btn, IconButton, localPoint } from "./common";

export function toggleMute() {
  const st = get().meta.settings;
  setMeta({ settings: { ...st, muted: !st.muted } });
}

function Joystick() {
  const ref = useRef<HTMLDivElement>(null);
  const [k, setK] = useState<[number, number]>([0, 0]);
  const move = (e: React.PointerEvent) => {
    const [x, y] = localPoint(e, ref.current!, 170, 170);
    let dx = (x - 85) / 60;
    let dy = (y - 85) / 60;
    const l = Math.hypot(dx, dy);
    if (l > 1) {
      dx /= l;
      dy /= l;
    }
    input.joy = { x: dx, y: dy };
    setK([dx * 50, dy * 50]);
  };
  const stop = () => {
    input.joy = { x: 0, y: 0 };
    setK([0, 0]);
  };
  useEffect(() => () => { input.joy = { x: 0, y: 0 }; }, []);
  return (
    <>
      <div
        ref={ref}
        className="pointer-events-auto absolute bottom-5 left-5 h-[170px] w-[170px] touch-none rounded-full border-4 border-amber-100/70 bg-black/35"
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); move(e); }}
        onPointerMove={(e) => e.buttons && move(e)}
        onPointerUp={stop}
        onPointerCancel={stop}
      >
        <div className="wood absolute top-[45px] left-[45px] h-20 w-20 !rounded-full" style={{ transform: `translate(${k[0]}px, ${k[1]}px)` }} />
      </div>
      <button className="wood red pointer-events-auto absolute right-7 bottom-7 h-28 w-28 !rounded-full text-3xl" onClick={pressAction}>
        ACT
      </button>
    </>
  );
}

export function Hud() {
  const s = useGame();
  const g = s.game;
  const ch = CHAPTERS[g.chapter - 1];
  const [touch, setTouch] = useState(() => window.matchMedia("(pointer: coarse)").matches);
  const [open, setOpen] = useState(true);
  useEffect(() => {
    const t = () => setTouch(true);
    window.addEventListener("touchstart", t, { once: true });
    return () => window.removeEventListener("touchstart", t);
  }, []);
  const progress =
    g.chapter === 1 ? `${["box", "crumbs", "footprints"].filter((c) => g.clues.includes(c as never)).length}/3 crime scene clues`
    : g.chapter === 2 ? `${Math.min(8, g.clues.length)}/8 clues · ${["bob", "grandma", "penguin", "steve"].filter((x) => g.flags["met_" + x]).length}/4 suspects met`
    : g.chapter === 3 ? `${alibisBroken()}/4 alibis broken`
    : g.chapter === 4 ? `Drawer ${g.clues.includes("photo") ? "✔" : "✘"} · Hideout ${g.clues.includes("hideout") ? "✔" : "✘"}`
    : `${Math.min(4, bobLinks())}/4 key connections`;

  return (
    <div className={"pointer-events-none absolute inset-0 z-10 " + (s.dialogue?.who && !s.dialogue.queue.length ? "invisible" : "")}>
      <button className="card pointer-events-auto absolute top-3 left-3 w-[390px] px-4 py-2 text-left" onClick={() => setOpen(!open)}>
        <p className="font-title text-xl text-[#c8323c]">CHAPTER {ch.n}: {ch.title.toUpperCase()}</p>
        {open && <p className="text-[17px] leading-snug">{ch.goal}</p>}
        <p className="mt-1 text-[17px] font-semibold">{progress}</p>
        <div className="mt-1 h-3 overflow-hidden rounded-full border-2 border-[#3a1d0c] bg-[#e6c98e]">
          <div className="h-full bg-[#6fb33f] transition-all duration-700" style={{ width: `${(g.clues.length / CLUE_IDS.length) * 100}%` }} />
        </div>
        <p className="text-sm">Investigation: {g.clues.length}/{CLUE_IDS.length} clues · {ROOM_NAMES[g.room]}</p>
      </button>
      <div className="pointer-events-auto absolute top-3 right-3 flex gap-3">
        <IconButton icon="notebook" label="Notebook (N)" badge={g.clues.length} onClick={() => { sfx("page"); set({ panel: "notebook" }); }} />
        <IconButton icon="bag" label="Inventory (I)" badge={g.items.length} onClick={() => set({ panel: "inventory" })} />
        <IconButton icon="map" label="Map (M)" onClick={() => set({ panel: "map" })} />
        <IconButton icon={s.meta.settings.muted ? "mute" : "sound"} label="Mute" onClick={toggleMute} />
        <IconButton icon="pause" label="Pause (Esc)" onClick={() => set({ panel: "pause" })} />
      </div>
      {g.chapter === 5 && !isBusy() && (
        <div className="pointer-events-auto absolute top-24 right-4">
          <Btn className="red anim-bobble" onClick={() => set({ panel: "notebook", tab: "accuse" })}>ACCUSE!</Btn>
        </div>
      )}
      {touch && !isBusy() && <Joystick />}
    </div>
  );
}

export function Toasts() {
  const { toasts } = useGame();
  return (
    <div className="pointer-events-none absolute top-3 left-1/2 z-[60] flex -translate-x-1/2 flex-col gap-2">
      {toasts.map((t) => (
        <div key={t.id} className="card anim-rise flex w-[440px] items-center gap-3 !bg-[#fff0bd] px-4 py-2">
          <Art id={t.art} size={48} />
          <div>
            <p className="text-lg font-semibold">{t.title}</p>
            <p className="text-base">{t.text}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

export function Banner() {
  const { banner } = useGame();
  useEffect(() => {
    if (!banner) return;
    sfx("correct");
    const id = window.setTimeout(() => set({ banner: null }), 3000);
    return () => clearTimeout(id);
  }, [banner]);
  if (!banner) return null;
  return (
    <div key={banner.id} className="pointer-events-none absolute top-[190px] right-0 left-0 z-50 border-y-8 border-[#3a1d0c] bg-[#c8323c]/95 py-4 text-center" style={{ animation: "banner 3s ease-in-out both" }}>
      <p className="title-text text-4xl text-[#ffe08a]">CHAPTER {banner.n}</p>
      <p className="title-text text-6xl text-white">{CHAPTERS[banner.n - 1].title.toUpperCase()}</p>
    </div>
  );
}

export function CloseUp() {
  const { closeup } = useGame();
  if (!closeup) return null;
  const done = () => {
    set({ closeup: null });
    closeup.then?.();
  };
  return (
    <div className="anim-fade absolute inset-0 z-40 flex items-center justify-center bg-[#160c26]/75">
      <div key={closeup.title} className="paper anim-pop flex w-[860px] items-center gap-8 p-8">
        <div className="relative flex h-[320px] w-[320px] shrink-0 items-center justify-center overflow-hidden rounded-full border-[14px] border-[#6b4422] bg-[radial-gradient(circle,#fff,#bfe6ff)] shadow-[inset_0_0_30px_rgba(0,0,0,0.35)]">
          <div className="absolute inset-0 opacity-60" style={{ background: "repeating-conic-gradient(#fff 0 10deg, transparent 10deg 24deg)", animation: "spin 30s linear infinite" }} />
          <Art id={closeup.art} size={240} className="anim-pop relative" />
        </div>
        <div className="flex-1">
          {closeup.clue && <p className="text-lg font-semibold tracking-widest text-[#c8323c]">NEW EVIDENCE</p>}
          <p className="font-title mb-3 text-4xl">{closeup.title}</p>
          <p className="mb-6 text-2xl leading-snug">{closeup.text}</p>
          <Btn className="green" onClick={done} autoFocus>{closeup.clue ? "GOT IT!" : "OK"}</Btn>
        </div>
      </div>
    </div>
  );
}
