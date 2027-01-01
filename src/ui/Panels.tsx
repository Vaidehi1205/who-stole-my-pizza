import { useState } from "react";
import kitchen from "../assets/kitchen.jpg";
import living from "../assets/living.jpg";
import bedroom from "../assets/bedroom.jpg";
import backyard from "../assets/backyard.jpg";
import { ACHIEVEMENTS, CHAPTERS, ENDINGS, ITEMS, ROOM_NAMES } from "../game/data";
import type { EndingId, ItemId, RoomId } from "../game/data";
import { sfx } from "../game/audio";
import { ROOMS } from "../game/rooms";
import { presetForChapter, saveNow, set, setGame, setMeta, startGame, toMenu, toast, useGame, wipeSave } from "../game/store";
import { reloadRoom } from "../phaser/engine";
import { Art, Btn, Modal } from "./common";

const close = () => set({ panel: null });

function Pause() {
  return (
    <Modal title="PAUSED" w={440} onClose={close}>
      <div className="mt-2 flex flex-col gap-4">
        <Btn className="green" onClick={close}>RESUME</Btn>
        <Btn onClick={() => set({ panel: "notebook" })}>NOTEBOOK</Btn>
        <Btn onClick={() => set({ panel: "settings" })}>SETTINGS</Btn>
        <Btn onClick={() => set({ panel: "howto" })}>HOW TO PLAY</Btn>
        <Btn onClick={() => set({ panel: "chapters" })}>CHAPTERS</Btn>
        <Btn onClick={() => { saveNow(); toast("Game saved", "Your investigation is safe."); }}>SAVE GAME</Btn>
        <Btn className="red" onClick={() => { saveNow(); toMenu(); }}>MAIN MENU</Btn>
      </div>
    </Modal>
  );
}

function Settings() {
  const s = useGame();
  const st = s.meta.settings;
  const [confirm, setConfirm] = useState(false);
  const upd = (p: Partial<typeof st>) => setMeta({ settings: { ...st, ...p } });
  const back = () => set({ panel: s.screen === "game" ? "pause" : null });
  const full = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else if (document.documentElement.requestFullscreen) void document.documentElement.requestFullscreen().catch(() => toast("Fullscreen unavailable", "Your browser blocked it here."));
    else toast("Fullscreen unavailable", "Your browser does not support it.");
  };
  return (
    <Modal title="SETTINGS" w={640} onClose={back}>
      {(["music", "sfx", "voice"] as const).map((k) => (
        <label key={k} className="my-3 flex items-center gap-4 text-2xl">
          <span className="w-44 font-semibold">{k === "music" ? "Music" : k === "sfx" ? "Sound effects" : "Voices"}</span>
          <input type="range" min={0} max={1} step={0.05} value={st[k]} onChange={(e) => upd({ [k]: +e.target.value })} onPointerUp={() => sfx("pickup")} className="h-8 flex-1 accent-[#c8323c]" />
          <span className="w-16 text-right">{Math.round(st[k] * 100)}%</span>
        </label>
      ))}
      <div className="mt-4 flex flex-wrap justify-center gap-5">
        <Btn className={st.muted ? "red" : "green"} onClick={() => upd({ muted: !st.muted })}>{st.muted ? "SOUND: OFF" : "SOUND: ON"}</Btn>
        <Btn onClick={() => upd({ fast: !st.fast })}>TEXT: {st.fast ? "INSTANT" : "TYPED"}</Btn>
        <Btn onClick={full}>FULLSCREEN</Btn>
        <Btn className="red" onClick={() => { if (!confirm) return setConfirm(true); wipeSave(); setConfirm(false); toast("Progress erased", "All saves and achievements reset."); if (s.screen === "game") toMenu(); }}>
          {confirm ? "TAP AGAIN TO ERASE" : "RESET PROGRESS"}
        </Btn>
      </div>
    </Modal>
  );
}

function HowTo() {
  const s = useGame();
  const rows = [
    ["magnifier", "Move with WASD / arrow keys, tap the floor, or use the on-screen joystick."],
    ["footprints", "Tap glowing sparkles (or press E / Space) to investigate. Walk to yellow arrows to change rooms."],
    ["note", "N = Notebook · I = Inventory · M = Map · Esc = Pause."],
    ["videos", "Talk to suspects. PRESENT EVIDENCE that contradicts their alibi. Be kind: trust unlocks secrets!"],
    ["photo", "On the Evidence Board, drag a clue onto a suspect (or tap clue, then suspect)."],
    ["pizza", "Gather enough proof, then make your accusation. Wrong guesses are never game over."],
  ];
  return (
    <Modal title="HOW TO PLAY" w={860} onClose={() => set({ panel: s.screen === "game" ? "pause" : null })}>
      {rows.map(([a, t]) => (
        <div key={a} className="card my-1.5 flex items-center gap-4 px-4 py-2 text-xl">
          <Art id={a} size={52} />
          <span>{t}</span>
        </div>
      ))}
    </Modal>
  );
}

function Credits() {
  const s = useGame();
  return (
    <Modal title="CREDITS" w={900} h={620} onClose={close}>
      <div className="scroll flex-1 text-center text-xl">
        <p className="font-title text-3xl text-[#c8323c]">WHO STOLE MY PIZZA?!</p>
        <p>Game design, writing, character sprites, animation, UI and synthesised music & sound: made for this game.</p>
        <p>Room backgrounds and key art: original AI-generated illustrations.</p>
        <p className="mb-3">Engine: Phaser 3 · Fonts: Fredoka & Luckiest Guy (OFL). No pizzas were harmed. (One was.)</p>
        <div className="grid grid-cols-2 gap-4 text-left text-lg">
          <div>
            <p className="font-title text-2xl">Endings</p>
            {(Object.keys(ENDINGS) as EndingId[]).map((e) => (
              <p key={e}>{s.meta.endings.includes(e) ? "★ " + ENDINGS[e] : "☆ ???"}</p>
            ))}
          </div>
          <div>
            <p className="font-title text-2xl">Achievements</p>
            {Object.entries(ACHIEVEMENTS).map(([k, a]) => (
              <p key={k} className={s.meta.achievements.includes(k) ? "" : "opacity-45"} title={a.desc}>
                {s.meta.achievements.includes(k) ? "★ " : "☆ "}
                <b>{a.name}</b> <span className="text-base">{a.desc}</span>
              </p>
            ))}
          </div>
        </div>
      </div>
    </Modal>
  );
}

function Chapters() {
  const s = useGame();
  const [pick, setPick] = useState(0);
  return (
    <Modal title="CHAPTER SELECT" w={820} onClose={() => set({ panel: s.screen === "game" ? "pause" : null })}>
      {CHAPTERS.map((c) => {
        const open = c.n <= s.meta.maxChapter;
        return (
          <button
            key={c.n}
            className={"choice my-1.5 flex items-center gap-4 px-4 py-3 text-left " + (open ? "" : "opacity-55")}
            onClick={() => {
              if (!open) return toast("Chapter locked", "Reach it in your investigation to unlock it.");
              sfx("click");
              if (pick !== c.n && s.hasSave) return setPick(c.n);
              startGame(presetForChapter(c.n));
              reloadRoom();
            }}
          >
            <span className="font-title flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#c8323c] text-2xl text-white">{open ? c.n : "?"}</span>
            <span>
              <b className="text-2xl">{open ? c.title : "Locked"}</b>
              <br />
              <span className="text-lg">{pick === c.n ? "Tap again to load. This replaces your current save." : open ? c.goal : "Keep investigating!"}</span>
            </span>
          </button>
        );
      })}
    </Modal>
  );
}

function Inventory() {
  const s = useGame();
  const [sel, setSel] = useState<ItemId>(s.game.items[0]);
  return (
    <Modal title="INVENTORY" w={700} onClose={close}>
      <div className="mt-2 grid grid-cols-6 gap-3">
        {Array.from({ length: 6 }, (_, i) => {
          const it = s.game.items[i];
          return (
            <button key={i} className={"card flex h-24 items-center justify-center " + (it && it === sel ? "!bg-[#ffe08a]" : "")} onClick={() => { if (it) { sfx("pickup"); setSel(it); } }} aria-label={it ? ITEMS[it].name : "Empty slot"}>
              {it && <Art id={it} size={72} />}
            </button>
          );
        })}
      </div>
      {sel && s.game.items.includes(sel) ? (
        <div className="card anim-rise mt-5 flex items-center gap-5 p-4" key={sel}>
          <Art id={sel} size={120} />
          <div>
            <p className="font-title text-2xl">{ITEMS[sel].name}</p>
            <p className="text-xl">{ITEMS[sel].desc}</p>
          </div>
        </div>
      ) : (
        <p className="mt-5 text-center text-xl">Your pockets are empty.</p>
      )}
    </Modal>
  );
}

function MapPanel() {
  const s = useGame();
  const imgs: Record<RoomId, string> = { kitchen, living, bedroom, backyard };
  const go = (r: RoomId) => {
    if (r === s.game.room) return toast("You're already here", ROOM_NAMES[r]);
    sfx("door");
    const spawn = ROOMS[r].exits[0].spawn;
    // stand just inside the room's first doorway
    const e = ROOMS[r].exits[0];
    const back = ROOMS[e.to].exits.find((x) => x.to === r)?.spawn ?? spawn;
    setGame({ room: r, x: back[0], y: back[1] });
    close();
  };
  return (
    <Modal title="HOUSE MAP" w={800} onClose={close}>
      <div className="mt-2 grid grid-cols-2 gap-5">
        {(["bedroom", "living", "backyard", "kitchen"] as RoomId[]).map((r) => (
          <button key={r} className="choice relative overflow-hidden !p-0 hover:!translate-x-0" onClick={() => go(r)}>
            <img src={imgs[r]} alt={ROOM_NAMES[r]} className="h-44 w-full object-cover" draggable={false} />
            <span className="font-title block py-1 text-2xl">
              {ROOM_NAMES[r]} {r === s.game.room && "📍"}
            </span>
          </button>
        ))}
      </div>
    </Modal>
  );
}

export function Panels() {
  const { panel } = useGame();
  if (panel === "pause") return <Pause />;
  if (panel === "settings") return <Settings />;
  if (panel === "howto") return <HowTo />;
  if (panel === "credits") return <Credits />;
  if (panel === "chapters") return <Chapters />;
  if (panel === "inventory") return <Inventory />;
  if (panel === "map") return <MapPanel />;
  return null;
}
