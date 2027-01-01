import type { SectionKey } from '../data/content';

export type TimeOfDay = 'golden' | 'night';
export type Weather = 'clear' | 'rain' | 'snow';
export type QuestKey = 'pet' | 'water' | 'bloom' | 'weather' | 'time' | 'radio' | 'view' | 'fairy';

/** what the travel globe is showing: open or not, the picked country and place */
export interface GlobeState {
  open: boolean;
  sel: string | null;
  place: string | null;
}

export interface HoverInfo {
  key: string;
  title: string;
  hint: string;
}

export interface RoomCallbacks {
  /** an object that opens a section was clicked */
  select?(key: SectionKey): void;
  /** the room was clicked while a section is open */
  dismiss?(): void;
  hover?(info: HoverInfo | null): void;
  toast?(message: string): void;
  quest?(key: QuestKey): void;
  clock?(time: string, note: string): void;
  time?(t: TimeOfDay): void;
  weather?(w: Weather): void;
  sound?(on: boolean): void;
  /** the travel globe was opened / closed, or a country on it was picked */
  globe?(state: GlobeState): void;
  ready?(): void;
}

export interface Room {
  /** fly the camera to the object for a section */
  focus(key: SectionKey): void;
  /** fly back to where the visitor was */
  unfocus(): void;
  /** turn the travel globe to a country (while it is open) */
  globeTo(country: string): void;
  /** turn the globe to one place and mark its pin */
  globePick(country: string, place: string): void;
  /** swing the globe round to a region (the scrapbook tabs) */
  globeView(region: 'all' | 'asia' | 'europe' | 'oceania'): void;
  setTime(t: TimeOfDay): void;
  setWeather(w: Weather): void;
  cycleTime(): void;
  cycleWeather(): void;
  toggleSound(): void;
  dispose(): void;
}

export interface RoomOptions {
  photoUrl?: string;
  initial?: { time?: string | null; weather?: string | null };
  on?: RoomCallbacks;
}

/** Builds the room inside `canvas`. Rejects if WebGL is unavailable. */
export function createRoom(canvas: HTMLCanvasElement, opts?: RoomOptions): Promise<Room | null>;
