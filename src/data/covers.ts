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
  <rect x="34" y="296" width="136" height="30" rx="15" fill="#FFD166"/><text x="102" y="317" text-anchor="middle" font-family="DM Sans, sans-serif" font-weight="700" font-size="14" fill="#1B2440">2nd of 14 teams</text>`,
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
      ['#0B2E33', '#12504F'],
      `
  <circle cx="470" cy="150" r="170" fill="#5EEAD4" opacity=".16" filter="url(#xr-soft)"/>
  <circle cx="150" cy="330" r="120" fill="#F4A259" opacity=".12" filter="url(#xr-soft)"/>
  <g stroke="#5EEAD4" stroke-opacity=".35" stroke-width="2" fill="none">${[0, 1, 2, 3, 4].map((i) => `<rect x="${360 + i * 52}" y="${300 - (i % 2) * 14}" width="40" height="40" rx="8"/>`).join('')}</g>
  <g stroke="#5EEAD4" stroke-opacity=".35" stroke-width="2">${[0, 1, 2, 3].map((i) => `<line x1="${400 + i * 52}" y1="${320 - (i % 2) * 7}" x2="${412 + i * 52}" y2="${313 + (i % 2) * 7}"/>`).join('')}</g>
  <g transform="translate(196 210) rotate(-6)">
    <rect x="-88" y="-160" width="176" height="320" rx="28" fill="#0A1C20"/>
    <rect x="-80" y="-150" width="160" height="300" rx="22" fill="#F5FBF9"/>
    <rect x="-28" y="-144" width="56" height="10" rx="5" fill="#0A1C20"/>
    <text x="-62" y="-106" font-family="DM Sans, sans-serif" font-weight="700" font-size="13" fill="#5B7A78">Maya&#8217;s allowance</text>
    <text x="-62" y="-70" font-family="DM Sans, sans-serif" font-weight="800" font-size="30" fill="#0B2E33">50.00</text>
    <text x="28" y="-71" font-family="DM Sans, sans-serif" font-weight="700" font-size="11" fill="#14B8A6">RLUSD</text>
    <rect x="-62" y="-54" width="124" height="8" rx="4" fill="#D7EEEA"/><rect x="-62" y="-54" width="80" height="8" rx="4" fill="#14B8A6"/>
    ${[
      ['Lunch', '-4.50', '#F4A259'],
      ['Books', '-12.00', '#A78BFA'],
      ['Top-up', '+20.00', '#14B8A6'],
    ]
      .map(([l, v, c], i) => `<g transform="translate(0 ${-18 + i * 44})"><circle cx="-50" cy="0" r="13" fill="${c}" opacity=".9"/><text x="-30" y="5" font-family="DM Sans, sans-serif" font-weight="600" font-size="13" fill="#0B2E33">${l}</text><text x="62" y="5" text-anchor="end" font-family="DM Sans, sans-serif" font-weight="700" font-size="13" fill="${v.startsWith('+') ? '#0F9F8E' : '#5B7A78'}">${v}</text></g>`)
      .join('')}
    <rect x="-62" y="108" width="124" height="28" rx="14" fill="#0B2E33"/><text x="0" y="127" text-anchor="middle" font-family="DM Sans, sans-serif" font-weight="700" font-size="13" fill="#99F6E4">Send allowance</text>
  </g>
  ${[0, 1, 2].map((i) => `<g transform="translate(${470 + i * 8} ${206 - i * 26})"><ellipse cx="0" cy="8" rx="64" ry="18" fill="#0F766E"/><ellipse cx="0" cy="0" rx="64" ry="18" fill="#2DD4BF"/><ellipse cx="0" cy="-3" rx="50" ry="12" fill="#99F6E4"/>${i === 2 ? '<text x="0" y="2" text-anchor="middle" font-family="DM Sans, sans-serif" font-weight="800" font-size="13" fill="#0B2E33">RLUSD</text>' : ''}</g>`).join('')}
  <path d="M300 120 C 350 70, 400 80, 430 118" stroke="#FFD166" stroke-width="3" fill="none" stroke-dasharray="2 9" stroke-linecap="round"/>
  <path d="M432 112 l-4 14 l-10 -10 z" fill="#FFD166"/>
  <g font-family="Georgia, serif" font-style="italic" font-weight="400" font-size="30" fill="#99F6E4"><text x="330" y="62">allowance, on-chain</text></g>`,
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
      ['#071629', '#16294A'],
      `
  ${Array.from({ length: 34 }, (_, i) => `<circle cx="${(i * 89) % W}" cy="${(i * 37) % 150}" r="${(i % 3) * 0.6 + 0.8}" fill="#FFF6EA" opacity="${0.35 + (i % 4) * 0.12}"/>`).join('')}
  <path d="M-20 120 C 100 30, 200 150, 330 70 S 560 20, 660 90" stroke="#34D399" stroke-width="46" fill="none" opacity=".35" filter="url(#au-soft)"/>
  <path d="M-20 160 C 140 90, 260 190, 400 110 S 580 90, 660 140" stroke="#A78BFA" stroke-width="34" fill="none" opacity=".32" filter="url(#au-soft)"/>
  <path d="M60 110 C 160 50, 240 120, 330 76" stroke="#6EE7B7" stroke-width="6" fill="none" opacity=".5" filter="url(#au-soft)"/>
  <rect x="0" y="330" width="${W}" height="70" fill="#0A1426"/>
  <g transform="translate(150 150)">
    <rect x="0" y="40" width="340" height="150" rx="6" fill="#F3E6D3"/>
    <rect x="0" y="40" width="340" height="14" fill="#E2CFB4"/>
    <path d="M-14 40 h368 l-12 -42 h-344 z" fill="#2F9E6E"/>
    ${Array.from({ length: 8 }, (_, i) => `<path d="M${-14 + i * 46} 40 q23 26 46 0 z" fill="${i % 2 ? '#2F9E6E' : '#FFF6EA'}"/>`).join('')}
    <rect x="96" y="-26" width="148" height="28" rx="6" fill="#16294A"/><text x="170" y="-6" text-anchor="middle" font-family="DM Sans, sans-serif" font-weight="800" font-size="16" fill="#6EE7B7" letter-spacing="2">AURORAMART</text>
    <rect x="22" y="86" width="130" height="90" rx="6" fill="#FFD9A0"/><rect x="188" y="86" width="130" height="90" rx="6" fill="#FFD9A0"/>
    <rect x="22" y="86" width="130" height="90" rx="6" fill="#FFB86B" opacity=".35"/>
    ${[110, 140].map((y) => `<rect x="30" y="${y}" width="114" height="4" fill="#B98A5E"/><rect x="196" y="${y}" width="114" height="4" fill="#B98A5E"/>`).join('')}
    ${[[40, 104, '#EF4444'], [60, 104, '#F59E0B'], [80, 104, '#34D399'], [104, 104, '#EF4444'], [124, 104, '#F59E0B'], [208, 104, '#A78BFA'], [230, 104, '#34D399'], [252, 104, '#F59E0B'], [276, 104, '#EF4444'], [44, 134, '#34D399'], [70, 134, '#F59E0B'], [98, 134, '#EF4444'], [214, 134, '#F59E0B'], [244, 134, '#34D399'], [276, 134, '#A78BFA']].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="7" fill="${c}"/>`).join('')}
    <g transform="translate(250 154)"><rect x="-26" y="-12" width="52" height="22" rx="6" fill="#16294A"/><text x="0" y="4" text-anchor="middle" font-family="DM Sans, sans-serif" font-weight="800" font-size="11" fill="#6EE7B7">OPEN</text></g>
    ${[[30, 196], [110, 196], [220, 196]].map(([x, y]) => `<g transform="translate(${x} ${y})"><rect x="0" y="-22" width="60" height="26" rx="3" fill="#8A5A3B"/>${[10, 26, 42].map((cx, k) => `<circle cx="${cx}" cy="-24" r="8" fill="${['#EF4444', '#F59E0B', '#34D399'][(k + x) % 3]}"/>`).join('')}</g>`).join('')}
  </g>
  <g transform="translate(520 118)">
    <rect x="-70" y="-46" width="140" height="92" rx="14" fill="#FFF6EA" opacity=".96"/>
    <text x="-56" y="-24" font-family="DM Sans, sans-serif" font-weight="700" font-size="11" fill="#5B6B8A">recommended for you</text>
    ${[20, 32, 18, 42, 52].map((h, i) => `<rect x="${-54 + i * 22}" y="${34 - h}" width="14" height="${h}" rx="3" fill="${i === 4 ? '#34D399' : '#A78BFA'}"/>`).join('')}
  </g>
  <path d="M470 168 l-26 28" stroke="#FFF6EA" stroke-width="2" stroke-dasharray="3 5" opacity=".6"/>`,
      'AuroraMart',
    ),

  gymsync: () =>
    frame(
      'gy',
      ['#24163A', '#4A2C5A'],
      `
  <circle cx="470" cy="300" r="190" fill="#FF8A5B" opacity=".22" filter="url(#gy-soft)"/>
  <circle cx="140" cy="80" r="110" fill="#A78BFA" opacity=".2" filter="url(#gy-soft)"/>
  <g transform="translate(200 205) rotate(5)">
    <rect x="-90" y="-165" width="180" height="330" rx="28" fill="#140C22"/>
    <rect x="-82" y="-155" width="164" height="310" rx="22" fill="#FFF6EA"/>
    <rect x="-28" y="-149" width="56" height="10" rx="5" fill="#140C22"/>
    <text x="-64" y="-110" font-family="DM Sans, sans-serif" font-weight="800" font-size="18" fill="#24163A">Push day</text>
    <text x="-64" y="-92" font-family="DM Sans, sans-serif" font-weight="600" font-size="11" fill="#8C7A9E">Tue \u00b7 week 6</text>
    ${[
      ['Bench press', '4 \u00d7 8', true],
      ['Shoulder press', '3 \u00d7 10', true],
      ['Incline DB', '3 \u00d7 12', true],
      ['Tricep dips', '3 \u00d7 12', false],
    ]
      .map(([n, r, d], i) => `<g transform="translate(0 ${-66 + i * 38})"><rect x="-66" y="-14" width="132" height="30" rx="9" fill="${d ? '#FFE5D6' : '#F1E9F6'}"/><text x="-56" y="0" font-family="DM Sans, sans-serif" font-weight="700" font-size="11" fill="#24163A">${n}</text><text x="-56" y="12" font-family="DM Sans, sans-serif" font-weight="600" font-size="9" fill="#8C7A9E">${r}</text>${d ? '<circle cx="50" cy="1" r="9" fill="#FF8A5B"/><path d="M45 1 l4 4 l7 -8" stroke="#FFF6EA" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' : '<circle cx="50" cy="1" r="9" fill="none" stroke="#C9B8D9" stroke-width="2"/>'}</g>`)
      .join('')}
    <rect x="-66" y="96" width="132" height="34" rx="17" fill="#24163A"/><text x="0" y="118" text-anchor="middle" font-family="DM Sans, sans-serif" font-weight="700" font-size="13" fill="#FFD166">Finish workout</text>
  </g>
  <g transform="translate(470 150)">
    <circle r="78" fill="none" stroke="#FFF6EA" stroke-opacity=".12" stroke-width="16"/>
    <circle r="78" fill="none" stroke="#FF8A5B" stroke-width="16" stroke-linecap="round" stroke-dasharray="${2 * Math.PI * 78 * 0.72} 999" transform="rotate(-90)"/>
    <text y="-4" text-anchor="middle" font-family="DM Sans, sans-serif" font-weight="800" font-size="30" fill="#FFF6EA">+12%</text>
    <text y="20" text-anchor="middle" font-family="DM Sans, sans-serif" font-weight="600" font-size="13" fill="#E9D5FF">volume this week</text>
  </g>
  <g transform="translate(470 300) rotate(-14)"><rect x="-70" y="-6" width="140" height="12" rx="6" fill="#C7C2D6"/>
    ${[-1, 1].map((s) => `<rect x="${s * 70 - 14}" y="-34" width="28" height="68" rx="9" fill="#FF8A5B"/><rect x="${s * 92 - 9}" y="-24" width="18" height="48" rx="7" fill="#E86A3A"/>`).join('')}</g>
  <g transform="translate(580 70)"><path d="M0 -22 C 12 -8, 16 2, 0 22 C -16 2, -10 -6, -4 -14 C -2 -4, 4 -6, 0 -22 z" fill="#FFD166"/><text x="0" y="42" text-anchor="middle" font-family="DM Sans, sans-serif" font-weight="800" font-size="13" fill="#FFD166">18 days</text></g>`,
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
