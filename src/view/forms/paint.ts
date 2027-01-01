// The light each enhanced form paints with.
import type { Paint } from '../glow';
import type { FormId } from '../../engine/forms';
export const SPIRIT: Paint = { hot: [1.9, 2.4, 2.0], mid: [0.10, 1.7, 0.72], deep: [0.0, 0.42, 0.28], halo: [0.04, 1.0, 0.45], spark: [1.4, 2.3, 1.2] };
export const DEMON: Paint = { hot: [2.4, 1.5, 1.3], mid: [1.7, 0.02, 0.06], deep: [0.14, 0.0, 0.32], halo: [0.85, 0.02, 0.14], spark: [1.1, 0.10, 1.9] };
export const GOLD: Paint = { hot: [2.4, 2.25, 1.7], mid: [2.0, 1.22, 0.20], deep: [0.72, 0.30, 0.02], halo: [1.0, 0.60, 0.12], spark: [2.3, 1.8, 0.9] };
/** No Mercy, seen by the Guardian: white light, black smoke, a thread of gold */
export const NOIR: Paint = { hot: [2.3, 2.25, 2.1], mid: [1.35, 1.25, 1.02], deep: [0.10, 0.09, 0.07], halo: [0.70, 0.62, 0.40], spark: [2.2, 1.5, 0.35] };
export const SILVER: Paint = { hot: [2.3, 2.35, 2.4], mid: [1.05, 1.22, 1.38], deep: [0.10, 0.13, 0.19], halo: [0.50, 0.66, 0.85], spark: [1.5, 1.9, 2.4] };
export const MOON: Paint = { hot: [1.5, 1.55, 1.9], mid: [0.42, 0.56, 1.5], deep: [0.07, 0.09, 0.62], halo: [0.22, 0.30, 0.78], spark: [2.1, 2.0, 1.6] };
export const LIGHT: Record<FormId, Paint> = { reiki: SPIRIT, kaima: DEMON, guardian: GOLD, fujin: SILVER, astral: MOON };
