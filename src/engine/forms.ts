// The enhanced forms: what a scroll turns a fighter into for the rest of a fight, and what that changes about how they fight. Pure numbers and small rules, no drawing.
// Every form is a little better than the fighter at one or two things, never at everything: see tools/test-forms.mts for the limits.
import type { Hit, Kind, Move } from './moves';
export type FormId = 'reiki' | 'kaima' | 'guardian' | 'fujin' | 'astral';
export interface Form {
  id: FormId; hero: Kind; name: string; /** the big characters behind the name */ kanji: string; about: string; color: string;
  /** feet, and all damage, against his usual self */ pace: number; power: number; /** damage he takes, against his usual self */ hurt: number;
  /** how much farther bullets, orbs and rays go */ reach: number; /** extra magic damage on top of what a blow is made of, as a share of it */ magic: number;
  /** Main Skill: how much longer its dashes are */ dash: number; /** other moves behind his buttons */ kit?: { S?: string; S2?: string; H2?: string };
}
export const FORMS: Record<FormId, Form> = {
  reiki: { id: 'reiki', hero: 0, name: 'Lord Reiki', kanji: '霊気王', color: '#2fe08a', about: 'Faster feet, longer dashes, and a green Ultimate: a spirit charge, then a kick.', pace: 1.16, power: 1.12, hurt: 1, reach: 1, magic: 0, dash: 1.4, kit: { S: 'zR1', S2: 'zR2' } },
  kaima: { id: 'kaima', hero: 0, name: 'Kaima Supreme', kanji: '魁魔', color: '#e0182f', about: 'His Ultimate becomes the transformation, once. After that, every hit he takes makes him stronger.', pace: 1.04, power: 1.12, hurt: 1, reach: 1, magic: 0, dash: 1 },
  guardian: { id: 'guardian', hero: 1, name: 'Guardian Nishoto', kanji: '守護者', color: '#e2b13c', about: 'Chainmail, tougher skin, and golden revolvers that reach across the field.', pace: 1, power: 1.04, hurt: 0.9, reach: 1.45, magic: 0, dash: 1 },
  fujin: { id: 'fujin', hero: 5, name: 'Fujin Agario', kanji: '風神', color: '#dfe9f2', about: 'He rides a cloud. Main Skill again: a second dash that leaves a hurricane behind.', pace: 1.06, power: 1.07, hurt: 1, reach: 1, magic: 0, dash: 1, kit: { H2: 'zF2' } },
  astral: { id: 'astral', hero: 2, name: 'Astral Spirit', kanji: '月詠', color: '#9fb6ff', about: 'Longer reach and moonlight in every spell, but slower feet.', pace: 0.92, power: 1, hurt: 1, reach: 1.35, magic: 0.05, dash: 1 },
};
export const FORM_IDS = Object.keys(FORMS) as FormId[];
export const formsOf = (hero: Kind) => FORM_IDS.filter(i => FORMS[i].hero === hero);
/** how long the change takes, in frames. The fight waits for it, and a press ends it early. Each has a different length because each has its own piece of music */
export const RITE: Record<FormId, number> = { reiki: 330, kaima: 372, guardian: 354, fujin: 342, astral: 378 };
/** Kaima energy: a full bar after losing this much health, and what a full bar adds to every blow */
export const FURY = { full: 550, more: 0.36 };
/** after Lord Reiki's charge: frames to press again for the kick. haste: how long the kick keeps him quicker, and by how much */
export const GREEN = { window: 210, haste: 420, pace: 0.16 };
/** the hurricane of the second dash: frames it stands, how far it reaches, how much it slows, how long that lasts after stepping out, and a small cut every so often */
export const STORM = { time: 210, reach: 105, slow: 0.5, linger: 24, every: 30, dmg: 7, window: 150, wait: 12 };
/** No Mercy in his guardian form: a very slightly quicker step */ export const GUARD_RAGE = 1.05;
interface Formed { form: FormId | ''; hero: Kind; reiki: number; haste: number; slow: number; rage: number }
export const pace = (p: Formed) => { const f = p.form ? FORMS[p.form] : null; return (f ? f.pace : 1) * (p.haste > 0 ? 1 + GREEN.pace * Math.min(1, p.haste / 60) : 1) * (p.form === 'guardian' && p.rage > 0 ? GUARD_RAGE : 1) * (p.slow > 0 ? STORM.slow : 1); };
export const power = (p: Formed) => p.form ? FORMS[p.form].power * (p.form === 'kaima' ? 1 + FURY.more * Math.min(1, p.reiki / 1000) : 1) : 1;
export const tough = (p: Formed) => p.form ? FORMS[p.form].hurt : 1;
/** how far this part of a blow reaches in his form: only what flies or shines goes farther */
export const reach = (p: { form: FormId | ''; long?: number }, m: Move, h: Hit) => /* C4: the whip is longer against the cat */ (m.id[0] === 'e' ? p.long ?? 0 : 0) + h.x1 * (p.form && (h.gun || h.beam || m.id === 'cU1') ? m.id === 'cU1' ? 1 + (FORMS[p.form].reach - 1) * 0.7 : FORMS[p.form].reach : 1);
