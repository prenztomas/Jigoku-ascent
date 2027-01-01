// How a line is played: the face, the hands, where the camera is, and how long the silence lasts. A line can say so itself; whatever it leaves open is read from the words.
import type { Mood } from '../view/faces';
import type { Gesture } from '../view/gesture';
import type { Who } from './people';
/** two: both of them. wide: everybody. close, tight: the one who talks. over: past the listener's shoulder. react: the listener. low: from below, for somebody loud. high: from above, for somebody alone. back: past the talker, to what they are looking at */
export type Frame = 'two' | 'wide' | 'close' | 'tight' | 'over' | 'react' | 'low' | 'high' | 'back';
export interface Beat {
  /** face */ m?: Mood; /** body */ g?: Gesture; cam?: Frame;
  /** seconds of silence before the words. For a line that is only "...", how long it lasts */ wait?: number;
  /** what the others do meanwhile */ and?: Partial<Record<Who, [Mood?, Gesture?]>>; /** who it is said to, when it isn't whoever spoke last */ to?: Who; /** C3: only said when this friend is the one who turned */ only?: number; /** C3: only said when it was somebody else */ not?: number;
}
/** a line without words */
export const mute = (text: string) => /^[.…\s]+$/.test(text);
export const SILENCE = 1.5;
/** seconds until each word is out: people slow down at a comma and stop at a full stop */
export function pace(text: string): { at: number[]; end: number } {
  let t = 0; const at: number[] = []; for (const w of text.split(/( )/)) { at.push(t); t += w.length * 0.027; if (/(\.\.\.|…)["”)]*$/.test(w)) t += 0.42; else if (/[.!?]["”)]*$/.test(w)) t += 0.26; else if (/[,:;]$/.test(w)) t += 0.11; } return { at, end: t };
}
const LOUD = /\b[A-Z]{4,}\b[^a-z]*[!?]/;
/** the face that goes with the words, when nobody said otherwise */
export function face(who: Who, text: string, shout?: string): Mood {
  if (mute(text)) return who === 'mikouri' ? 'shock' : 'calm'; if (LOUD.test(text)) return who === 'mikouri' || who === 'cecilia' ? 'smirk' : 'shout'; if (/\?!|!\?/.test(text)) return 'shock';
  if (who === 'mikouri') return /!/.test(text) ? 'smirk' : 'soft'; if (who === 'cecilia') return /[!]|dear/.test(text) ? 'smirk' : 'soft'; if (/!/.test(text)) return who === 'nishoto' ? 'strain' : 'focus'; if (shout) return 'focus'; return 'calm';
}
export function body(who: Who, text: string, shout?: string): Gesture | undefined {
  if (who === 'mikouri' && /!/.test(text) && (shout || LOUD.test(text))) return 'jump'; if (LOUD.test(text)) return who === 'cecilia' ? undefined : 'lean'; if (/\?!/.test(text)) return 'recoil'; return undefined;
}
/** where to look from. Jokes are played in the two-shot, where both faces are; the camera only goes in when somebody has something to say */
export function frame(i: number, crowd: number, text: string, same: boolean, last: Frame, shout?: string): Frame {
  if (!i) return crowd > 2 ? 'wide' : 'two'; if (mute(text)) return 'close'; if (shout && LOUD.test(text)) return 'low'; if (same) return last === 'close' || last === 'tight' ? last : 'close';
  if (text.length < 24 && (last === 'two' || last === 'wide')) return 'two'; return (['over', 'close', 'two', 'over', 'close'] as const)[i % 5];
}
