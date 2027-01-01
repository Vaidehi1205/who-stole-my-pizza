import { useEffect, useRef, useState } from "react";
import { initAudio, setTrack } from "./game/audio";
import { get, isBusy, saveNow, set, useGame } from "./game/store";
import { createGame, input, pointerDown, pointerMove, pressAction, showScene } from "./phaser/engine";
import { localPoint } from "./ui/common";
import { Dialogue } from "./ui/Dialogue";
import { Ending } from "./ui/Ending";
import { Banner, CloseUp, Hud, Toasts, toggleMute } from "./ui/Hud";
import { Menu } from "./ui/Menu";
import { Minigames } from "./ui/Minigames";
import { Notebook } from "./ui/Notebook";
import { Panels } from "./ui/Panels";

const MOVE_KEYS = ["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"];

function onKeyDown(e: KeyboardEvent) {
  initAudio();
  const k = e.key.toLowerCase();
  if ((e.target as HTMLElement).tagName === "TEXTAREA") return;
  const s = get();
  if (k === "escape") {
    if (s.closeup) {
      set({ closeup: null });
      s.closeup.then?.();
    } else if (s.panel) set({ panel: null });
    else if (s.minigame) set({ minigame: null });
    else if (s.dialogue && !s.dialogue.queue.length) set({ dialogue: null });
    else if (s.screen === "game" && !s.ending && !s.dialogue) set({ panel: "pause" });
    return;
  }
  if (s.screen !== "game") return;
  if (MOVE_KEYS.includes(k)) {
    if (k.startsWith("arrow") && !isBusy()) e.preventDefault();
    input.keys.add(k);
  }
  if (e.repeat) return;
  if (s.closeup && (k === "enter" || k === " " || k === "e")) {
    e.preventDefault();
    set({ closeup: null });
    s.closeup.then?.();
    return;
  }
  const free = !s.dialogue && !s.closeup && !s.minigame && !s.ending;
  if (!free) return;
  const toggle = (p: "notebook" | "inventory" | "map") => set({ panel: s.panel === p ? null : p });
  if (k === "n") toggle("notebook");
  else if (k === "i") toggle("inventory");
  else if (k === "m") toggle("map");
  else if (k === "v") toggleMute();
  else if ((k === "e" || k === " ") && !s.panel) {
    e.preventDefault();
    pressAction();
  }
}

export default function App() {
  const s = useGame();
  const holder = useRef<HTMLDivElement>(null);
  const surface = useRef<HTMLDivElement>(null);
  const [view, setView] = useState({ w: window.innerWidth, h: window.innerHeight });
  const [ready, setReady] = useState(false);
  const [hideRotate, setHideRotate] = useState(false);

  useEffect(() => {
    void document.fonts?.load('40px "Luckiest Guy"');
    void document.fonts?.load('20px "Fredoka"');
    void createGame(holder.current!).then(() => setReady(true));
    const resize = () => setView({ w: window.innerWidth, h: window.innerHeight });
    const up = (e: KeyboardEvent) => input.keys.delete(e.key.toLowerCase());
    const blur = () => input.keys.clear();
    const hide = () => {
      if (get().screen === "game") saveNow();
    };
    window.addEventListener("resize", resize);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    window.addEventListener("pointerdown", initAudio, true);
    window.addEventListener("pagehide", hide);
    return () => {
      window.removeEventListener("resize", resize);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
      window.removeEventListener("pointerdown", initAudio, true);
      window.removeEventListener("pagehide", hide);
    };
  }, []);

  useEffect(() => {
    if (ready) showScene(s.screen);
  }, [s.screen, ready]);

  useEffect(() => {
    if (s.screen === "menu") setTrack("menu");
    else if (s.ending) setTrack(["solved", "master", "partners"].includes(s.ending) ? "victory" : "tension");
    else if (s.minigame || s.game.chapter === 5) setTrack("tension");
    else setTrack("explore");
  }, [s.screen, s.ending, s.minigame, s.game.chapter]);

  const scale = Math.min(view.w / 1280, view.h / 720);
  const portrait = view.h > view.w * 1.1;

  return (
    <div className="fixed inset-0 overflow-hidden bg-[#120b1c]">
      <div
        className="stage absolute h-[720px] w-[1280px] origin-top-left overflow-hidden"
        style={{ left: (view.w - 1280 * scale) / 2, top: (view.h - 720 * scale) / 2, transform: `scale(${scale})` }}
      >
        <div ref={holder} className="phaser-holder absolute inset-0" />
        <div
          ref={surface}
          className="absolute inset-0 touch-none"
          onPointerDown={(e) => pointerDown(...localPoint(e, surface.current!, 1280, 720))}
          onPointerMove={(e) => e.pointerType === "mouse" && pointerMove(...localPoint(e, surface.current!, 1280, 720))}
        />
        {!ready && <p className="font-title absolute inset-0 flex items-center justify-center text-5xl text-amber-200">Preheating the oven...</p>}
        {ready && (s.screen === "menu" ? <Menu /> : <Hud />)}
        <Banner />
        <Dialogue />
        <Minigames />
        <Notebook />
        <CloseUp />
        <Ending />
        <Panels />
        <Toasts />
      </div>
      {portrait && !hideRotate && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center gap-5 bg-[#160c26]/95 p-8 text-center text-amber-100">
          <svg width="96" height="96" viewBox="0 0 96 96" fill="none" stroke="#ffd447" strokeWidth="6" className="anim-bobble">
            <rect x="28" y="10" width="40" height="76" rx="8" />
            <path d="M8 40a34 34 0 0 1 14-24M22 6v12H10M88 56a34 34 0 0 1-14 24M74 90V78h12" />
          </svg>
          <p className="font-title text-3xl">Rotate your device</p>
          <p>Detectives work best in landscape.</p>
          <button className="wood px-6 py-2 text-xl" onClick={() => setHideRotate(true)}>PLAY ANYWAY</button>
        </div>
      )}
    </div>
  );
}
