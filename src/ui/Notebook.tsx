import { useRef, useState } from "react";
import { CLUES, LINKS, NAMES, PROFILES, ROOM_NAMES, SUSPECTS } from "../game/data";
import type { ClueId, EndingId, Suspect } from "../game/data";
import { sfx } from "../game/audio";
import { achieve, bobLinks, connect, has, set, setGame, useGame } from "../game/store";
import { Art, Btn, Modal, Portrait, localPoint } from "./common";

const TABS = [["suspects", "Suspects"], ["clues", "Clues"], ["notes", "Notes"], ["statements", "Statements"], ["board", "Evidence Board"], ["accuse", "Accuse!"]];

const BW = 1090;
const BH = 490;
const suspectPos = (i: number): [number, number] => [60 + i * 260, 6];
const cluePos = (i: number): [number, number] => [6 + (i % 8) * 136, 250 + Math.floor(i / 8) * 118];

function Board() {
  const s = useGame();
  const ref = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<{ clue: ClueId; x: number; y: number; moved: boolean } | null>(null);
  const [sel, setSel] = useState<ClueId | null>(null);
  const [msg, setMsg] = useState<{ text: string; kind: "new" | "no" | "dup"; id: number; who?: Suspect } | null>(null);
  const clues = s.game.clues;

  const link = (c: ClueId, who: Suspect) => {
    const r = connect(c, who);
    sfx(r === "new" ? "discover" : r === "no" ? "wrong" : "page");
    setMsg({
      kind: r, id: Date.now(), who,
      text: r === "new" ? LINKS[`${c}-${who}`] : r === "dup" ? "You already connected those." : `Hmm... "${CLUES[c].name}" doesn't point to ${NAMES[who]}.`,
    });
    setSel(null);
  };
  const suspectAt = (x: number, y: number) =>
    SUSPECTS.find((_, i) => {
      const [sx, sy] = suspectPos(i);
      return x >= sx && x <= sx + 190 && y >= sy && y <= sy + 160;
    });

  return (
    <div
      ref={ref}
      className="relative touch-none rounded-xl border-4 border-[#6b4422] bg-[#c9975c]"
      style={{ width: BW, height: BH, backgroundImage: "radial-gradient(#a9773f 1.5px, transparent 2px)", backgroundSize: "14px 14px" }}
      onPointerMove={(e) => {
        if (!drag) return;
        const [x, y] = localPoint(e, ref.current!, BW, BH);
        const [cx, cy] = cluePos(clues.indexOf(drag.clue));
        setDrag({ ...drag, x, y, moved: drag.moved || Math.hypot(x - cx - 60, y - cy - 55) > 70 });
      }}
      onPointerUp={(e) => {
        if (!drag) return;
        const [x, y] = localPoint(e, ref.current!, BW, BH);
        const who = suspectAt(x, y);
        if (who) link(drag.clue, who);
        else if (!drag.moved) {
          sfx("click");
          setSel(sel === drag.clue ? null : drag.clue);
        }
        setDrag(null);
      }}
      onPointerLeave={() => setDrag(null)}
    >
      {SUSPECTS.map((who, i) => {
        const [x, y] = suspectPos(i);
        const good = msg?.who === who && msg.kind === "new";
        const bad = msg?.who === who && msg.kind === "no";
        return (
          <button
            key={who + (bad ? msg.id : "")}
            className={"card absolute flex h-[160px] w-[190px] flex-col items-center overflow-hidden " + (bad ? "anim-shake " : "") + (good ? "!shadow-[0_0_30px_12px_#ffe14d]" : "") + (sel ? " !bg-[#fff0bd]" : "")}
            style={{ left: x, top: y }}
            onClick={() => sel && link(sel, who)}
          >
            <Portrait id={who} size={124} crop face={good ? "surprised" : "neutral"} />
            <span className="text-lg font-semibold">{NAMES[who]}</span>
          </button>
        );
      })}
      <svg className="pointer-events-none absolute inset-0 z-10" width={BW} height={BH}>
        {s.game.links.map((l) => {
          const [c, who] = l.split("-") as [ClueId, Suspect];
          const i = clues.indexOf(c);
          if (i < 0) return null;
          const [x1, y1] = cluePos(i);
          const [x2, y2] = suspectPos(SUSPECTS.indexOf(who));
          return (
            <g key={l}>
              <path d={`M${x1 + 62} ${y1 + 8} Q${(x1 + x2) / 2 + 70} ${(y1 + y2) / 2 + 100} ${x2 + 95} ${y2 + 158}`} fill="none" stroke="#c8101c" strokeWidth="4" />
              <circle cx={x2 + 95} cy={y2 + 158} r="7" fill="#c8101c" />
              <circle cx={x1 + 62} cy={y1 + 8} r="7" fill="#c8101c" />
            </g>
          );
        })}
        {drag?.moved && (() => {
          const [x, y] = cluePos(clues.indexOf(drag.clue));
          return <path d={`M${x + 62} ${y + 8} L${drag.x} ${drag.y}`} stroke="#c8101c" strokeWidth="5" strokeDasharray="10 7" />;
        })()}
      </svg>
      {clues.map((c, i) => {
        const [x, y] = cluePos(i);
        return (
          <div
            key={c}
            className={"card absolute flex h-[108px] w-[124px] cursor-grab flex-col items-center p-1 " + (sel === c || drag?.clue === c ? "!bg-[#ffe08a]" : "")}
            style={{ left: x, top: y }}
            onPointerDown={(e) => {
              const [px, py] = localPoint(e, ref.current!, BW, BH);
              (e.target as Element).releasePointerCapture?.(e.pointerId);
              setDrag({ clue: c, x: px, y: py, moved: false });
            }}
          >
            <Art id={c} size={66} />
            <span className="text-center text-[13px] leading-tight font-semibold">{CLUES[c].name}</span>
          </div>
        );
      })}
      {msg ? (
        <div key={msg.id} className={"anim-pop absolute top-[178px] left-[145px] z-20 w-[800px] rounded-xl border-3 border-[#3a1d0c] px-4 py-2 text-center text-xl font-semibold " + (msg.kind === "new" ? "bg-[#c9f5a8]" : "bg-[#ffd0c2]")}>
          {msg.kind === "new" ? "★ CONNECTION! " : ""}{msg.text}
        </div>
      ) : (
        <div className="absolute top-[184px] left-[245px] z-20 w-[600px] rounded-xl bg-[#3a1d0c]/80 px-4 py-2 text-center text-lg text-amber-100">
          {clues.length ? "Drag a clue onto a suspect (or tap clue, then suspect)." : "Find clues first, then connect them here."}
        </div>
      )}
    </div>
  );
}

function Accuse() {
  const s = useGame();
  const [target, setTarget] = useState<Suspect | null>(null);
  const ready = s.game.clues.length >= 8;
  const accuse = (who: Suspect) => {
    const proof = has("hideout") && (has("photo") || has("pawmatch")) && bobLinks() >= 4;
    let ending: EndingId = who === "bob" ? (proof ? "solved" : "noproof") : who;
    if (ending === "solved" && s.game.clues.length >= 16 && bobLinks() >= 6) ending = "master";
    if (who !== "bob") achieve("oops");
    sfx("drawer");
    set({ panel: null, ending });
  };
  const checks: [string, boolean][] = [
    ["At least 8 clues (required to accuse)", ready],
    ["Found the secret hideout", has("hideout")],
    ["Photo or paw-print match", has("photo") || has("pawmatch")],
    ["4+ evidence connections to your suspect", bobLinks() >= 4],
  ];
  return (
    <div className="flex flex-col items-center">
      <p className="font-title text-3xl">WHO STOLE THE PIZZA?</p>
      <div className="my-2 grid grid-cols-2 gap-x-8 text-lg">
        {checks.map(([t, ok]) => (
          <p key={t} className={ok ? "text-[#2f7a1c]" : "opacity-60"}>{ok ? "✔" : "○"} {t}</p>
        ))}
      </div>
      <div className="flex gap-5">
        {SUSPECTS.map((who) => (
          <button key={who} className={"card flex w-[220px] flex-col items-center p-2 transition hover:-translate-y-2 " + (target === who ? "!bg-[#ffd0c2]" : "")} onClick={() => { sfx("click"); setTarget(who); }}>
            <Portrait id={who} size={170} face={target === who ? "surprised" : "neutral"} />
            <span className="text-xl font-semibold">{NAMES[who]}</span>
            <span className="text-base">{s.game.links.filter((l) => l.endsWith("-" + who)).length} connections</span>
          </button>
        ))}
      </div>
      <div className="mt-4 h-16">
        {target && ready && <Btn className="red anim-pop !text-3xl" onClick={() => accuse(target)}>ACCUSE {NAMES[target].toUpperCase()}!</Btn>}
        {!ready && <p className="text-xl font-semibold text-[#c8323c]">You need more evidence: {s.game.clues.length}/8 clues.</p>}
        {ready && !target && <p className="text-xl">Choose your culprit.</p>}
      </div>
    </div>
  );
}

export function Notebook() {
  const s = useGame();
  const g = s.game;
  const [clue, setClue] = useState<ClueId | null>(g.clues[0] ?? null);
  if (s.panel !== "notebook") return null;
  const tab = s.tab;
  const cur = clue && g.clues.includes(clue) ? clue : g.clues[0];
  return (
    <Modal title="DETECTIVE NOTEBOOK" w={1150} h={650} onClose={() => set({ panel: null })}>
      <div className="mb-3 flex justify-center gap-2">
        {TABS.map(([id, label]) => (
          <button
            key={id}
            className={"rounded-t-xl border-3 border-[#3a1d0c] px-5 py-1 text-xl font-semibold " + (tab === id ? "bg-[#c8323c] text-white" : "bg-[#fff3d6]")}
            onClick={() => { sfx("page"); set({ tab: id }); }}
          >
            {label}
          </button>
        ))}
      </div>
      <div key={tab} className="anim-fade min-h-0 flex-1">
        {tab === "suspects" && (
          <div className="grid h-full grid-cols-2 gap-4">
            {SUSPECTS.map((who) => {
              const p = PROFILES[who];
              const met = g.flags["met_" + who];
              return (
                <div key={who} className="card flex gap-3 p-3">
                  <Portrait id={who} size={150} face={g.flags["broke_" + who] ? "nervous" : "neutral"} className="shrink-0 self-center" />
                  <div className="text-[17px] leading-snug">
                    <p className="font-title text-2xl">{NAMES[who]}</p>
                    <p className="font-semibold text-[#c8323c]">{p.title}</p>
                    <p>{p.bio}</p>
                    <p className="mt-1"><b>Alibi:</b> {met ? p.alibi : "Not yet questioned."} {g.flags["broke_" + who] && <span className="ml-1 rounded bg-[#c8323c] px-2 text-white">BUSTED</span>}</p>
                    <p><b>Likes:</b> {p.likes}</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
        {tab === "clues" && (
          <div className="flex h-full gap-4">
            <div className="scroll grid w-[700px] grid-cols-4 content-start gap-3 p-1">
              {g.clues.map((c) => (
                <button key={c} className={"card flex flex-col items-center p-1 " + (c === cur ? "!bg-[#ffe08a]" : "")} onClick={() => { sfx("pickup"); setClue(c); }}>
                  <Art id={c} size={74} />
                  <span className="text-base leading-tight font-semibold">{CLUES[c].name}</span>
                </button>
              ))}
              {Array.from({ length: 16 - g.clues.length }, (_, i) => (
                <div key={i} className="flex h-[104px] items-center justify-center rounded-2xl border-3 border-dashed border-[#9a5a26]/50 text-3xl text-[#9a5a26]/60">?</div>
              ))}
            </div>
            <div className="card flex flex-1 flex-col items-center p-4 text-center">
              {cur ? (
                <>
                  <Art id={cur} size={200} />
                  <p className="font-title mt-2 text-3xl">{CLUES[cur].name}</p>
                  <p className="text-base text-[#c8323c]">Found in: {ROOM_NAMES[CLUES[cur].room]}</p>
                  <p className="mt-2 text-xl">{CLUES[cur].desc}</p>
                </>
              ) : (
                <p className="mt-20 text-2xl">No clues yet. Start with the pizza box!</p>
              )}
            </div>
          </div>
        )}
        {tab === "notes" && (
          <div className="flex h-full gap-4">
            <div className="scroll card flex-1 p-4 text-xl">
              {g.notes.length ? [...g.notes].reverse().map((n) => <p key={n} className="border-b-2 border-dashed border-[#c9a96a] py-2">✎ {n}</p>) : <p>Nothing noted yet.</p>}
            </div>
            <div className="card flex w-[360px] flex-col p-3">
              <p className="font-title text-2xl">My Theories</p>
              <textarea
                className="mt-1 flex-1 resize-none rounded-lg bg-[#fff6d8] p-3 text-xl outline-none"
                placeholder="Type your own detective thoughts here..."
                value={g.memo}
                onChange={(e) => setGame({ memo: e.target.value })}
              />
            </div>
          </div>
        )}
        {tab === "statements" && (
          <div className="scroll grid h-full grid-cols-2 gap-4 p-1">
            {SUSPECTS.map((who) => (
              <div key={who} className="card p-3">
                <p className="font-title text-2xl">{NAMES[who]}</p>
                {g.statements.filter((x) => x.who === who).map((x) => (
                  <p key={x.text} className={"mt-1 text-lg " + (x.text.startsWith("CONTRADICTION") ? "font-semibold text-[#c8323c]" : "")}>• {x.text}</p>
                ))}
                {!g.statements.some((x) => x.who === who) && <p className="text-lg opacity-60">No statements recorded.</p>}
              </div>
            ))}
          </div>
        )}
        {tab === "board" && <div className="flex justify-center"><Board /></div>}
        {tab === "accuse" && <Accuse />}
      </div>
    </Modal>
  );
}
