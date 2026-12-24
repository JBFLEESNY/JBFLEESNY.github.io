// Christmas Mode: a nostalgic, snowed-in theme with an Islanders tree.
// Loaded by holidays.js when Christmas is shown in holidays.config.js.

const root = document.documentElement;
const LIGHTS_KEY = "christmasLights";
const LIGHT_MODES = [
  { id: "classic", name: "Classic" },
  { id: "warm", name: "Warm White" },
  { id: "isles", name: "Islanders" },
  { id: "candy", name: "Candy Cane" },
  { id: "pastel", name: "Retro Pastel" },
];
const ISLES_BLUE = "#00539b";
const ISLES_ORANGE = "#f47d30";

let stopSnow = null;

function decor(tag, className, html = "", { hidden = true } = {}) {
  const el = document.createElement(tag);
  el.className = className;
  el.dataset.xmDecor = "";
  if (hidden) el.setAttribute("aria-hidden", "true");
  el.innerHTML = html;
  return el;
}

function seededRandom(seed) {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return (state - 1) / 2147483646;
  };
}

const fmt = (points) => points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L");

// ---------- Lights ----------

const BULB = `
  <span class="xm-bulb">
    <span class="xm-bulb__glow"></span>
    <svg class="xm-bulb__glass" viewBox="0 0 20 34">
      <rect x="6" y="0" width="8" height="10" rx="1.5" fill="#2c4a2f" />
      <path d="M6 3.5h8M6 6.5h8" stroke="#1b2e1d" stroke-width="1" />
      <path d="M10 33.5C3.5 30 2.2 21 4.6 15 6 11.5 7 10 7 10h6s1 1.5 2.4 5c2.4 6 1.1 15-5.4 18.5z" fill="currentColor" />
      <ellipse cx="7.6" cy="18.5" rx="1.6" ry="4" fill="#fff" opacity=".45" />
    </svg>
  </span>`;

function lightString(count) {
  return decor("div", "xm-lights", `<span class="xm-seg">${BULB}</span>`.repeat(count));
}

function currentLightMode() {
  let stored = null;
  try {
    stored = localStorage.getItem(LIGHTS_KEY);
  } catch {}
  return LIGHT_MODES.some((mode) => mode.id === stored) ? stored : LIGHT_MODES[0].id;
}

function setLightMode(id) {
  root.dataset.lights = id;
  try {
    localStorage.setItem(LIGHTS_KEY, id);
  } catch {}
  const label = document.querySelector(".xm-lights-button__name");
  if (label) label.textContent = LIGHT_MODES.find((mode) => mode.id === id).name;
}

function cycleLights() {
  const index = LIGHT_MODES.findIndex((mode) => mode.id === root.dataset.lights);
  setLightMode(LIGHT_MODES[(index + 1) % LIGHT_MODES.length].id);
}

function buildLightsButton() {
  const button = decor(
    "button",
    "holiday-toggle xm-lights-button",
    `
      <span class="holiday-toggle__icon" aria-hidden="true">
        <svg viewBox="0 0 20 34"><rect x="6" y="0" width="8" height="10" rx="1.5" fill="#2c4a2f" /><path d="M10 33.5C3.5 30 2.2 21 4.6 15 6 11.5 7 10 7 10h6s1 1.5 2.4 5c2.4 6 1.1 15-5.4 18.5z" fill="currentColor" /></svg>
      </span>
      <span class="holiday-toggle__label">Lights: <span class="xm-lights-button__name"></span></span>
    `,
    { hidden: false },
  );
  button.type = "button";
  button.addEventListener("click", cycleLights);
  return button;
}

// ---------- The tree ----------

const CX = 110;
const TIERS = [
  // [top, bottom, half-width] — drawn bottom-up so upper boughs overlap lower ones
  [26, 80, 30],
  [50, 116, 50],
  [80, 154, 68],
  [112, 190, 84],
  [146, 222, 98],
];

function halfWidthAt(y) {
  return Math.max(0, ((y - 26) / (222 - 26)) * 98);
}

// Uneven, shaggy boughs so it reads as a real fir rather than a perfect cone.
function tierPath(rand, top, bottom, halfW) {
  const steps = 7;
  const apex = [CX + (rand() - 0.5) * 3, top];

  const edge = (side) => {
    const points = [];
    let prev = apex;
    for (let s = 1; s <= steps; s++) {
      const t = s / steps;
      const reach = halfW * t + (rand() - 0.3) * 10;
      const tip = [CX + side * reach, top + (bottom - top) * t + (rand() - 0.6) * 6];
      const notch = [
        (prev[0] + tip[0]) / 2 - side * (3 + rand() * 9),
        (prev[1] + tip[1]) / 2 + 2 + rand() * 4,
      ];
      points.push(notch, tip);
      prev = tip;
    }
    return points;
  };

  const right = edge(1);
  const left = edge(-1);
  const rightCorner = right.at(-1);
  const leftCorner = left.at(-1);
  const droops = Math.max(4, Math.round(halfW / 9)) * 2;
  const bottomEdge = [];
  for (let k = 1; k < droops; k++) {
    const t = (k + (rand() - 0.5) * 0.6) / droops;
    const x = rightCorner[0] + (leftCorner[0] - rightCorner[0]) * t;
    const y = bottom + (k % 2 ? 2 + rand() * 9 : -2 - rand() * 5);
    bottomEdge.push([x, y]);
  }

  const points = [apex, ...right, ...bottomEdge, ...left.reverse()];
  // Midpoint-quadratic smoothing softens the needles without losing the tips.
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  let d = `M${fmt([mid(points.at(-1), points[0])])}`;
  points.forEach((point, i) => {
    const next = points[(i + 1) % points.length];
    const [mx, my] = mid(point, next);
    d += `Q${point[0].toFixed(1)} ${point[1].toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)}`;
  });
  return `${d}Z`;
}

function needles(rand, top, bottom, halfW) {
  let d = "";
  for (let i = 0; i < 26; i++) {
    const t = 0.15 + rand() * 0.8;
    const y = top + (bottom - top) * t;
    const span = halfW * t * 0.85;
    const x = CX + (rand() * 2 - 1) * span;
    const dir = x >= CX ? 1 : -1;
    const len = 5 + rand() * 6;
    d += `M${x.toFixed(1)} ${y.toFixed(1)}l${(dir * len).toFixed(1)} ${(len * 0.55).toFixed(1)}`;
  }
  return d;
}

function swag(y, sag, tilt, inset = 0.82) {
  const hw = halfWidthAt(y) * inset;
  return {
    start: [CX - hw, y - tilt],
    control: [CX + 8, y + sag],
    end: [CX + hw, y + tilt - 6],
  };
}

function pointOnSwag({ start, control, end }, t) {
  const u = 1 - t;
  return [
    u * u * start[0] + 2 * u * t * control[0] + t * t * end[0],
    u * u * start[1] + 2 * u * t * control[1] + t * t * end[1],
  ];
}

const swagPath = ({ start, control, end }) =>
  `M${start.join(" ")}Q${control.join(" ")} ${end.join(" ")}`;

function ornament(x, y, r, color, band) {
  return `
    <g>
      <rect x="${x - 2}" y="${y - r - 2.5}" width="4" height="3.2" rx=".8" fill="#c9a24a" />
      <circle cx="${x}" cy="${y}" r="${r}" fill="${color}" stroke="rgba(0,0,0,.35)" stroke-width=".8" />
      ${band ? `<path d="M${x - r} ${y}h${r * 2}" stroke="${band}" stroke-width="${r * 0.45}" />` : ""}
      <ellipse cx="${x - r * 0.35}" cy="${y - r * 0.35}" rx="${r * 0.28}" ry="${r * 0.4}" fill="#fff" opacity=".55" />
    </g>`;
}

function buildTreeSvg() {
  const rand = seededRandom(1972);
  const boughs = [...TIERS]
    .reverse()
    .map(([top, bottom, halfW]) => {
      const d = tierPath(rand, top, bottom, halfW);
      const inner = `translate(${CX} ${top}) scale(.72 .82) translate(${-CX} ${-top})`;
      return `
        <path d="${d}" transform="translate(0 5)" fill="#0b2a17" />
        <path d="${d}" fill="#1d5530" />
        <path d="${d}" transform="${inner}" fill="#2a6b3b" opacity=".7" />
        <path d="${needles(rand, top, bottom, halfW)}" stroke="#4b9a5a" stroke-width="1.2" stroke-linecap="round" opacity=".55" />`;
    })
    .join("");

  const garlands = [70, 108, 146, 184]
    .map((y) => {
      const d = swagPath(swag(y, 12, 8, 0.86));
      return `
        <path d="${d}" fill="none" stroke="#f3ead2" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="0.1 4" />
        <path d="${d}" fill="none" stroke="#b3242d" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="0.1 16" stroke-dashoffset="-8" />`;
    })
    .join("");

  let lightIndex = 0;
  const lights = [56, 90, 126, 164, 200]
    .map((y) => {
      const curve = swag(y, 14, 6);
      const count = Math.max(3, Math.round(halfWidthAt(y) / 9));
      return Array.from({ length: count }, (_, i) => {
        const [x, ly] = pointOnSwag(curve, (i + 0.5) / count);
        const color = (lightIndex % 5) + 1;
        const delay = -((lightIndex * 0.73) % 3).toFixed(2);
        lightIndex += 1;
        return `
          <circle class="xm-tree-glow" cx="${x.toFixed(1)}" cy="${ly.toFixed(1)}" r="7.5" fill="url(#xm-g${color})" style="animation-delay:${delay}s" />
          <circle class="xm-c${color}" cx="${x.toFixed(1)}" cy="${ly.toFixed(1)}" r="2.6" />`;
      }).join("");
    })
    .join("");

  const ornamentRand = seededRandom(42);
  const palette = [
    [ISLES_BLUE, null],
    [ISLES_ORANGE, null],
    [ISLES_BLUE, ISLES_ORANGE],
    ["#cfd6dc", null],
    [ISLES_ORANGE, ISLES_BLUE],
  ];
  let ornaments = "";
  let paletteIndex = 0;
  TIERS.forEach(([top, bottom], tierIndex) => {
    const count = [1, 2, 3, 4, 4][tierIndex];
    for (let i = 0; i < count; i++) {
      const y = top + (bottom - top) * (0.55 + ornamentRand() * 0.35);
      const hw = halfWidthAt(y) * 0.75;
      const x = CX - hw + ((i + 0.5) / count) * hw * 2 + (ornamentRand() - 0.5) * 8;
      const [color, band] = palette[paletteIndex++ % palette.length];
      ornaments += ornament(x, y, 4.6 + ornamentRand() * 1.6, color, band);
    }
  });

  const gradients = [1, 2, 3, 4, 5]
    .map(
      (k) => `
        <radialGradient id="xm-g${k}">
          <stop offset="0" style="stop-color:var(--xm-c${k});stop-opacity:.95" />
          <stop offset=".4" style="stop-color:var(--xm-c${k});stop-opacity:.4" />
          <stop offset="1" style="stop-color:var(--xm-c${k});stop-opacity:0" />
        </radialGradient>`,
    )
    .join("");

  return `
    <svg class="xm-tree__svg" viewBox="0 0 220 272" aria-hidden="true">
      <defs>
        ${gradients}
        <radialGradient id="xm-star-glow">
          <stop offset="0" stop-color="#ffe9a8" stop-opacity=".9" />
          <stop offset="1" stop-color="#ffe9a8" stop-opacity="0" />
        </radialGradient>
      </defs>

      <ellipse cx="110" cy="248" rx="96" ry="13" fill="${ISLES_BLUE}" />
      <ellipse cx="110" cy="248" rx="93" ry="11" fill="none" stroke="${ISLES_ORANGE}" stroke-width="2.4" stroke-dasharray="7 5" />
      <rect x="102" y="214" width="16" height="22" fill="#5b3a21" />
      <path d="M84 232h52l-7 13H91z" fill="#9e1f27" stroke="#5c1015" stroke-width="1.5" />

      ${boughs}
      ${garlands}
      ${ornaments}

      <g>
        <path d="M137 120l5-3h8l5 3 4 5-3 2-3-2v12h-14v-12l-3 2-3-2z" fill="${ISLES_BLUE}" stroke="#0a2a4d" stroke-width=".8" />
        <path d="M140 130h12M140 133h12" stroke="${ISLES_ORANGE}" stroke-width="1.4" />
        <path d="M146 112v5" stroke="#c9a24a" stroke-width="1" />
      </g>

      <g>
        <path d="M70 140v4" stroke="#c9a24a" stroke-width="1" />
        <rect x="62" y="146" width="16" height="5" fill="#111" />
        <ellipse cx="70" cy="151" rx="8" ry="2.6" fill="#111" />
        <ellipse cx="70" cy="146" rx="8" ry="2.6" fill="#333" />
      </g>

      <g>
        <rect x="106" y="166" width="8" height="4" rx="1" fill="#c9a24a" />
        <circle cx="110" cy="181" r="12" fill="${ISLES_BLUE}" stroke="#0a2a4d" stroke-width="1" />
        <text x="110" y="184.6" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="9" fill="${ISLES_ORANGE}">NYI</text>
        <ellipse cx="105" cy="175" rx="3" ry="4.2" fill="#fff" opacity=".35" />
      </g>

      ${lights}

      <circle cx="110" cy="20" r="22" fill="url(#xm-star-glow)" class="xm-star-glow" />
      <path d="M110 6l3.7 8.6 9.3.8-7 6.1 2.1 9.1-8.1-4.8-8.1 4.8 2.1-9.1-7-6.1 9.3-.8z" fill="#f2c14e" stroke="#a87a1e" stroke-width="1.2" stroke-linejoin="round" />

      <path d="M176 186l4 10" stroke="#e9dcc0" stroke-width=".8" />
      <g transform="rotate(14 182 202)">
        <rect x="174" y="196" width="18" height="11" rx="1.5" fill="#f3ead2" stroke="#8b7b5a" stroke-width=".6" />
        <circle cx="177.5" cy="201.5" r="1.3" fill="#8b7b5a" />
      </g>

      <g>
        <rect x="26" y="236" width="36" height="28" fill="${ISLES_ORANGE}" stroke="#8a3e10" stroke-width="1" />
        <rect x="41" y="236" width="6" height="28" fill="${ISLES_BLUE}" />
        <rect x="26" y="247" width="36" height="5" fill="${ISLES_BLUE}" />
        <ellipse cx="39" cy="234" rx="6" ry="3.5" fill="${ISLES_BLUE}" transform="rotate(-20 39 234)" />
        <ellipse cx="49" cy="234" rx="6" ry="3.5" fill="${ISLES_BLUE}" transform="rotate(20 49 234)" />
      </g>
      <g>
        <rect x="156" y="240" width="32" height="24" fill="${ISLES_BLUE}" stroke="#062a4f" stroke-width="1" />
        <rect x="169" y="240" width="6" height="24" fill="${ISLES_ORANGE}" />
        <rect x="156" y="249" width="32" height="5" fill="${ISLES_ORANGE}" />
      </g>
      <g>
        <rect x="120" y="252" width="26" height="17" fill="#f3ead2" stroke="#8b7b5a" stroke-width="1" />
        <rect x="130" y="252" width="5" height="17" fill="#b3242d" />
        <ellipse cx="128" cy="250.5" rx="4.5" ry="2.6" fill="#b3242d" transform="rotate(-18 128 250.5)" />
        <ellipse cx="137" cy="250.5" rx="4.5" ry="2.6" fill="#b3242d" transform="rotate(18 137 250.5)" />
      </g>
    </svg>`;
}

function buildTree() {
  const tree = decor(
    "figure",
    "xm-tree",
    `${buildTreeSvg()}<figcaption class="xm-tree__caption">Fresh-cut Fraser Fir · 100% real</figcaption>`,
  );
  tree.title = "Tap to change the lights";
  tree.addEventListener("click", cycleLights);
  return tree;
}

// ---------- Small decorations ----------

const PUCK_SANTA = `
  <svg viewBox="0 0 40 36" class="xm-puck">
    <rect x="4" y="22" width="32" height="8" fill="#111" />
    <ellipse cx="20" cy="30" rx="16" ry="5" fill="#111" />
    <ellipse cx="20" cy="22" rx="16" ry="5" fill="#2b2b2b" />
    <path d="M9 20C11 10 20 4 29 6c4 1 6 4 5 8-2-3-5-4-7-2 2 3 3 6 4 8z" fill="#c8323a" />
    <rect x="7" y="17" width="26" height="6" rx="3" fill="#f7f3ea" />
    <circle cx="34.5" cy="14.5" r="3.4" fill="#fff" />
  </svg>`;

const HOLLY = `
  <svg viewBox="0 0 60 40" class="xm-holly__svg">
    <path d="M30 22C25 14 17 9 4 11c3 2 2 5 5 6-2 2-1 5 2 5-1 3 1 5 4 4 3 2 9 1 15-4z" fill="#1f6b37" stroke="#0e3a1d" stroke-width="1" />
    <path d="M30 22c5-8 13-13 26-11-3 2-2 5-5 6 2 2 1 5-2 5 1 3-1 5-4 4-3 2-9 1-15-4z" fill="#26803f" stroke="#0e3a1d" stroke-width="1" />
    <path d="M30 22C22 17 14 14 8 14M30 22c8-5 16-8 22-8" stroke="#0e3a1d" stroke-width=".8" fill="none" />
    <circle cx="30" cy="24" r="4" fill="#c8323a" /><circle cx="25" cy="27" r="3.6" fill="#b3242d" /><circle cx="34" cy="28" r="3.6" fill="#b3242d" />
    <circle cx="28.8" cy="22.8" r="1.1" fill="#fff" opacity=".7" />
  </svg>`;

function hangingOrnament(color, band) {
  return `
    <svg viewBox="0 0 40 74" class="xm-hanging__svg">
      <path d="M20 0v22" stroke="#c9a24a" stroke-width="1" />
      <rect x="15" y="20" width="10" height="7" rx="1.5" fill="#c9a24a" />
      <circle cx="20" cy="46" r="18" fill="${color}" stroke="rgba(0,0,0,.35)" />
      <path d="M2.5 44c10 4 25 4 35 0v4c-10 4-25 4-35 0z" fill="${band}" />
      <ellipse cx="13" cy="38" rx="4" ry="6" fill="#fff" opacity=".45" />
    </svg>`;
}

// ---------- Snow ----------

function startSnow() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return () => {};

  const canvas = decor("canvas", "xm-snow");
  document.body.append(canvas);
  const ctx = canvas.getContext("2d");
  let width = 0;
  let height = 0;
  let flakes = [];
  let frame = 0;
  let last = performance.now();

  const makeFlake = (y) => {
    const r = 0.8 + Math.random() ** 2 * 2.6;
    return {
      x: Math.random() * width,
      y: y ?? -r * 2,
      r,
      speed: 0.25 + r * 0.28,
      drift: Math.random() * Math.PI * 2,
      sway: 0.4 + Math.random() * 0.8,
      alpha: 0.35 + Math.random() * 0.55,
    };
  };

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const widthChanged = window.innerWidth !== width;
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // Mobile browsers resize the height while scrolling; only reseed on real width changes.
    if (widthChanged) {
      const count = Math.round(Math.min(140, (width * height) / 9000));
      flakes = Array.from({ length: count }, () => makeFlake(Math.random() * height));
    }
  }

  function tick(now) {
    const dt = Math.min((now - last) / 16.7, 3);
    last = now;
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = "#fff";
    for (const flake of flakes) {
      flake.y += flake.speed * dt;
      flake.drift += 0.01 * flake.sway * dt;
      flake.x += Math.sin(flake.drift) * 0.35 * dt;
      if (flake.y > height + 4) Object.assign(flake, makeFlake());
      if (flake.x > width + 4) flake.x = -4;
      else if (flake.x < -4) flake.x = width + 4;
      ctx.globalAlpha = flake.alpha;
      ctx.beginPath();
      ctx.arc(flake.x, flake.y, flake.r, 0, Math.PI * 2);
      ctx.fill();
    }
    frame = requestAnimationFrame(tick);
  }

  resize();
  window.addEventListener("resize", resize);
  frame = requestAnimationFrame(tick);

  return () => {
    cancelAnimationFrame(frame);
    window.removeEventListener("resize", resize);
    canvas.remove();
  };
}

// ---------- Mount / unmount ----------

function mount() {
  document.querySelectorAll(".hero, .panel").forEach((section) => {
    section.prepend(decor("div", "xm-snowcap"), lightString(16));
  });

  document.querySelectorAll(".hero__countdown, .isles-countdown").forEach((box) => {
    box.append(decor("div", "xm-holly", HOLLY));
  });

  document.querySelector(".hero__visual")?.append(buildTree());
  document.getElementById("progress-bar")?.append(decor("span", "xm-runner", PUCK_SANTA));

  document.querySelector(".footer")?.prepend(
    decor(
      "div",
      "xm-hanging",
      [
        [ISLES_BLUE, ISLES_ORANGE],
        ["#b3242d", "#e0b252"],
        [ISLES_ORANGE, ISLES_BLUE],
      ]
        .map(([color, band]) => hangingOrnament(color, band))
        .join(""),
    ),
  );

  document.getElementById("holiday-controls")?.prepend(buildLightsButton());
  setLightMode(currentLightMode());
  stopSnow = startSnow();
}

function unmount() {
  stopSnow?.();
  stopSnow = null;
  document.querySelectorAll("[data-xm-decor]").forEach((el) => el.remove());
  delete root.dataset.lights;
}

export default {
  label: "Christmas Mode",
  icon: `
    <svg viewBox="0 0 24 26">
      <path d="M12 1l4 6h-2.5l4.5 6h-3l5 7H4l5-7H6l4.5-6H8z" fill="#2f8a4f" stroke="#123d22" stroke-width="1" stroke-linejoin="round" />
      <rect x="10.5" y="20" width="3" height="4" fill="#6b4226" />
      <circle cx="12" cy="1.8" r="1.6" fill="#f2c14e" />
      <circle cx="10" cy="10" r="1.1" fill="${ISLES_ORANGE}" />
      <circle cx="14.5" cy="14.5" r="1.1" fill="#3d8be0" />
      <circle cx="9" cy="17" r="1.1" fill="${ISLES_ORANGE}" />
    </svg>`,
  mount,
  unmount,
};
