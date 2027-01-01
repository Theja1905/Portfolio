import { useState, type CSSProperties, type ReactNode } from 'react';
import photo from '../assets/images/IMG_1101.jpg';
import cvPreview from '../assets/images/cv-preview.webp';
import { chapters, facts, profile, projects, skills, type ChapterKind, type SectionKey } from '../data/content';
import { coverUrl } from '../data/covers';

/* staggered entrance: each block animates in a little after the previous one */
const d = (i: number) => ({ '--d': `${0.12 + i * 0.06}s` }) as CSSProperties;

function Head({ kicker, children, lead }: { kicker: string; children: ReactNode; lead?: string }) {
  return (
    <>
      <p className="p-kicker reveal" style={d(0)}>
        {kicker}
      </p>
      <h2 className="p-title reveal" style={d(1)}>
        {children}
      </h2>
      {lead && (
        <p className="p-lead reveal" style={d(2)}>
          {lead}
        </p>
      )}
    </>
  );
}

export function About() {
  return (
    <>
      <Head kicker="pinned to the board">
        <span className="avatar">
          <img src={photo} alt={profile.name} />
        </span>
        <span>
          Hi, I&rsquo;m <em>{profile.short}.</em>
        </span>
      </Head>
      <p className="p-lead reveal" style={d(3)}>
        I&rsquo;m a Year 3 Information Systems student at the National University of Singapore, spending this year in
        Munich with <b>NUS Overseas Colleges</b>. I work full-time as a <b>Founder&rsquo;s Associate at Agentix</b>, an
        AI-agent startup, and study entrepreneurship at the <b>Technical University of Munich</b>.
      </p>
      <p className="p-lead reveal" style={d(4)}>
        I like the whole arc of a product: talking to users, writing the PRD, then building the thing at 2am during a
        hackathon. Before tech I spent time in hospitals and at the tax authority, so I care a lot about making
        complicated things feel simple.
      </p>
      <div className="facts reveal" style={d(5)}>
        {facts.map((f) => (
          <div className="fact" key={f.big}>
            <b>{f.big}</b>
            <span>{f.small}</span>
          </div>
        ))}
      </div>
    </>
  );
}

export function Projects() {
  return (
    <>
      <Head kicker="open on the monitor" lead="Hackathon builds, a game jam, class projects and side quests.">
        Things I&rsquo;ve <em>built</em>
      </Head>
      {projects.map((p, i) => (
        <article className="proj reveal" style={d(i + 3)} key={p.id}>
          <div className="proj-cover">
            <img src={coverUrl(p.id)} alt="" loading="lazy" />
            {p.isNew && <span className="badge">new</span>}
          </div>
          <div className="proj-body">
            <p className="tag">
              {p.event}
              {p.when && <span> &middot; {p.when}</span>}
            </p>
            <h3>{p.title}</h3>
            {p.award && <p className="award">{p.award}</p>}
            <p className="proj-blurb">{p.blurb}</p>
            <div className="chips">
              {p.stack.map((s) => (
                <span className="chip" key={s}>
                  {s}
                </span>
              ))}
            </div>
            <div className="links">
              {p.links.map((l) => (
                <a key={l.href} className={l.primary ? 'btn' : 'btn ghost'} href={l.href} target="_blank" rel="noopener">
                  {l.label} &#8599;
                </a>
              ))}
            </div>
          </div>
        </article>
      ))}
    </>
  );
}

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
const FILTERS: { key: ChapterKind; label: string }[] = [
  { key: 'work', label: 'Work' },
  { key: 'study', label: 'Education' },
];

export function Journey() {
  const [filter, setFilter] = useState<ChapterKind>('work');
  const list = chapters.filter((c) => c.kind === filter);
  return (
    <>
      <Head kicker="every book is a chapter">
        The <em>story</em> so far
      </Head>
      <div className="filters reveal" style={d(2)} role="tablist">
        {FILTERS.map((f) => (
          <button key={f.key} role="tab" aria-selected={filter === f.key} className={filter === f.key ? 'on' : ''} onClick={() => setFilter(f.key)}>
            {f.label}
          </button>
        ))}
      </div>
      <div className="chapters" key={filter}>
        {list.map((c, i) => (
          <div className="chapter reveal" style={d(i + 3)} key={c.title}>
            <span className="num">{ROMAN[list.length - 1 - i] ?? c.n}</span>
            <p className="when">
              {c.when}
              {c.now && <span className="now-pill">now</span>}
            </p>
            <h3>{c.title}</h3>
            <p className="org">{c.org}</p>
            <ul>
              {c.points.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </>
  );
}

export function Skills() {
  return (
    <>
      <Head kicker="scribbled in the notebook" lead="Tools I've used in projects, internships and coursework.">
        My <em>toolkit</em>
      </Head>
      {Object.entries(skills).map(([group, items], i) => (
        <div className="skillgroup reveal" style={d(i + 3)} key={group}>
          <h4>{group}</h4>
          <div className="chips">
            {items.map((s) => (
              <span className="chip" key={s}>
                {s}
              </span>
            ))}
          </div>
        </div>
      ))}
    </>
  );
}

export function Resume() {
  const pdf = '/Thejeswari_CV.pdf';
  return (
    <>
      <Head kicker="clipped to the desk" lead="Everything on one page: education, work, projects and skills. Updated January 2027.">
        My <em>resume</em>
      </Head>
      <div className="links reveal" style={d(3)}>
        <a className="btn" href={pdf} download="Thejeswari_CV.pdf">
          Download PDF &#8595;
        </a>
        <a className="btn ghost" href="/Thejeswari_CV.docx" download="Thejeswari_CV.docx">
          Word version &#8595;
        </a>
        <a className="btn ghost" href={pdf} target="_blank" rel="noopener">
          Open in new tab &#8599;
        </a>
      </div>
      <a className="cv-sheet reveal" style={d(4)} href={pdf} target="_blank" rel="noopener" aria-label="Open the resume PDF">
        <img src={cvPreview} alt="A preview of Thejeswari's one-page resume" loading="lazy" width={1310} height={1853} />
      </a>
    </>
  );
}

export function Contact() {
  const rows = [
    { label: 'Email', sub: profile.email, href: `mailto:${profile.email}` },
    { label: 'LinkedIn', sub: 'linkedin.com/in/thejeswari', href: profile.linkedin },
    { label: 'GitHub', sub: 'github.com/Theja1905', href: profile.github },
  ];
  return (
    <>
      <Head
        kicker="a letter, just for you"
        lead="I'm always up for new projects, roles and long chats about products. If you're in Munich, let's grab a coffee."
      >
        Let&rsquo;s <em>build</em> something.
      </Head>
      <div className="contact-list reveal" style={d(3)}>
        {rows.map((r) => (
          <a key={r.label} href={r.href} target={r.href.startsWith('http') ? '_blank' : undefined} rel="noopener">
            <span>
              {r.label}
              <small>{r.sub}</small>
            </span>
            &#8599;
          </a>
        ))}
      </div>
      <p className="foot reveal" style={d(4)}>
        &copy; {new Date().getFullYear()} {profile.name}
      </p>
    </>
  );
}

const ORDER: SectionKey[] = ['about', 'projects', 'journey', 'skills', 'resume', 'contact'];
const MAP: Record<SectionKey, () => ReactNode> = {
  about: () => <About />,
  projects: () => <Projects />,
  journey: () => <Journey />,
  skills: () => <Skills />,
  resume: () => <Resume />,
  contact: () => <Contact />,
};

/** every section on one scrolling page, for a quick read (and for browsers without WebGL) */
export function Everything() {
  return (
    <>
      {ORDER.map((k) => (
        <section className="all-section" key={k}>
          {MAP[k]()}
        </section>
      ))}
    </>
  );
}

export function SectionBody({ id }: { id: SectionKey | 'all' }) {
  return id === 'all' ? <Everything /> : <>{MAP[id]()}</>;
}
