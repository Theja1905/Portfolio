/* Illustrated project covers, drawn as SVG so they stay crisp at any size.
   The same artwork is shown in the project list and on the monitor in the 3D room. */
import type { CoverId } from './content';

const W = 640;
const H = 400;

const frame = (id: string, bg: [string, string], body: string, label: string) => `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${label}">
  <defs>
    <linearGradient id="${id}-bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${bg[0]}"/><stop offset="1" stop-color="${bg[1]}"/></linearGradient>
    <radialGradient id="${id}-vig" cx=".5" cy=".45" r=".75"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></radialGradient>
    <filter id="${id}-soft"><feGaussianBlur stdDeviation="18"/></filter>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#${id}-bg)"/>
  ${body}
  <rect width="${W}" height="${H}" fill="url(#${id}-vig)"/>
</svg>`;

const art: Record<CoverId, () => string> = {
  trace: () =>
    frame(
      'tr',
      ['#0E1424', '#1B2440'],
      `
  <g opacity=".18" stroke="#7FD4FF" stroke-width="1">${Array.from({ length: 16 }, (_, i) => `<line x1="${i * 42}" y1="0" x2="${i * 42}" y2="${H}"/>`).join('')}${Array.from({ length: 10 }, (_, i) => `<line x1="0" y1="${i * 42}" x2="${W}" y2="${i * 42}"/>`).join('')}</g>
  <circle cx="430" cy="170" r="150" fill="#38BDF8" opacity=".12" filter="url(#tr-soft)"/>
  ${[120, 90, 60].map((r) => `<circle cx="430" cy="170" r="${r}" fill="none" stroke="#7FD4FF" stroke-opacity=".45" stroke-width="1.5" stroke-dasharray="4 7"/>`).join('')}
  <path d="M430 170 L548 104 A136 136 0 0 0 430 34 Z" fill="#7FD4FF" opacity=".18"/>
  <g stroke="#9EE6FF" stroke-width="1.6" opacity=".8"><line x1="430" y1="170" x2="510" y2="112"/><line x1="430" y1="170" x2="352" y2="104"/><line x1="430" y1="170" x2="372" y2="246"/><line x1="430" y1="170" x2="512" y2="236"/><line x1="510" y1="112" x2="560" y2="60"/></g>
  ${[
    [510, 112, '#FFD166'],
    [352, 104, '#9EE6FF'],
    [372, 246, '#9EE6FF'],
    [512, 236, '#FF7AA2'],
    [560, 60, '#FFD166'],
  ]
    .map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="8" fill="${c}"/><circle cx="${x}" cy="${y}" r="16" fill="none" stroke="${c}" stroke-opacity=".4"/>`)
    .join('')}
  <circle cx="430" cy="170" r="22" fill="#0E1424" stroke="#FFF6EA" stroke-width="3"/><circle cx="430" cy="164" r="7" fill="#FFF6EA"/><path d="M418 182 q12 -12 24 0" fill="#FFF6EA"/>
  <g font-family="ui-monospace, Menlo, monospace" font-size="15" fill="#9EE6FF" opacity=".85">
    <text x="34" y="62">$ recon --target "AI twin"</text><text x="34" y="88" fill="#FFD166">  facts: 42 \u00b7 verified: 17</text><text x="34" y="114">$ strategy --rank stories</text><text x="34" y="140" fill="#FF7AA2">  \u2192 call, then mail</text><text x="34" y="166">$ replay --turn 7_</text>
  </g>
  <rect x="34" y="296" width="136" height="30" rx="15" fill="#FFD166"/><text x="102" y="317" text-anchor="middle" font-family="DM Sans, sans-serif" font-weight="700" font-size="14" fill="#1B2440">2nd + best pitch</text>`,
      'TRACE',
    ),

  foodfight: () =>
    frame(
      'ff',
      ['#C8323B', '#8E1E2A'],
      `
  <g transform="translate(0 210) skewX(-28)">${Array.from({ length: 36 }, (_, i) =>
    Array.from({ length: 6 }, (_, j) => ((i + j) % 2 ? `<rect x="${i * 30}" y="${j * 30}" width="30" height="30" fill="#F6E2C0" opacity=".9"/>` : '')).join(''),
  ).join('')}</g>
  <ellipse cx="330" cy="228" rx="250" ry="92" fill="none" stroke="#2A2328" stroke-width="44"/>
  <ellipse cx="330" cy="228" rx="250" ry="92" fill="none" stroke="#FFF6EA" stroke-width="2" stroke-dasharray="14 12"/>
  <g transform="translate(470 150)"><ellipse cx="0" cy="38" rx="56" ry="10" fill="#000" opacity=".25"/><path d="M-50 10 a50 34 0 0 1 100 0 z" fill="#F2A541"/>${[-30, -10, 12, 30].map((x) => `<ellipse cx="${x}" cy="-8" rx="3" ry="2" fill="#FFF1D0"/>`).join('')}<rect x="-54" y="10" width="108" height="9" rx="4" fill="#5FA54A"/><rect x="-52" y="19" width="104" height="11" rx="5" fill="#6B3420"/><rect x="-50" y="30" width="100" height="10" rx="5" fill="#E9A64C"/></g>
  <g transform="translate(150 196) rotate(-8)"><rect x="-38" y="-14" width="76" height="26" rx="10" fill="#FFD166"/><rect x="-14" y="-28" width="36" height="18" rx="6" fill="#FFF6EA"/><circle cx="-22" cy="14" r="10" fill="#2A2328"/><circle cx="24" cy="14" r="10" fill="#2A2328"/><text x="0" y="5" text-anchor="middle" font-family="DM Sans, sans-serif" font-size="13" font-weight="800" fill="#C8323B">8</text></g>
  <g transform="translate(250 112) rotate(10)"><rect x="-12" y="-34" width="24" height="60" rx="8" fill="#E23D3D"/><rect x="-6" y="-46" width="12" height="14" rx="3" fill="#FFF6EA"/></g>
  <g transform="translate(286 118) rotate(-6)"><rect x="-12" y="-30" width="24" height="56" rx="8" fill="#F5C518"/><rect x="-6" y="-42" width="12" height="14" rx="3" fill="#FFF6EA"/></g>
  <g font-family="Georgia, serif" font-style="italic" font-weight="400" font-size="28" fill="#FFD166"><text x="34" y="66">ready\u2026 set\u2026 ketchup!</text></g>`,
      'Food Fight Grand Prix',
    ),

  xrpay: () =>
    frame(
      'xr',
      ['#0F3B3A', '#145A54'],
      `
  <circle cx="470" cy="160" r="160" fill="#5EEAD4" opacity=".14" filter="url(#xr-soft)"/>
  ${[0, 1, 2, 3].map((i) => `<g transform="translate(${430 + i * 6} ${250 - i * 22})"><ellipse cx="0" cy="0" rx="70" ry="20" fill="#2DD4BF"/><ellipse cx="0" cy="-6" rx="70" ry="20" fill="#99F6E4"/><text x="0" y="0" text-anchor="middle" font-family="DM Sans, sans-serif" font-weight="800" font-size="16" fill="#0F3B3A">RLUSD</text></g>`).join('')}
  <g transform="translate(190 170)"><rect x="-120" y="-70" width="220" height="140" rx="22" fill="#F4A259"/><rect x="-120" y="-70" width="220" height="40" rx="20" fill="#E07A3F"/><rect x="40" y="-20" width="80" height="54" rx="16" fill="#C9622F"/><circle cx="74" cy="7" r="10" fill="#FFF6EA"/>
    <path d="M-40 -46 L-62 10 L-40 10 L-54 56 L-4 -8 L-26 -8 L-10 -46 Z" fill="#FFD166" stroke="#7A3E14" stroke-width="3" stroke-linejoin="round"/></g>
  <g stroke="#99F6E4" stroke-width="2" fill="none" stroke-dasharray="6 6" opacity=".7"><path d="M310 120 C 360 80, 400 90, 420 120"/></g>
  <g font-family="Georgia, serif" font-style="italic" font-weight="400" font-size="30" fill="#99F6E4"><text x="34" y="66">allowance, on-chain</text></g>`,
      'XRpay',
    ),

  fridgemate: () =>
    frame(
      'fm',
      ['#FDE2E4', '#FBC4CF'],
      `
  <g transform="translate(320 186)">
    <rect x="-180" y="-120" width="170" height="236" rx="22" fill="#FFFFFF" stroke="#E3A5B4" stroke-width="4"/>
    <rect x="10" y="-120" width="170" height="236" rx="22" fill="#FFFFFF" stroke="#E3A5B4" stroke-width="4"/>
    <line x1="-180" y1="-36" x2="-10" y2="-36" stroke="#E3A5B4" stroke-width="4"/><line x1="10" y1="-36" x2="180" y2="-36" stroke="#E3A5B4" stroke-width="4"/>
    <rect x="-34" y="-100" width="8" height="44" rx="4" fill="#E3A5B4"/><rect x="26" y="-100" width="8" height="44" rx="4" fill="#E3A5B4"/>
    <g transform="translate(-96 30)"><ellipse cx="0" cy="22" rx="56" ry="12" fill="#F1E6D8"/><path d="M-40 18 q40 -60 80 0 z" fill="#F4C26B"/><path d="M-30 6 q10 -10 20 0 q10 -10 20 0 q10 -10 20 0" stroke="#E07A3F" stroke-width="5" fill="none" stroke-linecap="round"/></g>
    <g transform="translate(96 30)"><path d="M-50 26 L0 -40 L50 26 Z" fill="#F4C26B"/><path d="M-50 26 L0 -40 L50 26" fill="none" stroke="#D9933D" stroke-width="6" stroke-linejoin="round"/>${[[-14, 0], [12, 8], [0, -18]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" fill="#D9473F"/>`).join('')}</g>
  </g>
  <path d="M320 92 c-18 -26 -60 -8 -42 22 l42 36 l42 -36 c18 -30 -24 -48 -42 -22 z" fill="#FF5C8A"/>
  <g font-family="Georgia, serif" font-style="italic" font-weight="400" font-size="30" fill="#B83F68"><text x="34" y="62">you: cold pasta</text><text x="440" y="62">them: pizza</text></g>`,
      'FridgeMate',
    ),

  lumi: () =>
    frame(
      'lu',
      ['#2A1F4E', '#5B3E8C'],
      `
  ${Array.from({ length: 40 }, (_, i) => `<circle cx="${(i * 97) % W}" cy="${(i * 53) % 250}" r="${(i % 3) + 1}" fill="#FFF6EA" opacity="${0.3 + (i % 4) * 0.15}"/>`).join('')}
  <circle cx="440" cy="160" r="120" fill="#FFD9A0" opacity=".25" filter="url(#lu-soft)"/>
  <circle cx="440" cy="160" r="72" fill="#FFE7C2"/><circle cx="470" cy="140" r="64" fill="#3E2C6B"/>
  <g transform="translate(160 160)"><path d="M-110 -60 h200 a26 26 0 0 1 26 26 v70 a26 26 0 0 1 -26 26 h-140 l-36 30 v-30 h-24 a26 26 0 0 1 -26 -26 v-70 a26 26 0 0 1 26 -26 z" fill="#FFF6EA" opacity=".95"/>
    <text x="-6" y="-12" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-weight="400" font-size="30" fill="#5B3E8C">breathe in\u2026</text><text x="-6" y="26" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-weight="400" font-size="30" fill="#5B3E8C">and out \u2661</text></g>`,
      'Lumi',
    ),

  auroramart: () =>
    frame(
      'au',
      ['#0B1F33', '#14324F'],
      `
  <path d="M0 150 C 120 60, 220 200, 360 110 S 560 60, 640 120 L640 0 L0 0 Z" fill="#34D399" opacity=".28" filter="url(#au-soft)"/>
  <path d="M0 200 C 140 120, 260 230, 400 150 S 580 120, 640 170" stroke="#6EE7B7" stroke-width="24" fill="none" opacity=".35" filter="url(#au-soft)"/>
  <path d="M0 120 C 160 40, 300 170, 640 60" stroke="#A78BFA" stroke-width="30" fill="none" opacity=".3" filter="url(#au-soft)"/>
  <g transform="translate(450 210)"><path d="M-80 -50 h160 l-14 140 h-132 z" fill="#FFF6EA"/><path d="M-40 -50 v-20 a40 40 0 0 1 80 0 v20" stroke="#FFF6EA" stroke-width="10" fill="none"/>
    <circle cx="-30" cy="-58" r="18" fill="#F59E0B"/><rect x="0" y="-92" width="18" height="44" rx="6" fill="#34D399"/><circle cx="34" cy="-60" r="15" fill="#EF4444"/>
    <path d="M-50 20 l20 18 l40 -40" stroke="#14324F" stroke-width="10" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>
  <g transform="translate(60 120)" fill="#6EE7B7" opacity=".85">${[40, 70, 52, 96, 120].map((h, i) => `<rect x="${i * 30}" y="${120 - h}" width="20" height="${h}" rx="4"/>`).join('')}</g>`,
      'AuroraMart',
    ),

  gymsync: () =>
    frame(
      'gy',
      ['#1E1B2E', '#3B2A4A'],
      `
  <polyline points="40,250 120,220 200,232 280,180 360,190 440,130 520,140 600,80" fill="none" stroke="#FF8A5B" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
  ${[[120, 220], [280, 180], [440, 130], [600, 80]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" fill="#FFD166"/>`).join('')}
  <g transform="translate(320 160) rotate(-18)"><rect x="-110" y="-10" width="220" height="20" rx="8" fill="#C7C2D6"/>
    ${[-1, 1].map((s) => `<rect x="${s * 120 - 18}" y="-52" width="36" height="104" rx="10" fill="#FF8A5B"/><rect x="${s * 152 - 12}" y="-38" width="24" height="76" rx="8" fill="#E86A3A"/>`).join('')}</g>
  <g font-family="DM Sans, sans-serif" font-weight="700" fill="#FFF6EA"><text x="440" y="300" font-size="15" opacity=".7">this week</text><text x="440" y="330" font-size="26">+12% volume</text></g>`,
      'GymSync',
    ),

  beijing: () =>
    frame(
      'bj',
      ['#3A1E1E', '#6E2B2B'],
      `
  <circle cx="500" cy="110" r="56" fill="#F2B84B" opacity=".9"/>
  <g fill="#2A1414">${[
    [20, 210, 50, 160],
    [80, 170, 40, 200],
    [130, 230, 60, 140],
    [200, 150, 46, 220],
    [256, 200, 70, 170],
    [340, 180, 38, 190],
    [386, 230, 64, 140],
    [460, 160, 44, 210],
    [514, 214, 56, 156],
    [580, 190, 60, 180],
  ]
    .map(([x, y, w, h]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}"/>`)
    .join('')}</g>
  <g transform="translate(290 128)"><path d="M-70 0 h140 l-20 -18 h-100 z" fill="#C0392B"/><rect x="-54" y="0" width="108" height="34" fill="#2A1414"/><path d="M-60 -30 h120 l-16 -14 h-88 z" fill="#C0392B"/><rect x="-44" y="-30" width="88" height="12" fill="#2A1414"/></g>
  <polyline points="30,300 120,280 210,286 300,240 390,226 480,184 600,150" fill="none" stroke="#F2B84B" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M600 150 l-16 2 l8 12 z" fill="#F2B84B"/>
  <g font-family="Georgia, serif" font-style="italic" font-weight="400" font-size="30" fill="#F2B84B"><text x="34" y="62">2002 \u2192 2018</text></g>`,
      'Beijing Property Analysis',
    ),
};

const cache = new Map<CoverId, string>();

/** data: URL for a project's cover, usable directly as an <img src>. */
export function coverUrl(id: CoverId): string {
  let url = cache.get(id);
  if (!url) {
    url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(art[id]().trim());
    cache.set(id, url);
  }
  return url;
}
