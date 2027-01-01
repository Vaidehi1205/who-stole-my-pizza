import { useEffect, useRef } from "react";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { CHAR_H, CHAR_W, drawCharacter } from "../art/characters";
import type { CharId, Face } from "../art/characters";
import { itemURL } from "../art/items";
import { sfx } from "../game/audio";
import { cn } from "../utils/cn";

export function Btn({ className, onClick, children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...rest}
      className={cn("wood px-6 py-2 text-2xl", className)}
      onClick={(e) => {
        sfx("click");
        onClick?.(e);
      }}
    >
      {children}
    </button>
  );
}

/** Animated character portrait drawn with the same art as the in-world sprites. */
export function Portrait({
  id, face = "neutral", talking = false, size = 200, crop = false, className,
}: { id: CharId; face?: Face; talking?: boolean; size?: number; crop?: boolean; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!.getContext("2d")!;
    let raf = 0;
    let last = 0;
    const loop = (t: number) => {
      if (t - last > 60) {
        last = t;
        drawCharacter(c, id, { anim: talking ? "talk" : "idle", t: t / 1000, face });
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [id, face, talking]);
  const h = (size * CHAR_H) / CHAR_W;
  return (
    <div className={cn("pointer-events-none overflow-hidden", className)} style={{ width: size, height: crop ? size : h }}>
      <canvas ref={ref} width={CHAR_W} height={CHAR_H} style={{ width: size, height: h }} />
    </div>
  );
}

export function Art({ id, size = 64, className }: { id: string; size?: number; className?: string }) {
  return <img src={itemURL(id, Math.min(400, Math.ceil(size * 1.5)))} width={size} height={size} draggable={false} alt={id} className={className} />;
}

export function Modal({
  title, onClose, children, w = 760, h, className,
}: { title: string; onClose?: () => void; children: ReactNode; w?: number; h?: number; className?: string }) {
  return (
    <div className="anim-fade absolute inset-0 z-40 flex items-center justify-center bg-[#160c26]/70">
      <div className={cn("paper anim-pop relative flex flex-col p-6 pt-10", className)} style={{ width: w, height: h, maxHeight: 660 }}>
        <div className="wood absolute -top-7 left-1/2 -translate-x-1/2 px-10 py-1 text-3xl whitespace-nowrap">{title}</div>
        {onClose && (
          <Btn aria-label="Close" className="red !absolute -top-6 -right-6 z-10 !h-14 !w-14 !rounded-full !p-0" onClick={onClose}>
            ✕
          </Btn>
        )}
        {children}
      </div>
    </div>
  );
}

const ICONS: Record<string, ReactNode> = {
  notebook: (
    <>
      <rect x="8" y="4" width="28" height="36" rx="3" fill="#c8323c" />
      <rect x="15" y="11" width="15" height="10" rx="1" fill="#fff3d6" />
      <path d="M8 10H4M8 19H4M8 28H4M8 37H4" />
    </>
  ),
  bag: (
    <>
      <path d="M15 13V9a7 7 0 0 1 14 0v4" fill="none" />
      <rect x="7" y="13" width="30" height="27" rx="7" fill="#8a5a2c" />
      <rect x="12" y="25" width="20" height="11" rx="3" fill="#e9a45a" />
    </>
  ),
  map: (
    <>
      <path d="M4 10l12-5 12 5 12-5v29l-12 5-12-5-12 5z" fill="#fff3d6" />
      <path d="M16 5v29M28 10v29" />
      <circle cx="23" cy="20" r="4" fill="#e4574c" />
    </>
  ),
  pause: (
    <>
      <rect x="10" y="8" width="8" height="28" rx="2" fill="#fff3d6" />
      <rect x="26" y="8" width="8" height="28" rx="2" fill="#fff3d6" />
    </>
  ),
  sound: (
    <>
      <path d="M6 17h8l11-9v28l-11-9H6z" fill="#fff3d6" />
      <path d="M30 15q6 7 0 14M35 10q11 12 0 24" fill="none" />
    </>
  ),
  mute: (
    <>
      <path d="M6 17h8l11-9v28l-11-9H6z" fill="#fff3d6" />
      <path d="M29 17l11 11M40 17L29 28" stroke="#c8323c" strokeWidth="4" />
    </>
  ),
};

export function IconButton({ icon, label, onClick, badge }: { icon: string; label: string; onClick: () => void; badge?: number }) {
  return (
    <button
      aria-label={label}
      title={label}
      className="wood flex h-[66px] w-[66px] items-center justify-center !rounded-full"
      onClick={() => {
        sfx("click");
        onClick();
      }}
    >
      <svg width="40" height="40" viewBox="0 0 44 44" stroke="#3a1d0c" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
        {ICONS[icon]}
      </svg>
      {!!badge && (
        <span className="absolute -top-2 -right-2 flex h-7 min-w-7 items-center justify-center rounded-full border-2 border-[#3a1d0c] bg-[#e4574c] px-1 text-base">
          {badge}
        </span>
      )}
    </button>
  );
}

/** Converts a pointer event into the local (unscaled) coordinates of an element. */
export function localPoint(e: { clientX: number; clientY: number }, el: Element, w: number, h: number): [number, number] {
  const r = el.getBoundingClientRect();
  return [((e.clientX - r.left) * w) / r.width, ((e.clientY - r.top) * h) / r.height];
}

export function Confetti({ art = "pizza", count = 28 }: { art?: string; count?: number }) {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {Array.from({ length: count }, (_, i) => (
        <div
          key={i}
          className="absolute top-0"
          style={{ left: (i * 197) % 1260, animation: `fall ${2.5 + (i % 5) * 0.5}s linear ${(i % 9) * 0.3}s infinite backwards` }}
        >
          {art && i % 3 === 0 ? (
            <Art id={art} size={44} />
          ) : (
            <div className="h-4 w-3 rounded-sm" style={{ background: ["#ffd447", "#e4574c", "#6cc5ff", "#8fd15a", "#d58cff"][i % 5] }} />
          )}
        </div>
      ))}
    </div>
  );
}
