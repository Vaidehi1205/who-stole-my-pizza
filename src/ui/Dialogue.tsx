import { useCallback, useEffect, useState } from "react";
import { CLUES, ITEMS, NAMES } from "../game/data";
import type { Suspect } from "../game/data";
import { APOLOGY, CONTRADICTION, GIFTS, TOPICS, askTopic, gift, present } from "../game/dialogue";
import type { Topic } from "../game/dialogue";
import { blip, sfx } from "../game/audio";
import { get, set, useGame } from "../game/store";
import type { Line } from "../game/store";
import { Art, Btn, Portrait } from "./common";

function advance() {
  const d = get().dialogue;
  if (!d || !d.queue.length) return;
  const rest = d.queue.slice(1);
  if (rest.length) return set({ dialogue: { ...d, queue: rest } });
  set({ dialogue: d.who ? { who: d.who, queue: [] } : null });
  d.then?.();
}

function Speech({ line, fast }: { line: Line; fast: boolean }) {
  const [n, setN] = useState(fast ? line.t.length : 0);
  const done = n >= line.t.length;
  useEffect(() => {
    if (done) return;
    const id = window.setTimeout(() => {
      setN(n + 1);
      if (n % 3 === 0 && line.w !== "narrator") blip(line.w);
    }, 24);
    return () => clearTimeout(id);
  }, [n, done, line]);

  const next = useCallback(() => {
    if (!done) setN(line.t.length);
    else {
      sfx("click");
      advance();
    }
  }, [done, line]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ([" ", "Enter", "e", "E"].includes(e.key) && !e.repeat && !get().panel) {
        e.preventDefault();
        e.stopImmediatePropagation();
        next();
      }
    };
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  }, [next]);

  const left = line.w === "you";
  const speaker = line.w === "you" ? "detective" : line.w === "narrator" ? null : line.w;
  return (
    <div className="absolute inset-0 z-30 cursor-pointer" onClick={next}>
      <div className="anim-rise absolute right-10 bottom-6 left-10">
        {speaker && (
          <div key={speaker} className={"anim-pop absolute bottom-[150px] " + (left ? "left-6" : "right-6")}>
            <Portrait id={speaker} face={line.f ?? "neutral"} talking={!done} size={250} />
          </div>
        )}
        <div className="paper relative min-h-[158px] px-10 py-7">
          {speaker && <div className={"wood absolute -top-7 px-7 py-1 text-2xl hover:!transform-none " + (left ? "left-8" : "right-8")}>{NAMES[line.w as "you"]}</div>}
          <p className={"text-[27px] leading-snug " + (line.w === "narrator" ? "text-center italic" : "font-semibold")}>
            {line.t.slice(0, n)}
            <span className="opacity-0">{line.t.slice(n)}</span>
          </p>
          {done && <span className="absolute right-6 bottom-3 animate-bounce text-3xl text-[#c8323c]">▼</span>}
        </div>
      </div>
    </div>
  );
}

function Conversation({ who }: { who: Suspect }) {
  const s = useGame();
  const [mode, setMode] = useState<"topics" | "evidence" | "choices">("topics");
  const [topic, setTopic] = useState<Topic | null>(null);
  const g = s.game;
  const trust = g.trust[who];
  const grumpy = trust < 2;
  const broken = !!g.flags["broke_" + who];
  const topics = TOPICS[who].filter((t) => (t.show ? t.show() : true) && !(t.kind === "alibi" && broken) && !(grumpy && t.kind !== "alibi"));
  const item = GIFTS[who];
  const leave = () => set({ dialogue: null });

  return (
    <div className="anim-fade absolute inset-0 z-30 bg-gradient-to-t from-[#160c26]/85 to-[#160c26]/20">
      <div className="anim-rise absolute bottom-0 left-8 flex flex-col items-center">
        <Portrait id={who} size={330} face={broken ? "nervous" : grumpy ? "angry" : who === "bob" ? "smug" : who === "grandma" ? "happy" : "nervous"} />
      </div>
      <div className="card absolute top-6 left-8 w-[330px] px-4 py-2">
        <p className="font-title text-3xl">{NAMES[who]}</p>
        <p className="text-xl" aria-label={`Trust ${trust} of 5`}>
          Trust <span className="text-2xl text-[#d6334a]">{"♥".repeat(trust)}<span className="opacity-25">{"♥".repeat(5 - trust)}</span></span>
        </p>
        <p className="text-lg">{broken ? "✔ Alibi broken!" : "Alibi: unchallenged"}</p>
      </div>

      <div className="paper anim-rise absolute top-8 right-10 bottom-8 flex w-[760px] flex-col p-6">
        {mode === "topics" && (
          <>
            <p className="font-title mb-3 text-3xl">What do you say?</p>
            <div className="scroll flex flex-1 flex-col gap-3 px-2 pb-2">
              {topics.map((t) => (
                <button
                  key={t.id}
                  className={"choice px-5 py-2.5 text-left text-[22px] font-semibold " + (t.kind === "secret" ? "!bg-[#ecd6ff]" : t.kind === "alibi" ? "!bg-[#ffd0c2]" : "")}
                  onClick={() => {
                    sfx("click");
                    if (t.choices) {
                      setTopic(t);
                      setMode("choices");
                    } else askTopic(who, t);
                  }}
                >
                  {t.kind === "secret" && "★ "}
                  {t.label}
                  {g.asked.includes(`${who}:${t.id}`) && <span className="float-right text-base opacity-60">✓ asked</span>}
                </button>
              ))}
              {trust < 3 && (
                <button className="choice !bg-[#d5f0c4] px-5 py-2.5 text-left text-[22px] font-semibold" onClick={() => askTopic(who, APOLOGY)}>
                  {APOLOGY.label}
                </button>
              )}
            </div>
            <div className="mt-3 flex flex-wrap justify-end gap-4">
              {g.items.includes(item) && (
                <Btn className="green !text-xl" onClick={() => gift(who)}>
                  <span className="flex items-center gap-2"><Art id={item} size={30} /> GIVE {ITEMS[item].name.toUpperCase()}</span>
                </Btn>
              )}
              <Btn className="!text-xl" onClick={() => setMode("evidence")}>PRESENT EVIDENCE</Btn>
              <Btn className="red !text-xl" onClick={leave}>GOODBYE</Btn>
            </div>
          </>
        )}
        {mode === "choices" && topic && (
          <>
            <p className="font-title mb-2 text-3xl">How do you challenge them?</p>
            <p className="mb-5 text-xl">Your tone affects their trust. Real proof works best — use PRESENT EVIDENCE.</p>
            <div className="flex flex-col gap-4">
              {topic.choices!.map((c) => (
                <button key={c.label} className="choice px-5 py-4 text-left text-2xl font-semibold" onClick={() => { sfx("click"); askTopic(who, topic, c); }}>
                  {c.label}
                </button>
              ))}
            </div>
            <div className="mt-auto flex justify-end">
              <Btn onClick={() => setMode("topics")}>BACK</Btn>
            </div>
          </>
        )}
        {mode === "evidence" && (
          <>
            <p className="font-title mb-2 text-3xl">Present which evidence?</p>
            {!broken && <p className="mb-2 text-lg">Hint: find something that contradicts “{who === "bob" ? "I never left the sofa" : who === "grandma" ? "I was baking all evening" : who === "penguin" ? "I was never in your garden" : "I was studying the whole time"}”.</p>}
            <div className="scroll grid flex-1 grid-cols-4 content-start gap-3 p-1">
              {g.clues.map((c) => (
                <button key={c} className="choice flex flex-col items-center p-2 hover:!translate-x-0" onClick={() => present(who, c)}>
                  <Art id={c} size={72} />
                  <span className="text-base leading-tight font-semibold">{CLUES[c].name}</span>
                </button>
              ))}
              {!g.clues.length && <p className="col-span-4 text-xl">You have no evidence yet. Search the house!</p>}
            </div>
            <div className="mt-3 flex items-center justify-between">
              <span className="text-lg opacity-70">{!broken && g.clues.includes(CONTRADICTION[who].clue) ? "Something here feels promising..." : ""}</span>
              <Btn onClick={() => setMode("topics")}>BACK</Btn>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export function Dialogue() {
  const { dialogue, meta } = useGame();
  if (!dialogue) return null;
  const line = dialogue.queue[0];
  if (line) return <Speech key={line.w + line.t} line={line} fast={meta.settings.fast} />;
  return dialogue.who ? <Conversation key={dialogue.who} who={dialogue.who} /> : null;
}
