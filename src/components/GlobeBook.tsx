import { useEffect, useState, type CSSProperties } from "react";
import { travels, type Trip } from "../data/content";
import { postcardUrl } from "../data/postcards";

/* The travel scrapbook that opens beside the globe: region tabs, a passport stamp per country, and a page for the picked country
   with its postcard and every place as a chip. Everything here drives the globe, and picks made on the globe open the right page. */

type Region = "all" | "asia" | "europe" | "oceania";
const TABS: { key: Region; label: string }[] = [
  { key: "all", label: "All places" },
  { key: "asia", label: "Asia" },
  { key: "europe", label: "Europe" },
  { key: "oceania", label: "Oceania" },
];
const STATUS = {
  home: "home sweet home",
  now: "living here this year",
  v: "visited",
} as const;
const total = travels.reduce((n, t) => n + t.places.length, 0);
const tilt = (i: number) =>
  ({
    "--r": `${[-4, 3, -2, 5, -3, 2, -5, 4, -1, 3][i % 10]}deg`,
  }) as CSSProperties;

function Polaroid({
  code,
  caption,
  r,
}: {
  code: string;
  caption: string;
  r: number;
}) {
  return (
    <figure className="polaroid" style={{ "--r": `${r}deg` } as CSSProperties}>
      <span className="tape" aria-hidden="true" />
      <img
        src={postcardUrl(code)}
        alt={`A painted postcard of ${caption}`}
        width={320}
        height={220}
      />
      <figcaption>{caption}</figcaption>
    </figure>
  );
}

function Compass() {
  return (
    <svg className="compass" viewBox="0 0 80 80" aria-hidden="true">
      <circle
        cx="40"
        cy="40"
        r="30"
        fill="none"
        stroke="currentColor"
        strokeWidth="1"
      />
      <circle
        cx="40"
        cy="40"
        r="25"
        fill="none"
        stroke="currentColor"
        strokeWidth=".6"
        strokeDasharray="2 3"
      />
      <path d="M40 8 L45 40 L40 72 L35 40 Z" fill="currentColor" opacity=".7" />
      <path d="M8 40 L40 35 L72 40 L40 45 Z" fill="currentColor" opacity=".4" />
      <text x="40" y="6" textAnchor="middle" fontSize="8" fill="currentColor">
        N
      </text>
    </svg>
  );
}

export default function GlobeBook({
  open,
  sel,
  place,
  onCountry,
  onPlace,
  onRegion,
  onBack,
}: {
  open: boolean;
  sel: string | null;
  place: string | null;
  onCountry: (country: string) => void;
  onPlace: (country: string, place: string) => void;
  onRegion: (region: Region) => void;
  onBack: () => void;
}) {
  const [region, setRegion] = useState<Region>("all");
  const trip: Trip | undefined = travels.find((t) => t.country === sel);
  // a pick on the globe outside the current tab flips the book to the right tab
  useEffect(() => {
    if (trip && region !== "all" && trip.region.toLowerCase() !== region)
      setRegion(trip.region.toLowerCase() as Region);
  }, [trip, region]);
  useEffect(() => {
    if (!open) setRegion("all");
  }, [open]);
  const shown = travels.filter(
    (t) => region === "all" || t.region.toLowerCase() === region,
  );
  const tab = open ? 0 : -1;

  return (
    <aside
      className={"ui book" + (open ? " on" : "")}
      aria-hidden={!open}
      aria-label="Travel scrapbook"
    >
      <div className="book-tabs" role="tablist">
        {TABS.map((t) => (
          <button
            key={t.key}
            role="tab"
            aria-selected={region === t.key}
            className={region === t.key ? "on" : ""}
            tabIndex={tab}
            onClick={() => {
              setRegion(t.key);
              onRegion(t.key);
            }}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div className="book-page">
        <div className="bk-body">
          <p className="bk-kicker">&#10023; my little adventures</p>
          <h2 className="bk-title">Places I&rsquo;ve been</h2>
          <p className="bk-count">
            {travels.length} countries &middot; {total} places so far
          </p>

          <div className="stamps">
            {shown.map((t, i) => (
              <button
                key={t.country}
                className={
                  "stamp " + (t.tag ?? "v") + (sel === t.country ? " on" : "")
                }
                style={tilt(i)}
                tabIndex={tab}
                onClick={() => onCountry(t.country)}
                aria-pressed={sel === t.country}
              >
                <b>{t.code}</b>
                <span>{t.country}</span>
                <small>
                  {t.places.length} {t.places.length === 1 ? "place" : "places"}
                </small>
              </button>
            ))}
          </div>

          {trip ? (
            <div className="spread" key={trip.country}>
              <Polaroid
                code={trip.code}
                caption={
                  place && trip.places.some((p) => p[0] === place)
                    ? place
                    : trip.country
                }
                r={-3}
              />
              <div className="spread-text">
                <h3>{trip.country}</h3>
                <p className={"status " + (trip.tag ?? "v")}>
                  {STATUS[trip.tag ?? "v"]}
                </p>
                <div className="chips-places">
                  {trip.places.map(([name]) => (
                    <button
                      key={name}
                      className={place === name ? "on" : ""}
                      tabIndex={tab}
                      onClick={() => onPlace(trip.country, name)}
                    >
                      {name}
                    </button>
                  ))}
                </div>
                <p className="bk-note">
                  tap a place to find it on the globe &#10022;
                </p>
              </div>
            </div>
          ) : (
            <p className="bk-note intro" key="intro">
              pick a stamp, or tap a city on the globe &#10022;
            </p>
          )}
        </div>

        <div className="bk-foot">
          <button className="bk-back" tabIndex={tab} onClick={onBack}>
            <span aria-hidden="true">&larr;</span> back to the room
          </button>
          <span className="bk-hint">
            drag to spin
            <br />
            scroll to zoom
          </span>
          <Compass />
        </div>
      </div>
    </aside>
  );
}
