import { memo } from "react";

const W = 120;
const H = 150;

/** [cloth, main stripe, second stripe, accent] */
type Palette = [string, string, string, string];

const PALETTES: Record<string, Palette[]> = {
  asian: [
    ["#f7f6f1", "#c9302c", "#1f3a6e", "#e9a13b"],
    ["#24457f", "#f3f1ea", "#7fb2d9", "#e2574c"],
    ["#cfe5d8", "#16705a", "#f7f6f1", "#d2452f"],
    ["#f2b134", "#b3261e", "#fbf3dc", "#7a1f3d"],
  ],
  european: [
    ["#f7f7f4", "#2b50b8", "#8fb0e6", "#d8412f"],
    ["#dbe6f4", "#1f3f8f", "#ffffff", "#e5b53c"],
    ["#f7f7f4", "#b92d3a", "#e79aa0", "#27304a"],
    ["#3f6b4f", "#f1f0e6", "#a9cbb0", "#e9b949"],
  ],
  american: [
    ["#f9d65c", "#d1432b", "#fff6d8", "#12797b"],
    ["#1b8a8c", "#fbf4e2", "#f6c445", "#d9482f"],
    ["#f8f5ee", "#e0592b", "#f4b83f", "#176f72"],
  ],
  "middle-eastern": [
    ["#f6f4ee", "#0f7c80", "#e3a72f", "#7b2d5b"],
    ["#7b2d5b", "#f3d9e4", "#e3a72f", "#f6f4ee"],
    ["#e8b23a", "#7b2d5b", "#fdf2d2", "#0f7c80"],
  ],
  other: [
    ["#f9d9df", "#cc3d63", "#ffffff", "#3c7d5a"],
    ["#e4efd9", "#4f8a3c", "#ffffff", "#e0592b"],
    ["#f7f6f2", "#5a4fb0", "#b9b2ec", "#ee7d5b"],
  ],
};

const seededRandom = (text: string) => {
  let state = 2166136261;
  for (const ch of text) {
    state = Math.imul(state ^ ch.charCodeAt(0), 16777619);
  }
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

interface Stripe {
  at: number;
  size: number;
  colour: string;
}

const weave = (path: string) => {
  const random = seededRandom(path);
  const pick = <T,>(items: T[]) => items[Math.floor(random() * items.length)];
  const [cloth, main, second, accent] = pick(
    PALETTES[path.split("/")[0]] ?? PALETTES.other
  );

  const down: Stripe[] = [];
  const across: Stripe[] = [];
  const mirrored = (into: Stripe[], length: number, stripe: Stripe) =>
    into.push(stripe, { ...stripe, at: length - stripe.at - stripe.size });

  switch (pick(["border", "ticking", "gingham", "windowpane"])) {
    case "border": {
      const at = 9 + random() * 6;
      const size = 7 + random() * 9;
      mirrored(down, W, { at, size, colour: main });
      mirrored(down, W, { at: at + size + 3, size: 2, colour: accent });
      mirrored(across, H, { at, size, colour: main });
      mirrored(across, H, { at: at + size + 3, size: 2, colour: second });
      break;
    }
    case "ticking": {
      const gap = 11 + Math.floor(random() * 3) * 3;
      for (let at = gap / 2; at < W; at += gap) {
        down.push({ at, size: gap * 0.32, colour: main });
        down.push({ at: at + gap * 0.5, size: 1, colour: second });
      }
      across.push({ at: 116, size: 10, colour: accent });
      across.push({ at: 130, size: 3, colour: accent });
      break;
    }
    case "gingham": {
      const size = pick([10, 12, 15]);
      for (let at = 0; at < W; at += size * 2) {
        down.push({ at, size, colour: main });
      }
      for (let at = 0; at < H; at += size * 2) {
        across.push({ at, size, colour: main });
      }
      break;
    }
    default: {
      const gap = pick([24, 30]);
      for (let at = gap / 2 - 2; at < W; at += gap) {
        down.push({ at, size: 4, colour: main });
        down.push({ at: at + 7, size: 1.5, colour: accent });
      }
      for (let at = gap / 2 - 2; at < H; at += gap) {
        across.push({ at, size: 4, colour: main });
        across.push({ at: at + 7, size: 1.5, colour: second });
      }
    }
  }
  return { cloth, down, across };
};

/** A tea towel pattern unique to the recipe, coloured by its part of the world. */
export const Towel = memo(({ path }: { path: string }) => {
  const { cloth, down, across } = weave(path);
  return (
    <svg
      className="towel"
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <rect width={W} height={H} fill={cloth} />
      {down.map((s, i) => (
        <rect key={i} x={s.at} width={s.size} height={H} fill={s.colour} opacity={0.82} />
      ))}
      {across.map((s, i) => (
        <rect key={i} y={s.at} height={s.size} width={W} fill={s.colour} opacity={0.62} />
      ))}
    </svg>
  );
});
