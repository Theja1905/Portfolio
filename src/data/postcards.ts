/* Little painted postcards for the travel scrapbook: one landmark scene per country, drawn as SVG in warm vintage tones.
   Swap any of them for a real photo by passing an image URL to <Polaroid src=...> instead. */

const W = 320;
const H = 220;

const card = (id: string, sky: [string, string], body: string) => `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
  <defs>
    <linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient>
    <filter id="${id}g"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="4"/><feColorMatrix values="0 0 0 0 .45  0 0 0 0 .33  0 0 0 0 .2  0 0 0 .14 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>
    <radialGradient id="${id}v" cx=".5" cy=".45" r=".75"><stop offset=".55" stop-color="#3a2414" stop-opacity="0"/><stop offset="1" stop-color="#3a2414" stop-opacity=".35"/></radialGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#${id}s)"/>
  ${body}
  <rect width="${W}" height="${H}" fill="url(#${id}v)"/>
  <rect width="${W}" height="${H}" filter="url(#${id}g)"/>
</svg>`;

const sun = (x: number, y: number, r: number, c: string) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" opacity=".85"/>`;
const water = (y: number, c: string, glint = "#fff3d6") =>
  `<rect y="${y}" width="${W}" height="${H - y}" fill="${c}"/>` +
  Array.from(
    { length: 7 },
    (_, i) =>
      `<rect x="${30 + i * 41}" y="${y + 10 + (i % 3) * 12}" width="${18 + (i % 2) * 14}" height="2" rx="1" fill="${glint}" opacity=".45"/>`,
  ).join("");

const ART: Record<string, () => string> = {
  // Marina Bay: three towers with the skypark, supertrees, calm bay at dusk
  SG: () =>
    card(
      "sg",
      ["#F4B58A", "#FBE3C2"],
      `
  ${sun(236, 70, 26, "#FFE1A8")}
  <g fill="#5E6A86">${[96, 128, 160].map((x) => `<path d="M${x} 150 L${x + 4} 82 L${x + 18} 82 L${x + 20} 150 Z"/>`).join("")}
    <path d="M86 80 Q132 70 190 76 L190 83 Q132 78 86 86 Z"/></g>
  <g fill="#4F6B58">${[224, 252, 280].map((x, i) => `<path d="M${x} 150 L${x + 3} ${112 - i * 6} L${x + 6} 150 Z"/><ellipse cx="${x + 3}" cy="${110 - i * 6}" rx="13" ry="6"/>`).join("")}</g>
  <path d="M0 146 Q80 140 160 146 T320 146 V152 H0 Z" fill="#3F4B62"/>
  ${water(150, "#7D9CB0")}`,
    ),
  // Petronas-style twin towers over the city
  MY: () =>
    card(
      "my",
      ["#9DB7C9", "#F2E3C8"],
      `
  ${sun(70, 60, 20, "#FFF0C8")}
  <g fill="#8C97A6">${[22, 50, 236, 270].map((x, i) => `<rect x="${x}" y="${120 - (i % 2) * 20}" width="26" height="${90 + (i % 2) * 20}"/>`).join("")}</g>
  <g fill="#5C6676">${[128, 176].map((x) => `<path d="M${x} 210 V96 l4 -10 h12 l4 10 V210 Z M${x + 10} 86 V50 l2 -8 l2 8 V86 Z"/>`).join("")}<rect x="148" y="120" width="32" height="5"/></g>
  <rect y="204" width="${W}" height="16" fill="#6C5B4A"/>`,
    ),
  // Phuket: palms, a long-tail boat and a turquoise bay
  TH: () =>
    card(
      "th",
      ["#8FC6CF", "#F6E6C4"],
      `
  ${sun(250, 56, 22, "#FFF2C6")}
  <path d="M0 120 Q60 96 120 116 T240 110 T320 118 V130 H0 Z" fill="#6E8D6A"/>
  ${water(128, "#5FB0B4")}
  <path d="M0 176 Q160 160 320 178 V220 H0 Z" fill="#EBD3A3"/>
  <g stroke="#6B4A2E" stroke-width="5" fill="none" stroke-linecap="round"><path d="M46 200 Q54 150 40 112"/><path d="M92 204 Q94 160 112 124"/></g>
  <g fill="#4E7A4A">${[
    [40, 112],
    [112, 124],
  ]
    .map(([x, y]) =>
      [-60, -20, 20, 60, 120, 160]
        .map(
          (a) =>
            `<ellipse cx="${x}" cy="${y}" rx="24" ry="6" transform="rotate(${a} ${x} ${y}) translate(16 0)"/>`,
        )
        .join(""),
    )
    .join("")}</g>
  <path d="M188 150 h70 l10 -8 h-6 l-8 6 h-66 z" fill="#8B4B34"/><rect x="214" y="132" width="2" height="18" fill="#6B4A2E"/>`,
    ),
  // the Great Wall winding over green hills
  CN: () =>
    card(
      "cn",
      ["#C9D8C2", "#F3E6CA"],
      `
  ${sun(70, 56, 18, "#FFEFC4")}
  <path d="M0 110 L60 70 L110 100 L170 60 L230 96 L280 66 L320 86 V220 H0 Z" fill="#9FB08F"/>
  <path d="M0 150 L70 110 L140 140 L210 100 L320 130 V220 H0 Z" fill="#7E9570"/>
  <path d="M-4 190 L60 150 L110 166 L170 124 L230 140 L330 104" stroke="#C8A77C" stroke-width="12" fill="none" stroke-linejoin="round"/>
  <path d="M-4 184 L60 144 L110 160 L170 118 L230 134 L330 98" stroke="#E4CBA0" stroke-width="3" stroke-dasharray="6 5" fill="none"/>
  ${[
    [60, 140],
    [170, 114],
    [262, 118],
  ]
    .map(
      ([x, y]) =>
        `<rect x="${x - 9}" y="${y - 16}" width="18" height="18" fill="#B08E63"/><path d="M${x - 12} ${y - 16} h24 l-4 -6 h-16 z" fill="#8A6A45"/>`,
    )
    .join("")}`,
    ),
  // Sydney: opera-house sails and the harbour bridge
  AU: () =>
    card(
      "au",
      ["#F3C29A", "#FBEAD0"],
      `
  ${sun(80, 64, 24, "#FFE5B0")}
  <path d="M170 140 Q245 40 320 140" stroke="#6E6258" stroke-width="7" fill="none"/>
  <path d="M170 140 H320" stroke="#6E6258" stroke-width="5"/>
  ${Array.from({ length: 8 }, (_, i) => `<line x1="${185 + i * 17}" y1="140" x2="${185 + i * 17}" y2="${140 - Math.sin(((i + 1) / 9) * Math.PI) * 78}" stroke="#6E6258" stroke-width="2"/>`).join("")}
  <g fill="#FBF6EC" stroke="#B7A48B" stroke-width="1.5">
    <path d="M40 150 Q62 96 92 150 Z"/><path d="M70 150 Q98 86 128 150 Z"/><path d="M104 150 Q128 100 152 150 Z"/></g>
  <rect x="30" y="148" width="130" height="8" fill="#C9B59A"/>
  ${water(156, "#6F9DB4")}`,
    ),
  // Paris: the Eiffel Tower at golden hour
  FR: () =>
    card(
      "fr",
      ["#F2B99A", "#FAE6CC"],
      `
  ${sun(240, 80, 30, "#FFE2AE")}
  <g fill="#B79A86">${[10, 40, 250, 284].map((x, i) => `<rect x="${x}" y="${150 - (i % 2) * 12}" width="30" height="${70 + (i % 2) * 12}"/>`).join("")}</g>
  <g fill="#5A4636">
    <path d="M160 24 L166 24 L172 92 L186 150 L198 204 L182 204 Q163 160 144 204 L128 204 L140 150 L154 92 Z"/>
    <rect x="146" y="90" width="34" height="5"/><rect x="136" y="148" width="54" height="6"/></g>
  <path d="M148 204 Q163 168 178 204" fill="url(#frs)"/>
  <rect y="204" width="${W}" height="16" fill="#8C6F55"/>`,
    ),
  // London: Big Ben and the river
  GB: () =>
    card(
      "gb",
      ["#B9C6CF", "#EFE4D0"],
      `
  <g fill="#A9A092">${[0, 200, 250].map((x, i) => `<rect x="${x}" y="${120 + i * 6}" width="${i ? 46 : 110}" height="80"/>`).join("")}</g>
  <g fill="#7D6A55">
    <rect x="128" y="58" width="32" height="146"/><path d="M124 58 L144 18 L164 58 Z"/><rect x="141" y="6" width="6" height="14"/></g>
  <circle cx="144" cy="80" r="10" fill="#F4E8CC" stroke="#5D4B39" stroke-width="2"/><path d="M144 80 V73 M144 80 h5" stroke="#5D4B39" stroke-width="1.5"/>
  ${water(196, "#8498A4")}`,
    ),
  // Munich: the Frauenkirche's twin domes with the Alps behind
  DE: () =>
    card(
      "de",
      ["#A9C3D6", "#F4E7CF"],
      `
  <path d="M0 120 L50 80 L90 104 L140 64 L190 100 L240 70 L290 96 L320 84 V140 H0 Z" fill="#D7E0E6"/>
  <path d="M40 90 L50 80 L62 88 Z M130 72 L140 64 L152 74 Z M232 76 L240 70 L250 78 Z" fill="#FFFFFF"/>
  <g fill="#B4553F">${[112, 172].map((x) => `<rect x="${x}" y="70" width="36" height="140"/>`).join("")}</g>
  <g fill="#5E7A5A">${[130, 190].map((x) => `<path d="M${x - 18} 72 Q${x - 18} 40 ${x} 36 Q${x + 18} 40 ${x + 18} 72 Z"/><rect x="${x - 2}" y="22" width="4" height="16"/>`).join("")}</g>
  <rect x="148" y="120" width="24" height="90" fill="#A24A36"/>
  <g fill="#E8D1B0">${[0, 1, 2].map((i) => `<rect x="${120 + i * 0}" y="${96 + i * 30}" width="6" height="14" rx="3"/><rect x="${180}" y="${96 + i * 30}" width="6" height="14" rx="3"/>`).join("")}</g>
  <rect y="206" width="${W}" height="14" fill="#8A6F55"/>`,
    ),
  // Salzburg / Innsbruck: a fortress on the hill under snowy peaks
  AT: () =>
    card(
      "at",
      ["#B6CCDA", "#F3E6CF"],
      `
  <path d="M0 130 L70 50 L120 100 L180 36 L250 104 L300 64 L320 80 V220 H0 Z" fill="#C5D2DC"/>
  <path d="M56 66 L70 50 L86 68 Z M164 54 L180 36 L198 56 Z M288 76 L300 64 L312 76 Z" fill="#FFFFFF"/>
  <path d="M0 170 Q90 120 180 150 T320 160 V220 H0 Z" fill="#7E9A6E"/>
  <g fill="#EADCC2" stroke="#9E8A6A" stroke-width="1.5"><rect x="110" y="112" width="90" height="34"/><rect x="142" y="92" width="24" height="26"/></g>
  <path d="M138 92 L154 78 L170 92 Z" fill="#8B5B3E"/>
  <path d="M0 196 Q160 180 320 198 V220 H0 Z" fill="#5E7A52"/>`,
    ),
  // Kerala: a houseboat gliding through palm-lined backwaters
  IN: () =>
    card(
      "in",
      ["#F0C38E", "#F8E8C6"],
      `
  ${sun(240, 64, 24, "#FFE3A6")}
  <path d="M0 132 Q160 120 320 134 V140 H0 Z" fill="#5E7A4A"/>
  ${water(138, "#8FAE9A")}
  <g stroke="#6B4A2E" stroke-width="4" fill="none" stroke-linecap="round">${[30, 70, 280].map((x, i) => `<path d="M${x} 136 Q${x + 6} 100 ${x - 4 + i * 6} 74"/>`).join("")}</g>
  <g fill="#4F7A45">${[26, 72, 282].map((x) => [-50, -10, 30, 70, 130, 170].map((a) => `<ellipse cx="${x}" cy="76" rx="22" ry="5" transform="rotate(${a} ${x} 76) translate(14 0)"/>`).join("")).join("")}</g>
  <path d="M112 170 Q160 184 222 170 L214 160 H120 Z" fill="#6B4527"/>
  <path d="M122 160 Q168 130 212 160 Z" fill="#C9A36A" stroke="#8A6A3C" stroke-width="1.5"/>`,
    ),
};

const cache = new Map<string, string>();
/** data: URL of the postcard painting for a country code (e.g. 'SG') */
export function postcardUrl(code: string): string {
  let url = cache.get(code);
  if (!url) {
    url =
      "data:image/svg+xml;charset=utf-8," +
      encodeURIComponent((ART[code] ?? ART.SG)().trim());
    cache.set(code, url);
  }
  return url;
}
