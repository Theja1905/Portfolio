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

/* Food Fight Grand Prix: a racetrack winding across a checkered diner tabletop, seen low from the start line */
function foodFight(): string {
  const F = 260;
  const HZ = 150;
  const CAM = 1.6;
  const P = (x: number, z: number): [number, number] => [320 + (x * F) / z, HZ + (CAM * F) / z];
  const pt = (x: number, z: number) => P(x, z).map((v) => v.toFixed(1)).join(' ');
  const quad = (a: [number, number], b: [number, number], c: [number, number], d: [number, number], fill: string, extra = '') =>
    `<path d="M${pt(...a)} L${pt(...b)} L${pt(...c)} L${pt(...d)} Z" fill="${fill}"${extra}/>`;
  const FAR = 7;

  // checkered tablecloth
  let cloth = '';
  for (let zi = 0; zi < 12; zi++)
    for (let xi = -9; xi < 9; xi++) {
      const z0 = 1.45 + zi * 0.48;
      const z1 = Math.min(FAR, z0 + 0.48);
      if (z0 >= FAR) continue;
      const x0 = xi * 0.5;
      const x1 = x0 + 0.5;
      if ((xi + zi) % 2 === 0) cloth += quad([x0, z0], [x1, z0], [x1, z1], [x0, z1], '#F6E6CC');
    }

  // the track: a winding ribbon with alternating kerbs and a dashed centre line
  const N = 70;
  const cx = (z: number) => 1.5 * Math.sin(z * 1.25 - 0.6) - 0.15;
  const pts: { l: [number, number]; r: [number, number]; lk: [number, number]; rk: [number, number]; c: [number, number] }[] = [];
  for (let i = 0; i <= N; i++) {
    const z = 1.5 + ((FAR - 0.25 - 1.5) * i) / N;
    const x = cx(z);
    const dx = cx(z + 0.01) - x;
    const len = Math.hypot(dx, 0.01);
    const nx = 0.01 / len;
    const nz = -dx / len;
    const W = 0.5;
    const K = 0.11;
    pts.push({
      l: [x - nx * W, z - nz * W],
      r: [x + nx * W, z + nz * W],
      lk: [x - nx * (W + K), z - nz * (W + K)],
      rk: [x + nx * (W + K), z + nz * (W + K)],
      c: [x, z],
    });
  }
  const road = `<path d="M${pts.map((p) => pt(...p.l)).join(' L')} L${pts
    .slice()
    .reverse()
    .map((p) => pt(...p.r))
    .join(' L')} Z" fill="#3B3238"/>`;
  let kerbs = '';
  for (let i = 0; i < N; i++) {
    const col = Math.floor(i / 2) % 2 ? '#FFF6EA' : '#E23D3D';
    kerbs += quad(pts[i].lk, pts[i + 1].lk, pts[i + 1].l, pts[i].l, col) + quad(pts[i].r, pts[i + 1].r, pts[i + 1].rk, pts[i].rk, col);
  }
  let dashes = '';
  for (let i = 3; i < N - 2; i += 5) dashes += `<line x1="${pt(...pts[i].c).replace(' ', '" y1="')}" x2="${pt(...pts[i + 2].c).replace(' ', '" y2="')}" stroke="#FFD166" stroke-width="${(8 / pts[i].c[1]).toFixed(1)}" stroke-linecap="round" opacity=".85"/>`;

  // chequered start / finish line across the road
  let start = '';
  const s0 = 7;
  for (let row = 0; row < 2; row++)
    for (let k = 0; k < 8; k++) {
      if ((row + k) % 2) continue;
      const a = pts[s0 + row];
      const b = pts[s0 + row + 1];
      const lerp = (p: [number, number], q: [number, number], t: number): [number, number] => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
      start += quad(lerp(a.l, a.r, k / 8), lerp(a.l, a.r, (k + 1) / 8), lerp(b.l, b.r, (k + 1) / 8), lerp(b.l, b.r, k / 8), '#FFF6EA');
    }

  // karts, drawn at their spot on the track and scaled for distance
  const at = (i: number, dx = 0) => {
    const [x, z] = pts[i].c;
    const [sx, sy] = P(x + dx, z);
    return { sx, sy, s: F / z / 150 };
  };
  const wheels = (w: number) => `<ellipse cx="${-w}" cy="0" rx="13" ry="14" fill="#1E1719"/><ellipse cx="${w}" cy="0" rx="13" ry="14" fill="#1E1719"/><ellipse cx="${-w}" cy="0" rx="5" ry="5" fill="#9A8E92"/><ellipse cx="${w}" cy="0" rx="5" ry="5" fill="#9A8E92"/>`;
  const shadow = `<ellipse cx="0" cy="12" rx="70" ry="11" fill="#000" opacity=".28"/>`;
  const burger = (() => {
    const { sx, sy, s } = at(20, 0.05);
    return `<g transform="translate(${sx.toFixed(1)} ${sy.toFixed(1)}) scale(${s.toFixed(3)})">${shadow}
      <g opacity=".55" stroke="#FFF6EA" stroke-width="4" stroke-linecap="round"><line x1="-96" y1="-34" x2="-150" y2="-30"/><line x1="-92" y1="-14" x2="-170" y2="-10"/><line x1="-90" y1="-52" x2="-130" y2="-50"/></g>
      ${wheels(46)}
      <path d="M-62 -6 h124 a8 8 0 0 1 0 14 h-124 a8 8 0 0 1 0 -14 z" fill="#E9A64C"/>
      <rect x="-64" y="-20" width="128" height="16" rx="8" fill="#6B3420"/>
      <path d="M-66 -22 l10 8 l10 -8 l10 8 l10 -8 l10 8 l10 -8 l10 8 l10 -8 l10 8 l10 -8 l10 8 l10 -8 l6 4 v-6 h-132 z" fill="#F5C518"/>
      <rect x="-68" y="-30" width="136" height="9" rx="4.5" fill="#5FA54A"/>
      <path d="M-62 -30 a62 44 0 0 1 124 0 z" fill="#F2A541"/>
      ${[[-34, -52], [-12, -62], [12, -60], [34, -50], [0, -46], [-22, -40], [24, -40]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="4" ry="2.4" fill="#FFF1D0" transform="rotate(${x / 2} ${x} ${y})"/>`).join('')}
      <circle cx="0" cy="-84" r="13" fill="#FFF6EA"/><path d="M-13 -86 a13 13 0 0 1 26 0 z" fill="#E23D3D"/><rect x="-8" y="-88" width="16" height="5" rx="2.5" fill="#2A1A1E" opacity=".75"/>
      <text x="44" y="-38" font-family="Arial Black, Impact, sans-serif" font-size="20" fill="#C8323B">1</text>
    </g>`;
  })();
  const hotdog = (() => {
    const { sx, sy, s } = at(38, -0.05);
    return `<g transform="translate(${sx.toFixed(1)} ${sy.toFixed(1)}) scale(${s.toFixed(3)})">${shadow}${wheels(48)}
      <rect x="-74" y="-30" width="148" height="34" rx="17" fill="#E9B26A"/>
      <rect x="-80" y="-44" width="160" height="22" rx="11" fill="#C9583A"/>
      <path d="M-66 -40 q11 -10 22 0 q11 10 22 0 q11 -10 22 0 q11 10 22 0 q11 -10 22 0 q11 10 22 0" stroke="#F5C518" stroke-width="6" fill="none" stroke-linecap="round"/>
      <circle cx="0" cy="-60" r="12" fill="#FFF6EA"/><path d="M-12 -62 a12 12 0 0 1 24 0 z" fill="#3E5C76"/>
    </g>`;
  })();
  const donut = (() => {
    const { sx, sy, s } = at(52, 0.1);
    return `<g transform="translate(${sx.toFixed(1)} ${sy.toFixed(1)}) scale(${s.toFixed(3)})">${shadow}${wheels(42)}
      <ellipse cx="0" cy="-22" rx="62" ry="30" fill="#E9A64C"/><ellipse cx="0" cy="-26" rx="58" ry="25" fill="#F49AC1"/><ellipse cx="0" cy="-26" rx="18" ry="8" fill="#3B3238"/>
      ${[[-34, -30, '#FFF6EA'], [28, -36, '#7FD4FF'], [-10, -42, '#F5C518'], [36, -20, '#5FA54A'], [-40, -18, '#7FD4FF']].map(([x, y, c]) => `<rect x="${x}" y="${y}" width="9" height="3" rx="1.5" fill="${c}"/>`).join('')}
    </g>`;
  })();

  // table-side scenery: a giant ketchup and mustard bottle, a fries cup
  const prop = (x: number, z: number, body: string) => {
    const [sx, sy] = P(x, z);
    return `<g transform="translate(${sx.toFixed(1)} ${sy.toFixed(1)}) scale(${(F / z / 150).toFixed(3)})"><ellipse cx="0" cy="4" rx="44" ry="9" fill="#000" opacity=".22"/>${body}</g>`;
  };
  const bottle = (c: string, cap: string, label: string) =>
    `<path d="M-32 0 v-120 q0 -26 20 -36 v-26 h24 v26 q20 10 20 36 v120 z" fill="${c}"/><rect x="-8" y="-206" width="16" height="26" rx="5" fill="${cap}"/><rect x="-32" y="-96" width="64" height="44" fill="#FFF6EA" opacity=".92"/><text x="0" y="-67" text-anchor="middle" font-family="Arial Black, Impact, sans-serif" font-size="10" fill="${c}">${label}</text><rect x="-24" y="-150" width="8" height="140" rx="4" fill="#fff" opacity=".22"/>`;
  const fries = `${[-22, -12, -2, 8, 18, 26, -28].map((x, i) => `<rect x="${x}" y="${-108 - (i % 3) * 14}" width="9" height="70" rx="3" fill="#F5C518" transform="rotate(${(x / 4).toFixed(1)} ${x} -40)"/>`).join('')}<path d="M-40 -60 h80 l-10 60 h-60 z" fill="#E23D3D"/><path d="M-20 -60 a20 14 0 0 0 40 0" fill="#FFF6EA"/>`;
  const props = prop(-3.1, 5.6, bottle('#D7263D', '#FFF6EA', 'KETCHUP')) + prop(-2.2, 6.4, bottle('#F2B91C', '#D7263D', 'MUSTARD')) + prop(3.3, 4.8, fries);

  const [lx, ly] = P(-4.5, FAR);
  const [rx] = P(4.5, FAR);
  const rays = Array.from({ length: 14 }, (_, i) => {
    const a0 = Math.PI + (i * Math.PI) / 14;
    const a1 = a0 + Math.PI / 28;
    return `<path d="M320 ${HZ + 40} L${(320 + Math.cos(a0) * 700).toFixed(0)} ${(HZ + 40 + Math.sin(a0) * 700).toFixed(0)} L${(320 + Math.cos(a1) * 700).toFixed(0)} ${(HZ + 40 + Math.sin(a1) * 700).toFixed(0)} Z" fill="#FFE3A8" opacity=".13"/>`;
  }).join('');

  return frame(
    'ff',
    ['#FF9F5A', '#C8323B'],
    `
  ${rays}
  <circle cx="320" cy="${HZ + 40}" r="120" fill="#FFD9A0" opacity=".35" filter="url(#ff-soft)"/>
  <rect x="0" y="${(ly - 14).toFixed(0)}" width="${W}" height="${H}" fill="#2A1A1E" opacity=".35"/>
  <path d="M${lx.toFixed(1)} ${ly.toFixed(1)} L${rx.toFixed(1)} ${ly.toFixed(1)} L${W + 400} ${H + 200} L-400 ${H + 200} Z" fill="#D9384A"/>
  ${cloth}
  <rect x="${(lx - 4).toFixed(1)}" y="${(ly - 6).toFixed(1)}" width="${(rx - lx + 8).toFixed(1)}" height="7" rx="3.5" fill="#E8E1DA"/>
  ${props}
  ${road}${kerbs}${dashes}${start}
  ${donut}${hotdog}${burger}
  <g transform="translate(34 74) rotate(-5)">
    <text x="4" y="6" font-family="Arial Black, Impact, sans-serif" font-size="50" fill="#2A1A1E">FOOD FIGHT</text>
    <text x="0" y="0" font-family="Arial Black, Impact, sans-serif" font-size="50" fill="#FFD166" stroke="#2A1A1E" stroke-width="3" paint-order="stroke">FOOD FIGHT</text>
    <g transform="translate(0 18)">
      <rect x="0" y="0" width="236" height="34" rx="4" fill="#2A1A1E"/>
      ${Array.from({ length: 4 }, (_, i) => `<rect x="${4 + (i % 2) * 8}" y="${4 + Math.floor(i / 2) * 13}" width="8" height="13" fill="#FFF6EA"/><rect x="${216 + (i % 2) * 8}" y="${4 + Math.floor(i / 2) * 13}" width="8" height="13" fill="#FFF6EA"/>`).join('')}
      <text x="118" y="25" text-anchor="middle" font-family="DM Sans, sans-serif" font-weight="800" font-size="19" letter-spacing="6" fill="#FFF6EA">GRAND PRIX</text>
    </g>
  </g>`,
    'Food Fight Grand Prix',
  );
}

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

  foodfight: foodFight,

  wheretogonext: () =>
    frame(
      'wg',
      ['#FFE8D1', '#F9C6A8'],
      `
  <circle cx="470" cy="120" r="150" fill="#FFF3E2" opacity=".7" filter="url(#wg-soft)"/>
  <g transform="translate(300 40)">
    <rect width="306" height="300" rx="22" fill="#F4F1EA"/>
    <g stroke="#E3DCCB" stroke-width="2">${[1, 2, 3, 4, 5].map((i) => `<line x1="0" y1="${i * 50}" x2="306" y2="${i * 50}"/><line x1="${i * 51}" y1="0" x2="${i * 51}" y2="300"/>`).join('')}</g>
    <path d="M0 210 C 60 180, 90 250, 160 228 S 260 150, 306 170 L306 278 Q306 300 284 300 L22 300 Q0 300 0 278 Z" fill="#BFE3E8"/>
    <path d="M40 0 C 70 60, 40 120, 96 160 S 190 200, 230 300" stroke="#FFFFFF" stroke-width="9" fill="none" opacity=".9"/>
    <path d="M58 70 C 110 40, 150 120, 200 96 S 240 190, 180 236" stroke="#E0673F" stroke-width="4" fill="none" stroke-dasharray="3 10" stroke-linecap="round"/>
    ${[
      [58, 70, '#E0673F', '1'],
      [200, 96, '#F2A541', '2'],
      [180, 236, '#5B8DEF', '3'],
    ]
      .map(
        ([x, y, c, n]) =>
          `<g transform="translate(${x} ${y})"><path d="M0 0 C -16 -20, -16 -42, 0 -42 C 16 -42, 16 -20, 0 0 Z" fill="${c}"/><circle cx="0" cy="-28" r="8" fill="#FFF"/><text x="0" y="-24" text-anchor="middle" font-family="DM Sans, sans-serif" font-weight="800" font-size="11" fill="${c}">${n}</text></g>`,
      )
      .join('')}
  </g>
  ${(
    [
      ['Day 1', [['Museum', '#E0673F'], ['Ramen', '#F2A541']]],
      ['Day 2', [['Old town', '#5B8DEF'], ['Sunset', '#E0673F'], ['Night market', '#F2A541']]],
    ] as [string, string[][]][]
  )
    .map(
      ([d, cards], i) =>
        `<g transform="translate(${34 + i * 128} 150)"><rect width="116" height="196" rx="14" fill="#FFFFFF" opacity=".75"/><text x="14" y="26" font-family="DM Sans, sans-serif" font-weight="800" font-size="14" fill="#7A3E2A">${d}</text>${cards
          .map(
            ([t, c], j) =>
              `<g transform="translate(10 ${40 + j * 48})"><rect width="96" height="38" rx="9" fill="#FFF"/><rect width="5" height="38" rx="2.5" fill="${c}"/><text x="14" y="24" font-family="DM Sans, sans-serif" font-weight="600" font-size="12" fill="#4A2E24">${t}</text></g>`,
          )
          .join('')}</g>`,
    )
    .join('')}
  <g font-family="Georgia, serif" font-style="italic" font-weight="400" font-size="34" fill="#7A3E2A"><text x="34" y="70">where to</text><text x="34" y="108">go next?</text></g>
  <g transform="translate(236 70) rotate(-14)"><path d="M0 0 L40 10 L0 20 L8 10 Z" fill="#E0673F"/></g>`,
      'WhereToGoNext',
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
