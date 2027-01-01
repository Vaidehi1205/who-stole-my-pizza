import { useEffect, useState } from "react";
import caught from "../assets/caught.jpg";
import { CLUE_IDS, ENDINGS, NAMES } from "../game/data";
import type { EndingId, Suspect } from "../game/data";
import { blip, sfx } from "../game/audio";
import { achieve, bobLinks, flag, get, has, set, setMeta, startGame, freshProgress, toMenu, useGame } from "../game/store";
import type { Line } from "../game/store";
import { reloadRoom } from "../phaser/engine";
import { Art, Btn, Confetti, Portrait } from "./common";

const y = (t: string, f?: Line["f"]): Line => ({ w: "you", t, f });
const n = (t: string): Line => ({ w: "narrator", t });

function script(e: EndingId): Line[] {
  const intro = n("You gather everyone in the living room. The lights dim. Someone (Steve) provides a drum roll.");
  const bob = (t: string, f?: Line["f"]): Line => ({ w: "bob", t, f });
  if (e === "solved" || e === "master")
    return [
      intro,
      y("Somebody in this house ate my 5-CHEESE SUPREME. And that somebody left evidence.", "angry"),
      y("A diet note. A motive. Four-toed prints from the table to the garden."),
      y(has("photo") ? "And a timelapse photo at 6:15 PM of an orange blur with a pizza." : "And a paw print that matches perfectly."),
      y("The thief is... BOB THE CAT!", "angry"),
      bob("MRRRROW?! Me? A humble, sleeping, innocent loaf?!", "surprised"),
      y("Then you won't mind if I look UNDER. THE. SOFA.", "smug"),
      bob("...Please don't look under the sofa.", "nervous"),
    ];
  if (e === "noproof")
    return [
      intro,
      y("The thief is... BOB THE CAT!", "angry"),
      bob("Proof? Do you have proof? Real, solid, gooey proof?", "smug"),
      y("Well... you have a very suspicious face.", "nervous"),
      bob("My lawyer is a goldfish. He says you have nothing. *yawns enormously*", "happy"),
      n("You were right about the suspect, but the case is too weak. Find the hideout, a paw match or photo, and connect 4+ clues to Bob."),
    ];
  const w = e as Suspect;
  const lines: Record<string, Line[]> = {
    grandma: [
      { w: "grandma", t: "ME?! I changed your diapers! I knitted you a sweater with a pizza on it!", f: "surprised" },
      { w: "grandma", t: "No cookies for you until you're forty. Store-bought or otherwise.", f: "angry" },
      n("Grandma chases you around the house with a wooden spoon. Bob watches, licking his paws."),
    ],
    penguin: [
      { w: "penguin", t: "I have never been so insulted! It had NO ANCHOVIES!", f: "angry" },
      { w: "penguin", t: "I would not steal an anchovy-less pizza if it was the last food on the iceberg.", f: "sad" },
      n("Mr. Penguin slaps you gently with a flipper. It smells of sardine. Bob is purring suspiciously."),
    ],
    steve: [
      { w: "steve", t: "Dude... I can't even steal time to study. How would I steal a pizza?", f: "sad" },
      { w: "steve", t: "*sobs into shrink-wrapped textbook*", f: "sad" },
      n("You spend the next hour comforting Steve. Somewhere, a cat burps."),
    ],
  };
  return [intro, y(`The thief is... ${NAMES[w].toUpperCase()}!`, "angry"), ...lines[w]];
}

export function Ending() {
  const { ending } = useGame();
  return ending ? <Scene key={ending} id={ending} /> : null;
}

function Scene({ id }: { id: EndingId }) {
  const s = useGame();
  const win = id === "solved" || id === "master" || id === "partners";
  const [lines] = useState(() => (id === "partners" ? [] : script(id)));
  const [i, setI] = useState(0);
  const [phase, setPhase] = useState<"talk" | "reveal" | "result">(id === "partners" ? "result" : "talk");
  const line = lines[i];

  useEffect(() => {
    if (phase !== "talk" || !line || line.w === "narrator") return;
    let k = 0;
    const t = setInterval(() => {
      blip(line.w);
      if (++k > 9) clearInterval(t);
    }, 75);
    return () => clearInterval(t);
  }, [line, phase]);

  useEffect(() => {
    if (phase === "reveal") sfx("meow");
    if (phase !== "result") return;
    if (win) sfx("victory");
    else sfx("fail");
    if (!get().meta.endings.includes(id)) setMeta({ endings: [...get().meta.endings, id] });
    if (win) achieve("detective");
    if (id === "master" || (win && get().game.clues.length === CLUE_IDS.length)) achieve("master");
  }, [phase, id, win]);

  const next = () => {
    sfx("click");
    if (i + 1 < lines.length) {
      setI(i + 1);
      if (lines[i + 1].t.includes("BOB THE CAT") || lines[i + 1].t.startsWith("The thief is")) sfx("drawer");
    } else setPhase(win ? "reveal" : "result");
  };

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.key === " " || e.key === "Enter") && !e.repeat && phase === "talk") {
        e.preventDefault();
        next();
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });

  const accused: Suspect = id === "grandma" || id === "penguin" || id === "steve" ? id : "bob";

  return (
    <div className="anim-fade absolute inset-0 z-40 overflow-hidden bg-[#0d0717]">
      {phase === "talk" && line && (
        <div className="absolute inset-0 cursor-pointer" onClick={next}>
          <div className="absolute inset-0" style={{ background: "radial-gradient(ellipse 380px 520px at 70% 45%, rgba(255,240,180,0.38), transparent 70%)" }} />
          <div className="anim-pop absolute top-[95px] right-[190px]" key={accused + String(line.w === accused)}>
            <Portrait id={accused} size={330} talking={line.w === accused} face={line.w === accused ? (line.f ?? "neutral") : "nervous"} />
          </div>
          <div className="absolute top-[150px] left-[160px]">
            <Portrait id="detective" size={280} talking={line.w === "you"} face={line.w === "you" ? (line.f ?? "neutral") : "smug"} />
          </div>
          <div key={i} className="paper anim-rise absolute right-20 bottom-20 left-20 px-10 py-6">
            {line.w !== "narrator" && <p className="font-title text-2xl text-[#c8323c]">{NAMES[line.w]}</p>}
            <p className={"text-3xl font-semibold " + (line.w === "narrator" ? "text-center italic" : "")}>{line.t}</p>
            <span className="absolute right-6 bottom-2 animate-bounce text-2xl">▼</span>
          </div>
          <div className="absolute top-0 right-0 left-0 h-14 bg-black" />
          <div className="absolute right-0 bottom-0 left-0 h-14 bg-black" />
        </div>
      )}

      {phase === "reveal" && (
        <div className="absolute inset-0">
          <img src={caught} alt="Bob caught with the pizza" className="h-full w-full object-cover" style={{ animation: "zoomslow 3s ease-out both" }} />
          <p className="title-text absolute top-6 left-10 text-8xl text-[#ff5a45]" style={{ animation: "stamp 0.5s 0.9s both" }}>CAUGHT!</p>
          <div className="paper anim-rise absolute bottom-6 left-10 flex w-[760px] items-center gap-4 px-6 py-3" style={{ animationDelay: "1.6s" }}>
            <p className="flex-1 text-2xl font-semibold">Bob: “In my defence... it was extra cheesy. Meow.” <span className="block text-lg">The last three slices of your pizza are saved!</span></p>
          </div>
          <div className="anim-pop absolute right-8 bottom-8 flex flex-col gap-4" style={{ animationDelay: "2s" }}>
            <Btn className="green !text-3xl" onClick={() => setPhase("result")}>CASE CLOSED ▶</Btn>
            {flag("bob_friend") && (
              <Btn onClick={() => set({ ending: "partners" })}>
                <span className="flex items-center gap-2"><Art id="pizza" size={34} /> SHARE A SLICE</span>
              </Btn>
            )}
          </div>
        </div>
      )}

      {phase === "result" && (
        <div className="absolute inset-0 flex items-center justify-center" style={{ background: win ? "radial-gradient(circle, #6a3d8f, #160c26)" : "radial-gradient(circle, #5a2a2a, #160c26)" }}>
          <Confetti art={win ? "pizza" : "apple"} count={win ? 40 : 18} />
          <div className="paper anim-pop relative w-[820px] p-8 text-center">
            <p className={"title-text text-6xl " + (win ? "text-[#ffd447]" : "text-[#ff6a55]")}>{win ? "VICTORY!" : "OOPS!"}</p>
            <p className="font-title mt-1 text-3xl">Ending: {ENDINGS[id]}</p>
            <div className="my-3 flex items-end justify-center gap-4">
              {win ? (
                <>
                  <div className="anim-bobble"><Portrait id="detective" size={170} face="happy" /></div>
                  <Art id="pizza" size={150} className="anim-bobble" />
                  <div className="anim-bobble"><Portrait id="bob" size={170} face={id === "partners" ? "happy" : "sad"} /></div>
                </>
              ) : (
                <>
                  <div className="anim-shake"><Portrait id="detective" size={170} face="nervous" /></div>
                  <div className="anim-bobble"><Portrait id={accused} size={170} face={accused === "bob" ? "smug" : "angry"} /></div>
                </>
              )}
            </div>
            <p className="text-xl">
              {id === "partners" ? "You and Bob split the last slices on the sofa. Diet starts tomorrow. Crime does pay — in cheese."
                : id === "master" ? "Flawless. Every crumb accounted for. The police pigeon wants your autograph."
                : id === "solved" ? "Bob is sentenced to one week of dry kibble. Your remaining slices are safe."
                : "No harm done — the investigation continues. Review your evidence and try again."}
            </p>
            {win && <p className="mt-1 text-xl font-semibold text-[#c8323c]">★ Achievement unlocked: Pizza Detective ★</p>}
            <p className="text-lg">Clues {s.game.clues.length}/{CLUE_IDS.length} · Bob connections {bobLinks()} · Endings found {s.meta.endings.length}/7</p>
            <div className="mt-4 flex justify-center gap-5">
              <Btn className="green" onClick={() => set({ ending: null })}>{win ? "KEEP EXPLORING" : "BACK TO INVESTIGATION"}</Btn>
              {win && <Btn onClick={() => { startGame(freshProgress()); reloadRoom(); }}>PLAY AGAIN</Btn>}
              <Btn className="red" onClick={toMenu}>MAIN MENU</Btn>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
