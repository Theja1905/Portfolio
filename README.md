# Thejeswari · a little room on the internet

My portfolio is a cozy 3D study room you can walk around. Every object opens a part of my story: the pinboard is about me, the monitor holds my projects, the bookshelf is my journey, the notebook lists my skills and the letter is how to reach me.

👉 **[thejeswari.netlify.app](https://thejeswari.netlify.app/)**

## Things to try

- Pet Mochi the cat, water the plants until they bloom, sip the hot cocoa
- Switch between golden hour and night to watch a real sunset or sunrise
- Make it rain or snow, change the fairy lights, turn on the lofi radio
- Keyboard: `T` time of day · `W` weather · `M` music · `Esc` close

There's also a **"read it all on one page"** link in the menu for a quick, plain read.

## How it's built

- **React + TypeScript + Vite** for the page, menu and panels
- **Three.js** for the room. Everything is procedural: no 3D models or image textures are downloaded, every object, painting and sky is generated in code
- **GSAP** for camera moves and transitions
- **Web Audio** for the lofi beat, rain and sound effects (synthesised live, no audio files)
- Works on phones and tablets, and adapts its rendering resolution to keep animations smooth

| Where | What |
| --- | --- |
| `src/data/content.ts` | All the text: projects, journey, skills, contact |
| `src/data/covers.ts` | The illustrated project covers (SVG) |
| `src/room/engine.js` | The 3D room |
| `src/components/Sections.tsx` | The panels that slide in |
| `src/App.tsx` | Ties the room, menu and panels together |

To update the site, edit `src/data/content.ts`.

## Run it locally

```bash
git clone https://github.com/Theja1905/portfolio.git
cd portfolio
npm install
npm run dev
```

`npm run build` creates the production build in `dist/`.
