// C3. Lord Butamaro's music. The player for it is the Station Master's.
import type { Audio } from '../view/audio';
import { Score } from '../boss/sound';
import LOOPS from './audio/loops.json';
const FILES = import.meta.glob<string>('./audio/*.mp3', { eager: true, query: '?url', import: 'default' });
export type Tune = 'intro' | 'phase-1' | 'to-phase-2' | 'phase-2' | 'calm';
export const feastScore = (a: Audio) => new Score<Tune, never, never>(a, FILES, LOOPS as unknown as Record<string, [number, number]>);
