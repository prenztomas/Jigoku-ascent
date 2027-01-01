// Her music and noises. The player for them is the Station Master's.
import type { Audio } from '../view/audio';
import { Score } from '../boss/sound';
import LOOPS from './audio/loops.json';
const FILES = import.meta.glob<string>('./audio/*.mp3', { eager: true, query: '?url', import: 'default' });
export type Tune = 'intro' | 'phase-1' | 'to-phase-2' | 'phase-2' | 'calm';
export type Noise = 'whisper' | 'thread' | 'snap' | 'crack' | 'bell' | 'shriek' | 'slam' | 'cloth' | 'giggle' | 'fire' | 'neck' | 'sob'; export type Hum = 'rain' | 'heart' | 'breath';
export const voice = (a: Audio) => new Score<Tune, Noise, Hum>(a, FILES, LOOPS as unknown as Record<string, [number, number]>);
