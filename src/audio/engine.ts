import { createAudioPlaylist, setAudioModeAsync, type AudioPlaylist } from 'expo-audio';

/** The part of a player this app relies on. Phones use the system's; browsers use our own, in engine.web.ts. */
export interface Status { currentIndex: number; currentTime: number; duration: number; playing: boolean; isLoaded: boolean; isBuffering: boolean; didJustFinish: boolean; /** The recording could not be loaded, after several tries. */ failed?: boolean }
export interface Engine {
  readonly currentIndex: number; readonly isLoaded: boolean; playbackRate: number; loop: 'none' | 'all' | 'single'; play(): void; pause(): void; skipTo(i: number): void; seekTo(s: number): unknown; add(s: { uri: string }): void; remove(i: number): void; destroy(): void;
  /** Set when there is another recording to turn to, so one that will not open at all is given up sooner. */ spare?: boolean;
  /** Starts the next file a breath early, so separate files join without silence. */ hurry?(left: number): void; describe(m: { title?: string; artist?: string; albumTitle?: string }): void; quiet(): void; onStatus(f: (s: Status) => void): void;
}
export interface Remote { next: () => void; previous: () => void; play: () => void; pause: () => void }
export async function makeEngine(files: string[], loop: 'none' | 'all', _remote: Remote): Promise<Engine> {
  await setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true, interruptionMode: 'doNotMix' });
  const p = createAudioPlaylist({ sources: files.map((uri) => ({ uri })), loop, updateInterval: 80 }) as AudioPlaylist & Partial<Engine>; let shown = false;
  p.describe = (m) => { if (shown) p.updateLockScreenMetadata?.(m); else { shown = true; p.setActiveForLockScreen(true, m, { showNextTrack: true, showPreviousTrack: true }); } };
  p.quiet = () => p.clearLockScreenControls?.(); p.onStatus = (f) => { p.addListener('playlistStatusUpdate', (s) => f(s as Status)); }; return p as unknown as Engine;
}
