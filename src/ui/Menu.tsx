import { useState } from "react";
import { continueGame, freshProgress, set, startGame, toast, useGame } from "../game/store";
import { Art, Btn, Modal } from "./common";

export function Logo() {
  return (
    <div className="anim-bobble pointer-events-none relative w-[620px] text-center leading-none">
      <svg viewBox="0 0 620 250" width="620" height="250">
        <defs>
          <linearGradient id="cheese" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff49a" />
            <stop offset="0.55" stopColor="#ffc629" />
            <stop offset="1" stopColor="#f08a1c" />
          </linearGradient>
          <path id="arc" d="M30 110 Q310 30 590 110" />
        </defs>
        <g fontFamily="Luckiest Guy, Fredoka, cursive" textAnchor="middle" stroke="#3a1d0c" paintOrder="stroke" strokeLinejoin="round">
          <text fontSize="74" fill="#fff8e6" strokeWidth="14">
            <textPath href="#arc" startOffset="50%">WHO STOLE MY</textPath>
          </text>
          <text x="310" y="215" fontSize="138" fill="url(#cheese)" strokeWidth="20">PIZZA?!</text>
          <path d="M160 214q4 34 12 10t10-6M352 214q6 44 16 14t10-8M455 214q3 24 10 6" fill="#f7a21f" strokeWidth="5" />
        </g>
      </svg>
      <div className="absolute -top-2 -right-1">
        <Art id="magnifier" size={84} />
      </div>
    </div>
  );
}

export function Menu() {
  const s = useGame();
  const [confirm, setConfirm] = useState(false);
  const newGame = () => startGame(freshProgress());
  const items: [string, () => void, string][] = [
    ["PLAY GAME", () => (s.hasSave ? setConfirm(true) : newGame()), "red"],
    ["CONTINUE", () => (s.hasSave ? continueGame() : toast("No saved case yet", "Press PLAY GAME to open your first case.")), s.hasSave ? "green" : "dim"],
    ["CHAPTERS", () => set({ panel: "chapters" }), ""],
    ["HOW TO PLAY", () => set({ panel: "howto" }), ""],
    ["SETTINGS", () => set({ panel: "settings" }), ""],
    ["CREDITS", () => set({ panel: "credits" }), ""],
  ];
  return (
    <div className="pointer-events-none absolute inset-0">
      <div className="anim-pop absolute top-3 left-6">
        <Logo />
      </div>
      <div className="pointer-events-auto absolute top-[268px] left-[90px] grid w-[500px] grid-cols-2 gap-x-6 gap-y-5">
        {items.map(([label, fn, cls], i) => (
          <div key={label} className={"anim-slide " + (i < 2 ? "col-span-2" : "")} style={{ animationDelay: `${0.15 + i * 0.09}s` }}>
            <Btn className={`${cls} w-full ${i < 2 ? "!py-3 !text-4xl" : "!py-2 !text-2xl"}`} onClick={fn}>
              {label}
            </Btn>
          </div>
        ))}
      </div>
      <div className="absolute right-5 bottom-3 rounded-full bg-black/50 px-4 py-1 text-base text-amber-100">
        A cartoon detective adventure · {s.meta.endings.length}/7 endings · {s.meta.achievements.length}/10 achievements
      </div>
      {confirm && (
        <div className="pointer-events-auto">
          <Modal title="NEW CASE?" w={560} onClose={() => setConfirm(false)}>
            <p className="my-4 text-center text-2xl">Starting a new game replaces your saved investigation.</p>
            <div className="flex justify-center gap-6">
              <Btn className="red" onClick={newGame}>START OVER</Btn>
              <Btn className="green" onClick={continueGame}>CONTINUE</Btn>
            </div>
          </Modal>
        </div>
      )}
    </div>
  );
}
