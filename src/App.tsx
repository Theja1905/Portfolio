import { useCallback, useEffect, useRef, useState } from 'react';
import photo from './assets/images/IMG_1101.jpg';
import { profile, sectionMeta, type SectionKey } from './data/content';
import GlobeBook from './components/GlobeBook';
import { createRoom, type GlobeState, type HoverInfo, type QuestKey, type Room, type TimeOfDay, type Weather } from './room/engine';
import { SectionBody } from './components/Sections';

type Open = SectionKey | 'all' | null;

const SECTIONS = Object.keys(sectionMeta) as SectionKey[];
const QUESTS: Record<QuestKey, string> = {
  pet: 'Pet Mochi the cat',
  water: 'Water a plant',
  bloom: 'Make a plant bloom',
  weather: 'Change the weather',
  time: 'Watch a sunset or sunrise',
  radio: 'Turn on the radio',
  view: 'Look out the window',
  fairy: 'Change the fairy lights',
};
const QUEST_KEYS = Object.keys(QUESTS) as QuestKey[];

const read = (k: string) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
const write = (k: string, v: string) => {
  try {
    localStorage.setItem(k, v);
  } catch {
    /* private mode */
  }
};
const isSection = (k: string): k is SectionKey => (SECTIONS as string[]).includes(k);

export default function App() {
  const host = useRef<HTMLDivElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const room = useRef<Room | null>(null);

  const [ready, setReady] = useState(false);
  const [noGL, setNoGL] = useState(false);
  const [open, setOpen] = useState<Open>(null);
  const [hover, setHover] = useState<HoverInfo | null>(null);
  const [toast, setToast] = useState<{ msg: string; id: number; on: boolean }>({ msg: '', id: 0, on: false });
  const [time, setTime] = useState<TimeOfDay>(read('room-time') === 'night' ? 'night' : 'golden');
  const [weather, setWeather] = useState<Weather>(() => {
    const w = read('room-weather');
    return w === 'rain' || w === 'snow' ? w : 'clear';
  });
  const [sound, setSound] = useState(false);
  const [quests, setQuests] = useState<QuestKey[]>(() => {
    try {
      return (JSON.parse(read('room-quests') || '[]') as string[]).filter((q): q is QuestKey => q in QUESTS);
    } catch {
      return [];
    }
  });
  const [questsOpen, setQuestsOpen] = useState(false);
  /* the section menu starts as a small pill and opens on hover / click; the hints fade once you start exploring */
  const [menuOpen, setMenuOpen] = useState(false);
  const [explored, setExplored] = useState(false);
  /* what the panel shows: kept after closing so the content doesn't vanish mid-slide */
  const [shown, setShown] = useState<Exclude<Open, null> | null>(null);
  const [intro, setIntro] = useState(true);
  const [globe, setGlobe] = useState<GlobeState>({ open: false, sel: null, place: null });
  useEffect(() => {
    if (open) setShown(open);
  }, [open]);
  useEffect(() => {
    if (!ready) return;
    const t = setTimeout(() => setIntro(false), 2600);
    return () => clearTimeout(t);
  }, [ready]);

  const showToast = useCallback((msg: string) => setToast({ msg, id: Date.now(), on: true }), []);

  const openSection = useCallback((key: Exclude<Open, null>) => {
    setOpen(key);
    if (key === 'all') room.current?.unfocus();
    else room.current?.focus(key);
    history.replaceState(null, '', '#' + key);
    panelRef.current?.scrollTo({ top: 0 });
  }, []);

  const closePanel = useCallback(() => {
    setOpen(null);
    room.current?.unfocus();
    history.replaceState(null, '', location.pathname + location.search);
  }, []);

  /* build the 3D room once */
  useEffect(() => {
    const canvas = document.createElement('canvas');
    canvas.className = 'scene';
    canvas.setAttribute('aria-label', 'An interactive 3D study room. Use the menu to open each section.');
    host.current?.appendChild(canvas);
    let cancelled = false;
    let instance: Room | null = null;

    createRoom(canvas, {
      photoUrl: photo,
      initial: { time: read('room-time'), weather: read('room-weather') },
      on: {
        select: (k) => openSection(k),
        dismiss: () => closePanel(),
        hover: (h) => setHover(h),
        toast: (m) => showToast(m),
        quest: (q) => setQuests((prev) => (prev.includes(q) ? prev : [...prev, q])),
        time: (t) => setTime(t),
        weather: (w) => setWeather(w),
        sound: (s) => setSound(s),
        globe: (g) => setGlobe(g),
        ready: () => setReady(true),
      },
    })
      .then((r) => {
        if (cancelled) return r?.dispose();
        instance = r;
        room.current = r;
        const hash = location.hash.slice(1);
        if (isSection(hash) || hash === 'all') setTimeout(() => openSection(hash as Exclude<Open, null>), 900);
      })
      .catch(() => {
        if (cancelled) return;
        setNoGL(true);
        setReady(true);
      });

    return () => {
      cancelled = true;
      instance?.dispose();
      room.current = null;
      canvas.remove();
    };
  }, [openSection, closePanel, showToast]);

  /* persist little bits of state */
  useEffect(() => write('room-time', time), [time]);
  useEffect(() => write('room-weather', weather), [weather]);
  useEffect(() => {
    write('room-quests', JSON.stringify(quests));
    if (quests.length === QUEST_KEYS.length) {
      const t = setTimeout(() => showToast('✦ you found everything. thanks for visiting ✦'), 1400);
      return () => clearTimeout(t);
    }
  }, [quests, showToast]);

  useEffect(() => {
    if (!toast.on) return;
    const t = setTimeout(() => setToast((x) => ({ ...x, on: false })), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  /* tooltip follows the pointer without re-rendering React */
  useEffect(() => {
    const move = (e: PointerEvent) => {
      if (tipRef.current) tipRef.current.style.transform = `translate(${e.clientX + 18}px, ${e.clientY + 18}px)`;
    };
    addEventListener('pointermove', move);
    return () => removeEventListener('pointermove', move);
  }, []);

  /* keyboard: Esc closes, T time, W weather, M music */
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.target instanceof HTMLElement && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
      if (e.key === 'Escape') return closePanel();
      if (e.key === 't') room.current?.cycleTime();
      if (e.key === 'w') room.current?.cycleWeather();
      if (e.key === 'm') room.current?.toggleSound();
    };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, [closePanel]);

  const pickTime = (t: TimeOfDay) => {
    if (room.current) room.current.setTime(t);
    else setTime(t);
  };
  const pickWeather = (w: Weather) => {
    if (room.current) room.current.setWeather(w);
    else setWeather(w);
  };

  const cls = ['app', ready && 'ready', ready && intro && 'intro', open && 'panel-open', globe.open && 'globe-open', noGL && 'no-gl', explored && 'explored'].filter(Boolean).join(' ');

  return (
    <div className={cls}>
      <div ref={host} className="scene-host" onPointerDown={() => setExplored(true)} onWheel={() => setExplored(true)} />
      <div className="vignette" />
      <div className="grain" />

      <header className="ui brand fade">
        <p className="kicker">&#10022; a little room on the internet</p>
        <h1>
          {profile.name}
        </h1>
        <p className="mhint">drag to look around &middot; tap anything &hearts;</p>
        <p className="tagline">{profile.tagline}</p>
      </header>

      <div className="ui controls glass fade">
        <div className="seg" role="group" aria-label="Time of day">
          <button className={time === 'golden' ? 'on' : ''} onClick={() => pickTime('golden')} aria-label="Golden hour">
            🌇<span className="lbl"> Golden</span>
          </button>
          <button className={time === 'night' ? 'on' : ''} onClick={() => pickTime('night')} aria-label="Night">
            🌙<span className="lbl"> Night</span>
          </button>
        </div>
        <div className="seg" role="group" aria-label="Weather">
          {(['clear', 'rain', 'snow'] as Weather[]).map((w) => (
            <button key={w} className={weather === w ? 'on' : ''} onClick={() => pickWeather(w)} aria-label={w}>
              {{ clear: '☀', rain: '🌧', snow: '❄' }[w]}
              <span className="lbl"> {w[0].toUpperCase() + w.slice(1)}</span>
            </button>
          ))}
        </div>
        <div className="seg">
          <button className={sound ? 'on' : ''} onClick={() => room.current?.toggleSound()} aria-label="Sound" disabled={noGL}>
            ♪<span className="lbl"> Sound {sound ? 'on' : 'off'}</span>
          </button>
        </div>
      </div>

      <nav className={'ui menu glass fade' + (menuOpen ? '' : ' min')} aria-label="Sections" onMouseLeave={() => setMenuOpen(false)}>
        <button className="title" aria-expanded={menuOpen} onClick={() => setMenuOpen((o) => !o)} onMouseEnter={() => setMenuOpen(true)} onFocus={() => setMenuOpen(true)}>
          &#10022; explore the room <span aria-hidden="true">{menuOpen ? '–' : '+'}</span>
        </button>
        {SECTIONS.map((k) => (
          <a
            key={k}
            href={'#' + k}
            className={hover?.key === k || open === k ? 'hot' : ''}
            onClick={(e) => {
              e.preventDefault();
              openSection(k);
            }}
          >
            <b>
              {k === 'about' ? (
                <>
                  About<span className="lbl"> me</span>
                </>
              ) : (
                sectionMeta[k].label
              )}
            </b>
            <small>{sectionMeta[k].object}</small>
          </a>
        ))}
        <a
          href="#all"
          className="quick"
          onClick={(e) => {
            e.preventDefault();
            openSection('all');
          }}
        >
          <span>&#9776; read it all on one page</span>
        </a>
      </nav>

      <div className="ui hint fade">
        <span>drag to look around</span>
        <span>scroll to lean in</span>
      </div>

      <div className="ui side fade">
        <div className={'quests glass' + (questsOpen ? ' open' : '')} onClick={() => setQuestsOpen((o) => !o)} role="button" tabIndex={0}>
          <div className="qh">
            things to try{' '}
            <span>
              {quests.length}/{QUEST_KEYS.length}
            </span>
          </div>
          <div className="bar">
            <i style={{ width: `${(quests.length / QUEST_KEYS.length) * 100}%` }} />
          </div>
          <ul>
            {QUEST_KEYS.map((k) => (
              <li key={k} className={quests.includes(k) ? 'done' : ''}>
                {QUESTS[k]}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div ref={tipRef} className={'ui tip glass' + (hover && !open ? ' on' : '')}>
        <b>{hover?.title}</b>
        <span>{hover?.hint}</span>
      </div>
      <div className={'ui toast glass' + (toast.on ? ' on' : '')} role="status">
        {toast.msg}
      </div>

      <aside ref={panelRef} className={'panel' + (open ? ' open' : '') + (shown === 'all' ? ' all' : '')} aria-hidden={!open}>
        <button className="close" onClick={closePanel} aria-label="Close">
          ✕
        </button>
        <div className="panel-inner" key={shown ?? 'none'}>
          {shown && <SectionBody id={shown} />}
        </div>
      </aside>

      <GlobeBook
        open={globe.open}
        sel={globe.sel}
        place={globe.place}
        onCountry={(c) => room.current?.globeTo(c)}
        onPlace={(c, p) => room.current?.globePick(c, p)}
        onRegion={(r) => room.current?.globeView(r)}
        onBack={closePanel}
      />

      <div className={'loader' + (ready ? ' done' : '')}>
        <p>lighting the lamp&hellip;</p>
      </div>
      {noGL && (
        <p className="nogl glass">
          Your browser couldn&rsquo;t start 3D graphics, so the room can&rsquo;t load. Everything is still here:{' '}
          <a
            href="#all"
            onClick={(e) => {
              e.preventDefault();
              openSection('all');
            }}
          >
            read it all on one page
          </a>
          .
        </p>
      )}
    </div>
  );
}
