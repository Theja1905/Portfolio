/* Everything written on the site lives here, so updating the portfolio never means touching the 3D code. */

export type SectionKey = 'about' | 'projects' | 'journey' | 'skills' | 'contact';

export const profile = {
  name: 'Thejeswari',
  short: 'Theja',
  email: 'theja1905@gmail.com',
  linkedin: 'https://www.linkedin.com/in/thejeswari',
  github: 'https://github.com/Theja1905',
  tagline:
    'Year 3 Information Systems at NUS, currently in Munich with NUS Overseas Colleges: Founder\u2019s Associate at Agentix and entrepreneurship at TUM.',
};

export type CoverId = 'trace' | 'foodfight' | 'xrpay' | 'fridgemate' | 'lumi' | 'auroramart' | 'gymsync' | 'beijing';

export interface Project {
  id: CoverId;
  title: string;
  event: string;
  when: string;
  award?: string;
  isNew?: boolean;
  blurb: string;
  stack: string[];
  links: { label: string; href: string; primary?: boolean }[];
}

export const projects: Project[] = [
  {
    id: 'trace',
    title: 'TRACE',
    event: 'START Hack Munich \u00b7 revel8 challenge',
    when: 'Nov 2026',
    award: '\u{1F948} 2nd of 14 teams',
    isNew: true,
    blurb:
      'An autonomous agent for security-awareness training. It researches a target from public sources, picks the most relevant story, then runs phone calls and emails with the person\u2019s AI twin inside revel8\u2019s simulation, adapting to every reaction. Every decision is logged and can be replayed turn by turn.',
    stack: ['Python', 'LLM agents', 'OSINT', 'Tavily \u00b7 Serper', 'DeepSeek \u00b7 Qwen'],
    links: [
      { label: 'Code', href: 'https://github.com/nrysho/trace-social-engineering-agent', primary: true },
      { label: 'The story', href: 'https://www.linkedin.com/feed/update/urn:li:activity:7538522496296439808/' },
    ],
  },
  {
    id: 'foodfight',
    title: 'Food Fight Grand Prix',
    event: 'Game Jam Munich',
    when: '15 Nov 2026',
    isNew: true,
    blurb:
      'A tiny 3D racer that plays right in the browser: a winding track laid across a retro diner tabletop. Built at the jam with Rosebud AI.',
    stack: ['Rosebud AI', 'Browser 3D', 'Game design'],
    links: [{ label: 'Play it', href: 'https://rosebud.ai/play/food-fight-grand-prix-8', primary: true }],
  },
  {
    id: 'xrpay',
    title: 'XRpay',
    event: 'NUS Fintech Summit',
    when: 'Jan 2026',
    blurb:
      'A blockchain-based allowance app on the XRP Ledger. Parents securely issue, control and track student allowances in real time using an RLUSD stablecoin, trustline-based permissions and on-chain verification, with separate parent and student apps built in React Native.',
    stack: ['XRPL Testnet', 'xrpl.js', 'React Native', 'Expo', 'JavaScript'],
    links: [
      { label: 'Demo', href: 'https://youtu.be/rEVj-B2qf2o', primary: true },
      { label: 'Code', href: 'https://github.com/jj55j7/xrpay' },
    ],
  },
  {
    id: 'fridgemate',
    title: 'FridgeMate',
    event: 'Cursor Hackathon',
    when: 'Oct 2025',
    blurb:
      'Match with people based on what\u2019s in your fridge. AI food recognition reads a photo of your leftovers and pairs you with someone whose fridge completes the meal, with Firebase auth and real-time chat.',
    stack: ['React Native', 'Firebase', 'OpenAI', 'Grok'],
    links: [
      { label: 'Demo', href: 'https://www.youtube.com/shorts/miNZkhMt2zg', primary: true },
      { label: 'Code', href: 'https://github.com/jj55j7/fridge-mate' },
    ],
  },
  {
    id: 'lumi',
    title: 'Lumi',
    event: 'TikTok TechJam',
    when: 'Aug 2025',
    blurb:
      'A mindful AI companion. I owned the end-to-end user flow; the app runs on a Lynx + React frontend with Gemini behind a secure Express backend.',
    stack: ['React', 'Lynx', 'Express', 'Gemini'],
    links: [
      { label: 'Try it', href: 'https://lumi-chat-two.vercel.app', primary: true },
      { label: 'Demo', href: 'https://www.youtube.com/shorts/wr7nr1IIERs' },
      { label: 'Code', href: 'https://github.com/chyemavis/LumiChat' },
    ],
  },
  {
    id: 'auroramart',
    title: 'AuroraMart',
    event: 'Course project',
    when: 'Oct 2025',
    blurb:
      'A Django e-commerce platform for groceries, with a storefront and an admin panel, custom data management commands, and pretrained machine-learning models wired in to give data-driven insights on products and customers.',
    stack: ['Django', 'Python', 'ML model integration', 'HTML \u00b7 CSS'],
    links: [
      { label: 'Demo', href: 'https://www.youtube.com/watch?v=17Ys4CtcBHo', primary: true },
      { label: 'Code', href: 'https://github.com/chyemavis/auroramart' },
    ],
  },
  {
    id: 'gymsync',
    title: 'GymSync',
    event: 'Tested with real users',
    when: 'May 2025',
    blurb:
      'A fitness app that helps gym-goers stay consistent, with personalised workout templates, workout logging and progress dashboards. I ran user testing and iterated on features to match what real users needed, combining the build with product thinking.',
    stack: ['React Native', 'React', 'Firebase', 'Firestore', 'Expo'],
    links: [
      { label: 'Demo', href: 'https://drive.google.com/file/d/1vrFfcyfNznN-wUkCRsHiTBNy_AigXYuU/view', primary: true },
      { label: 'Code', href: 'https://github.com/Theja1905/GymSync' },
    ],
  },
  {
    id: 'beijing',
    title: 'Beijing Property Analysis',
    event: 'Data storytelling',
    when: '',
    blurb:
      'Beijing housing prices from 2002 to 2018, visualised in Tableau and turned into an investment thesis on high-potential districts.',
    stack: ['Tableau', 'Excel', 'Data cleaning'],
    links: [
      {
        label: 'Slides',
        href: 'https://docs.google.com/presentation/d/1l92kRC_Ae4rGx20FDAAgKuQOHAy2SBSbByJTGB72I2w/edit',
        primary: true,
      },
    ],
  },
];

export type ChapterKind = 'work' | 'study';

export interface Chapter {
  n: string;
  kind: ChapterKind;
  when: string;
  title: string;
  org: string;
  now?: boolean;
  points: string[];
}

/* newest first */
export const chapters: Chapter[] = [
  {
    n: 'VIII',
    kind: 'work',
    when: 'Aug 2026 \u2013 Jul 2027',
    title: 'Founder\u2019s Associate',
    org: 'Agentix \u00b7 Munich',
    now: true,
    points: [
      'Working directly with the founders of an AI-agent startup across product, customers and operations',
      'Full-time role as part of NUS Overseas Colleges Munich',
    ],
  },
  {
    n: 'VII',
    kind: 'study',
    when: '2026 \u2013 2027',
    title: 'NUS Overseas Colleges (NOC) Munich',
    org: 'Entrepreneurship at TUM \u00b7 Technical University of Munich',
    now: true,
    points: [
      'A year in Munich\u2019s startup scene: working at a startup while studying entrepreneurship at TUM',
      'Hackathon season: 2nd place at START Hack Munich, and a game at Game Jam Munich',
    ],
  },
  {
    n: 'VI',
    kind: 'work',
    when: 'Jul \u2013 Dec 2025',
    title: 'Product Manager Intern',
    org: 'Horizon Labs \u00b7 Australian AI startup in proactive healthcare',
    points: [
      'Led end-to-end product development in a fast-paced startup, turning the product vision into actionable PRDs and roadmaps',
      'Audited competitors and identified 12 critical feature gaps and new market opportunities',
      'Worked cross-functionally with engineers and designers to streamline delivery and ship features under tight timelines',
    ],
  },
  {
    n: 'V',
    kind: 'study',
    when: '2024 \u2013 2028',
    title: 'B. Information Systems (Hons) \u00b7 Year 3',
    org: 'National University of Singapore \u00b7 Aug 2024 \u2013 May 2028',
    now: true,
    points: [
      'Head of Partnerships, NUS Product Club (AY25/26)',
      'Partnerships Executive, NUS Product Club (AY24/25)',
      'Hackathons along the way: NUS Fintech Summit, Cursor Hackathon and TikTok TechJam',
    ],
  },
  {
    n: 'IV',
    kind: 'work',
    when: 'Feb \u2013 Apr 2024',
    title: 'Income Tax Advisor \u00b7 Call Centre',
    org: 'Inland Revenue Authority of Singapore',
    points: [
      'Guided 200+ taxpayers a day through complex income tax matters and filing processes',
      'Quickly learned complex regulatory frameworks and tax systems to give accurate, compliant advice',
      'Resolved enquiries promptly and worked with internal departments for seamless support',
    ],
  },
  {
    n: 'III',
    kind: 'work',
    when: 'Jan 2022 \u2013 Dec 2023',
    title: 'Job shadowing & volunteering',
    org: 'National Cancer Centre Singapore \u00b7 Alexandra Hospital \u00b7 National Healthcare Group \u00b7 Singapore Cancer Centre \u00b7 National Kidney Foundation',
    points: [
      'Shadowed doctors during patient consultations, learning how hospitals run and how clinical decisions are made',
      'Saw patient care workflows up close, and the challenges patients and providers face every day',
      'Volunteered hands-on, supporting patients and staff to improve the care experience',
    ],
  },
  {
    n: 'II',
    kind: 'study',
    when: '2022 \u2013 2023',
    title: 'Victoria Junior College',
    org: 'A Levels \u00b7 85 RP \u00b7 Biology, Chemistry, Mathematics, Economics',
    points: [
      'Bronze, Singapore Mathematics Olympiad 2022',
      'Science Research Programme, and competed at the Singapore Science and Engineering Fair 2022',
      'Medical Society member',
    ],
  },
];

export const skills: Record<string, string[]> = {
  'Product': ['Roadmapping', 'PRDs', 'User research & testing', 'Agile / Scrum', 'Competitor analysis', 'MVPs', 'Stakeholder comms', 'Pitching'],
  'Languages & frameworks': ['React', 'React Native', 'TypeScript', 'JavaScript', 'Python', 'Django', 'Flask', 'Java', 'SQL', 'R', 'Tailwind CSS'],
  'AI & agents': ['LLM agents', 'Prompt design', 'OSINT pipelines', 'Gemini API', 'OpenAI API', 'Rosebud AI'],
  'Backend & cloud': ['Firebase', 'Firestore', 'Express.js', 'Git & GitHub'],
  'Web3': ['XRP Ledger', 'xrpl.js', 'Issued tokens & trustlines', 'On-chain payments'],
  'Data': ['Tableau', 'dplyr', 'R Markdown', 'Excel / Sheets'],
};

export const facts = [
  { big: 'NUS \u00b7 Year 3', small: 'Information Systems' },
  { big: 'NOC Munich', small: 'Agentix \u00b7 TUM' },
  { big: '\u{1F948} START Hack', small: '2nd of 14 teams' },
  { big: '4 hackathons', small: 'and a game jam' },
];

/* short lines used inside the 3D room (pinboard notes, notebook) */
export const roomText = {
  pinNotes: [
    ['NUS IS', 'Year 3 \u2726'],
    ['Founder\u2019s Assoc.', '@ Agentix'],
    ['NOC Munich', '+ TUM \u2726'],
    ['about me \u2192', '(click!)'],
  ],
  notebookLeft: ['React \u00b7 TypeScript', 'React Native \u00b7 Expo', 'Python \u00b7 Django', 'LLM agents \u00b7 OSINT', 'SQL \u00b7 R \u00b7 Java'],
  notebookRight: ['XRPL \u00b7 xrpl.js', 'Tableau \u00b7 dplyr', 'PRDs \u00b7 roadmaps', 'user research \u2661', 'shipping at 2am'],
};

export const sectionMeta: Record<SectionKey, { label: string; object: string }> = {
  about: { label: 'About me', object: 'the pinboard' },
  projects: { label: 'Projects', object: 'the monitor' },
  journey: { label: 'Journey', object: 'the bookshelf' },
  skills: { label: 'Skills', object: 'the notebook' },
  contact: { label: 'Contact', object: 'the letter' },
};
