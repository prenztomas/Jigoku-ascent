// The theme of each enhanced form: a piece for the change, cut to its scene, and a loop that goes on while the form fights. Made by tools/form-music.
import type { Audio } from '../audio';
import type { FormId } from '../../engine/forms';
import { Score } from '../../boss/sound';
const FILES = import.meta.glob<string>('./audio/*.mp3', { eager: true, query: '?url', import: 'default' });
type Tune = `${FormId}-rite` | `${FormId}-loop`;
export const formScore = (a: Audio, loops: Record<string, [number, number]>) => { const s = new Score<Tune, never, never>(a, FILES, loops); s.solo = true; return s; };
