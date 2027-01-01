// Circle 1, Limbo, as data. Each part is a list of steps; the director plays them in order. Later parts are added at the end of PARTS.
import type { FilmId } from '../game/anime';
import type { Play } from './pastimes';
import type { Table } from '../parlour/rules'; // C4
import type { ScrollId } from './scrolls'; // C3
import { IN, type Ev } from '../engine/sim';
import type { Card } from './paint';
import type { FoeKind, Soul } from './souls';
import type { Beat } from './acting';
import type { Look, Who } from './people';
import type { Hero } from '../engine/moves';
import type { PigLook } from '../view/pigs'; // C3
import type { LandId } from '../view/lands'; // C2
export type { Who } from './people';
export type PlaceId = LandId | 'station' | 'tunnel' | 'yard' | 'hall' | 'train' | 'fields';
export interface Shot { from: [number, number, number]; to: [number, number, number]; look: [number, number, number]; fov: number; /** C2: where the look ends up */ look2?: [number, number, number] }
export interface Panel { card?: Card; /** instead of a painting: the real station, printed as ink */ shot?: Shot; /** C2: seen from the air, in full colour */ fly?: boolean; text: string; sec: number }
/** who speaks, what they say, and a short word that bursts out above the box */
export type Line = [Who, string, (string | null)?, (Beat & { /** C4: what he can answer: the words, what comes of it, and whether it was wrong */ ask?: [string, Line[], 1?][] })?];
/** done: which events count toward it, and how many are needed */
export interface Goal { text: string; keys?: string; n: number; on: (e: Ev) => boolean }
/** something in the station to walk up to */
export interface Spot {
  /** how far from the front of the platform, in metres. People stand a little behind it when this is left out */ z?: number;
  id: string; x: number; name: string; verb: string; look?: Look; /** height in metres, for painted people */ tall?: number; lines: Line[]; /** what they say when you come back */ again?: Line[]; coin?: boolean; letter?: number; heal?: boolean;
  /** something to do first. race: touch the light and be back in time. souls: take it back from them. kick: hit it */ race?: { to: number; sec: number; /** C2 */ z?: number }; souls?: Soul[]; kick?: number; done?: Line[]; fail?: Line[];
  /** the way on: it opens once every coin is found */ gate?: boolean; short?: Line[]; /** a door to another part of the Circle, once the story is over */ door?: string; open?: Line[]; /** only a light on the ground, no person */ glint?: boolean; /** this one can wait: nothing depends on it */ extra?: boolean;
  // C4
  /** opens the shop, the tip board or the map of the trains */ panel?: 'shop' | 'tips' | 'travel';
  /** Lucky Scrolls in it */ luck?: number; /** only in this district of the city */ in?: PlaceId; /** a way to another district, in metres there */ go?: { id: PlaceId; x: number; z: number; turn: number }; /** coins he gets for it, once; less than nothing: what it costs */ pay?: number; /** a game or a job: how hard, what can be put on it, what it pays, when the house has had enough, who comes when he loses */ table?: { g: Table; level?: 0 | 1 | 2; stakes?: number[]; max?: number; pay?: number; win: Line[]; lose: Line[]; full?: Line[]; goons?: Soul[] };
  // C2
  /** look for the ground from this height down: 99 is the roof. Left out: the plain ground */ y?: number; /** only here once this other thing is done */ needs?: string; /** gone once it is done */ once?: boolean; /** what he is given */ gift?: 'umbrella'; /** a thread to slide down, to here */ zip?: [x: number, y: number, z: number]; /** C3: a scroll he gets here */ scroll?: ScrollId; /** choose a place to go */ travel?: boolean; /** something to do here: a bath, a meal, a dance */ play?: Play; /** C3: it happens by itself as soon as he gets here */ auto?: boolean; /** a stall at the carnival, and what can be won there */ /** a stone to turn: it has to end up facing this way, 0 north, 1 east, 2 south, 3 west */ dial?: number; /** a pig stands here */ pig?: PigLook; game?: 'darts' | 'rings' | 'bell' | 'pen' | 'feast' | 'scoop' | 'pots' | 'bowls'; prize?: { name: string; ate: Line[]; not: Line[] }; /** one of the team waits here */ h?: Hero; /** seen from up here for a moment */ view?: Shot; /** the wrong one: after the fight nothing is won, but it stays shut */ wrong?: boolean }
/** C2: someone standing about in a scene */
export interface Extra { h?: Hero; look?: Look; x: number; z?: number; tall?: number; knee?: boolean; face?: 1 | -1; sit?: boolean; yaw?: number; /** C3: a pig. true: the friend who turned into one */ pig?: true | PigLook }
export interface Fight { /** as hard as the fights of this Circle, 0 is the first, when it's hard enough by itself */ dare?: number; title: string; tip?: string; tipKeys?: string; souls: Soul[]; most: number; calm?: number; /** nobody leaves this spot, in centimetres */ at?: number; /** C2: he can walk all the way around them, seen from behind */ free?: boolean; /** C3: this one fights beside him */ pair?: Hero; /** the miller's bells, Butamaro's troughs */ bells?: boolean; feast?: boolean; /** C4: the Auctioneer, the golden cat: see engine/greed.ts */ greed?: 'seri' | 'neko' }
/** anime: a film that plays before the step begins */
export type Step = { anime?: FilmId } & (
  | { do: 'save'; x: number; /** C2: where in the place, and which way he looks, 90 is north */ z?: number; turn?: number }
  | { do: 'place'; id: PlaceId }
  | { do: 'team'; who: Hero[] }
  | { do: 'scroll'; panels: Panel[] }
  | { do: 'wake' }
  | { do: 'title'; big: string; small: string }
  | { do: 'talk'; lines: Line[]; /** someone not in the team stands here meanwhile */ guest?: { h: Hero; x: number; caged?: boolean; knee?: boolean }; /** or a painted person */ paint?: { look: Look; x: number; tall: number }; foe?: FoeKind; /** C2: everybody who is there, instead of the team lined up behind him */ cast?: Extra[]; rain?: boolean; /** the music goes down for this one */ hush?: boolean; /** C3: he sits as well */ sat?: boolean; /** C4: a golden cloud, here, as it begins */ puff?: number; /** C4: what they say when he has said three wrong things. Then it starts again */ lose?: Line[]; /** C4: who stands where the player stands. Left out: Kaouma */ lead?: Hero }
  | { do: 'walk'; to: number; text: string; keys?: string; /** runaway luggage carts, one every so many seconds */ carts?: number; /** seen from behind his shoulder. Up is forward */ behind?: boolean; /** C2 */ z?: number; y?: number; quiet?: boolean; /** words that drift past while he walks: how far along, in metres */ say?: [z: number, who: Who, text: string][] }
  | { do: 'explore'; title: string; coins: number; spots: Spot[]; /** what to say under the title, once everything is found, and for each thing found */ tip?: string; ready?: string; got?: string; /** C3: no light shows the way until he is nearly there */ lost?: boolean; /** a button for going on, once enough is found */ meet?: string; /** C4: coins that have to be in the purse as well */ need?: number; /** the light shows what comes next */ guide?: boolean }
  /** C4: Mikouri turns the big wheel, with the silly scroll in her hand */ | { do: 'spin' } /** C4: a job from the board is done */ | { do: 'back'; tip: string } /** C4: coins come, or go */ | { do: 'purse'; add: number; why: string }
  /** learn: nobody can be beaten until every goal is met, then finishing them ends the step */
  | { do: 'learn'; title: string; goals: Goal[]; warden?: number; souls?: Soul[]; rival?: boolean; carts?: number; /** light this button up */ cue?: number; /** the Ultimate stays ready until it has been used */ ready?: boolean; after?: string }
  | ({ do: 'fight' } & Fight)
  | { do: 'duel'; title: string; tip: string; hp: number; /** C2: against whom, and whether he can walk all the way around them */ foe?: Hero; free?: boolean; pace?: number; /** no more warm-up: guns, his strong moves and No Mercy */ keen?: boolean; /** it stops at this much of their health instead of a knock-out */ stop?: number }
  // ---- C2
  /** the next scenes and fights happen at this spot of the place, he stands at x */
  | { do: 'set'; yard: number; x?: number }
  /** a talk while he walks about, with someone painted */
  | { do: 'chat'; x: number; z: number; look?: Look; h?: Hero; tall?: number; lines: Line[] }
  /** run after someone who knows the way */
  | { do: 'chase'; /** -1: the friend who is a pig */ h: Hero | -1; /** C4: not run after him, but follow him and not be seen */ tail?: { look: Look; tall: number; pace: number; tip: string; /** what he says when he sees something, when he sees nothing, and when it is over */ seen: string[]; calm: string[]; lose: string[] }; pig?: PigLook; text: string; path: [x: number, z: number, y?: number][]; shout: string[] }
  /** choose who comes along */
  | { do: 'pick'; from: Hero[]; must?: Hero }
  | { do: 'stamp'; big: string; small: string; lines: string[] }
  | { do: 'lamps'; title: string; n: number; start: number; /** this one hangs out of reach: only pistols get there */ high?: number; tip: string }
  /** one shot over the shoulder at a lamp far down the track */
  | { do: 'aim'; who: Hero; title: string; word: string; again: Line[] }
  | { do: 'unlock'; bits: number }
  | { do: 'boss'; which?: 'bride'; /** the practice before her: nobody can lose it */ drill?: boolean }
  | { do: 'ride'; /** C3: the train on to this Circle, instead of the one to Circle 2 */ to?: 4 }
  | { do: 'end' }
  // ---- C3
  /** cook for four friends. Whoever ate the most is remembered */ | { do: 'dinner' } | { do: 'pigged' } /** C4: after the robber, over the roofs */ | { do: 'pursuit' }
  /** golden wheat turns them back, in front of everybody. girl: the piglet with the ribbon. cure: the same, but nobody needs to see it */ | { do: 'cured'; girl?: boolean } | { do: 'cure' }
  /** smoke, and somebody much smaller is left */ | { do: 'reveal' });
export interface Part { /** C2: not in the list of parts, only reached from inside the game */ hidden?: boolean; /** a shorter name, for signs */ short?: string; blurb?: string; id: string; name: string; steps: Step[] }
const mine = (e: Ev, ...ids: string[]) => e.who === 0 && e.type === 'hit' && ids.includes(e.move!), did = (e: Ev, t: Ev['type']) => e.who === 0 && e.type === t;
const ALL = IN.a | IN.b | IN.c | IN.s;
/** a hellspawn guard, the way a gym trainer stops you: they spot you, they talk, you fight, they sulk */
const guard = (kind: FoeKind, look: Look, x: number, hp: number, title: string, tip: string, tipKeys: string | undefined, before: Line[], after: Line[], calm = 60): Step[] => [
  { do: 'walk', to: x - 330, text: 'Keep going', behind: true }, { do: 'talk', paint: { look, x, tall: 2.55 }, foe: kind, lines: before },
  { do: 'fight', title, tip, tipKeys, souls: [{ x: 330, hp, kind }], most: 1, calm, at: x }, { do: 'talk', paint: { look, x: x + 80, tall: 2.55 }, foe: kind, lines: after }, { do: 'save', x: x - 60 }];
export const LETTERS: [title: string, body: string][] = [
  ['A note pinned under the bench', 'To whoever took my umbrella:\nIt’s red. It squeaks. I want it back.\nI’m on the platform every day. Obviously.\n\nToku'],
  ['A very neat letter', 'Dear Boss,\nI will not be in today. Reason: dead.\nThe Hanamura report is in my second drawer. Please don’t give it to Ken. Ken will ruin it.\n\nMorita, Accounting'],
  ['A page from a kid’s notebook', 'TRAINS I SAW\nNumber 88: green, two doors\nNumber 89: brown, kind of boring\nNumber 90: HAD A FACE\nNobody believes me about Number 90.\n\nSho'],
  ['An oily work order', 'Lamp crew, please read!\nDo NOT touch the relic box in the yard.\nIt locks behind you. We lost Kenji in there for a week.\nHe’s fine. He says it was peaceful.'],
  ['A letter that was never posted', 'Yuki,\nI found the good noodle place. It’s run by a kappa. Long story.\nI saved you the seat by the window.\nTake your time getting here. I mean it. Get really, really old first.'],
  ['The first page of a diary', 'Day 1. My train’s due at six! I ironed my shirt.\nDay 2. Still due at six.\nDay 40. I swept the platform. Somebody had to.\nDay 4,015. Found a conductor’s cap. It fits.'],
];
export const PARTS: Part[] = [
  { id: 'arrival', name: 'Arrival', steps: [
    { do: 'place', id: 'station' }, { do: 'team', who: [0] },
    { do: 'scroll', panels: [
      { card: 'door', text: 'Somebody left me on a doorstep when I was a baby. Bad luck: it was the Kaimaren’s.', sec: 7 },
      { card: 'crest', text: 'They’re a crime family. They taught me to punch. I got good. Then I got their whole gang.', sec: 7 },
      { card: 'umbrella', text: 'And then I met Monica. She wasn’t scared of me. Not even a little.', sec: 7 },
      { card: 'fallen', text: 'She died.', sec: 4 },
      { card: 'descent', text: 'So I made a deal. My life, for one chance to go down there and find her.', sec: 7 },
      { shot: { from: [-3.4, 2.3, 7.8], to: [0.6, 1.9, 7.0], look: [-0.6, 1.5, -2], fov: 40 }, text: 'Nobody told me Hell had a train station.', sec: 5 },
    ] },
    { do: 'save', x: -980 }, { do: 'wake', anime: 'c1_fall' }, { do: 'title', big: 'Limbo', small: 'The first Circle' },
    { do: 'talk', lines: [
      ['kaouma', 'Monica? You here?', null, { m: 'sad', g: 'up', cam: 'high', wait: 1 }],
      ['station', 'Gooood evening, passengers! Big welcome to the shirtless man on platform one!', 'Ding dong!', { cam: 'react', and: { kaouma: ['shock', 'recoil'] } }],
      ['kaouma', 'Who said that?'],
      ['station', 'Up here! On the pole! I’m your station announcer. So, small thing: you’re dead. Sorry!'],
      ['kaouma', 'I know. I did it on purpose. I’m looking for a woman named Monica.', null, { m: 'sad', cam: 'tight', wait: 0.5 }],
      ['station', 'A love story?! I’m so in. Haven’t seen her, though. Try Circle Two! The train goes right there.', null, { cam: 'react', and: { kaouma: ['calm'] } }],
      ['kaouma', 'Then I need a ticket.'],
      ['station', 'Ticket gate’s that way. Follow the lights! And don’t mind the straw man.'],
    ] },
    { do: 'walk', to: 120, text: 'Walk to the light', keys: 'W A S D', behind: true },
    { do: 'talk', lines: [['station', 'That’s the straw man. He checks for tickets. Do you have a ticket?'], ['kaouma', 'He’s a pile of hay in a hat.'], ['station', 'He’s very good at his job!'], ['kaouma', 'Not today.']] },
    { do: 'unlock', bits: IN.a },
    { do: 'learn', title: 'Basic Attack', warden: -300, cue: IN.a, goals: [{ text: 'Hit the straw warden', keys: 'F', n: 3, on: e => mine(e, 'L1', 'L2', 'L3') }, { text: 'Keep tapping to finish the string with a kick', keys: 'F F F', n: 2, on: e => mine(e, 'L3') }], after: 'Knock it down' },
    { do: 'talk', lines: [['kaouma', 'You were never my equal.'], ['station', 'Sir. That was a scarecrow.'], ['kaouma', 'He knows what he did.', null, { m: 'focus', g: 'cross', cam: 'tight' }], ['station', 'Okay! Moving on! The lights on that side go off in a second, so maybe run?']] },
    { do: 'learn', title: 'Dash', goals: [{ text: 'Dash', keys: 'D D or A A, quickly', n: 3, on: e => did(e, 'dash') }] },
    { do: 'walk', to: 740, text: 'Get to the next light. Dashing is faster', keys: 'D D' },
    { do: 'talk', lines: [['station', 'Nice legs! Um, so, don’t panic, but there’s somebody right behind you.', 'Uh-oh!'], ['kaouma', 'I see them. What’s wrong with their face?'], ['station', 'They don’t have one!']] },
  ] },
  { id: 'souls', name: 'Lost Souls', steps: [
    { do: 'place', id: 'station' }, { do: 'team', who: [0] }, { do: 'save', x: 640 }, { do: 'unlock', bits: IN.a }, { do: 'title', big: 'Lost Souls', small: 'Grumpy, faceless, and in your way' },
    { do: 'fight', title: 'A Lost Soul', tip: 'It raises its arms before it strikes. Hold away from it to guard.', souls: [{ x: 330, hp: 170 }, { x: -340, hp: 190 }], most: 1, calm: 130 },
    { do: 'talk', lines: [['kaouma', 'It just went poof.'], ['station', 'You did it a favor! They forget who they are, get cranky, and then somebody has to punch them free.'], ['kaouma', 'That’s a real system you’ve got.'], ['station', 'We used to have a pamphlet.']] },
    { do: 'save', x: 640 }, { do: 'unlock', bits: IN.a | IN.b },
    { do: 'learn', title: 'Main Skill: Relentless Pursuit', cue: IN.b, souls: [{ x: 340, hp: 420 }], goals: [{ text: 'Dash in with the Main Skill', keys: 'G', n: 1, on: e => mine(e, 'H1', 'H2', 'H3', 'H4') }, { text: 'Tap it again, up to three more times, until the last punch lands', keys: 'G G G', n: 1, on: e => mine(e, 'H4') }], after: 'Set it free' },
    { do: 'talk', lines: [['station', 'Two more coming! No, four. Hang on. I’m bad at this.'], ['kaouma', 'Just say “a lot”.'], ['station', 'A lot!']] },
    { do: 'save', x: 300 }, { do: 'unlock', bits: IN.a | IN.b | IN.c },
    { do: 'fight', title: 'They come in pairs', tip: 'The Launcher throws them up. Follow it with Basic Attacks.', tipKeys: 'H', souls: [{ x: -300, hp: 200 }, { x: 300, hp: 200 }, { x: 420, hp: 220 }, { x: -420, hp: 220 }, { x: 360, hp: 230 }, { x: -360, hp: 230 }], most: 2 },
    { do: 'talk', lines: [['station', 'Sir? You’re kind of surrounded.'], ['kaouma', 'Good. I brought a friend.'], ['station', 'What friend? Where?'], ['kaouma', 'Behind me. Look up.', 'Kaima!', { m: 'smirk', cam: 'low' }]] },
    { do: 'save', x: 0 }, { do: 'unlock', bits: ALL },
    { do: 'learn', title: 'Ultimate: Wrath of Kaima Reiki', cue: IN.s, ready: true, souls: [{ x: -170, hp: 330 }, { x: 180, hp: 330 }, { x: 330, hp: 330 }], goals: [{ text: 'Let them close in, then use the Ultimate', keys: 'J', n: 1, on: e => mine(e, 'S1') }, { text: 'Press it again to throw the spirit fist', keys: 'J', n: 1, on: e => did(e, 'shot') }], after: 'Free the ones still standing' },
    { do: 'talk', lines: [['station', 'YOU HAVE A GIANT?! You can’t bring a giant on the platform!', 'What?!'], ['kaouma', 'He doesn’t need a ticket.'], ['station', 'He woke up everybody! Here they come!']] },
    { do: 'save', x: 0 },
    { do: 'fight', title: 'The whole platform wakes', tip: 'Moving fills Reiki. When it is full, your next Basic Attack or Ultimate hits harder.', souls: [{ x: 420, hp: 210 }, { x: -420, hp: 210 }, { x: 560, hp: 220 }, { x: -520, hp: 220 }, { x: 480, hp: 230 }, { x: -480, hp: 230 }, { x: 520, hp: 620, mourner: true }], most: 3, calm: 90 },
    { do: 'talk', lines: [['kaouma', 'That everybody?'], ['station', 'That’s everybody! Wow. Okay! I’m opening the gate. Come get your ticket!'], ['kaouma', 'And then the train comes.'], ['station', 'Riiight. The train. About that. Kkkssh! Sorry, you’re breaking up!'], ['kaouma', 'You’re a loudspeaker.'], ['station', 'Kkkssh!', 'Click!']] },
  ] },
  { id: 'station', name: 'The Station Opens', steps: [
    { do: 'place', id: 'station' }, { do: 'team', who: [0] }, { do: 'unlock', bits: ALL }, { do: 'save', x: 640 }, { do: 'title', big: 'Six coins', small: 'The price of a ticket to Circle 2' },
    { do: 'talk', lines: [['station', 'One ticket to Circle Two! That’ll be six coins.'], ['kaouma', 'I don’t have any coins.'], ['station', 'Nobody buried you with six coins? That’s the ONE thing you’re supposed to pack!'], ['kaouma', 'I left in a hurry.'], ['station', 'Well, ask around. Everyone here has pocket change and a problem.']] },
    { do: 'explore', title: 'Find six coins', coins: 6, spots: [
      { id: 'gonta', x: -560, z: -1.15, name: 'Gonta', verb: 'Order', look: 'gonta', tall: 1.7, heal: true, extra: true, lines: [['gonta', 'Welcome to Gonta’s! We’ve got cucumber noodles, cucumber soup, and cucumber.'], ['kaouma', 'Anything without cucumber?'], ['gonta', 'I’ve got a glass of water.'], ['kaouma', 'I’ll take the water.'], ['gonta', 'It’s cucumber water.']], again: [['gonta', 'Back for more? I knew it! One cucumber special!'], ['kaouma', 'It’s growing on me. I hate that.']] },
      { id: 'toku', x: 150, z: 4.2, name: 'Granny Toku', verb: 'Talk', look: 'toku', tall: 1.5, coin: true, lines: [['toku', 'Look at you. All ribs. Sit down and eat.'], ['kaouma', 'I’m looking for coins, not lunch.'], ['toku', 'Did I ask? Eat.'], ['kaouma', '...'], ['kaouma', 'What’s IN this? This is amazing.', 'Whoa!'], ['toku', 'Sixty years of practice. Here’s a coin. Go buy a shirt.']], again: [['toku', 'I don’t see a shirt.'], ['kaouma', 'I’m working on it.']] },
      { id: 'sho', x: 360, z: 1.7, name: 'Sho', verb: 'Talk', look: 'sho', tall: 1.25, coin: true, race: { to: -1000, sec: 10 }, lines: [['sho', 'Hey, mister! Bet you can’t touch that light and get back here before I count to ten!'], ['kaouma', 'I run the biggest gang in the city. I don’t play tag.'], ['sho', 'So you’re slow.'], ['kaouma', 'Start counting.']], done: [['sho', 'No way! You’re super fast for an old guy!', 'No way!'], ['kaouma', 'I’m not old.'], ['sho', 'You have a job. That’s old. Here’s your coin!']], fail: [['sho', 'Ten! Ha! Too slow!'], ['kaouma', 'You skipped seven.'], ['sho', 'Seven’s a dumb number. Go again?']], again: [['sho', 'I saw a train with a FACE once. Swear on my cap.'], ['kaouma', 'Sure you did, kid.']] },
      { id: 'morita', x: 640, z: 2.4, name: 'Morita', verb: 'Talk', look: 'morita', tall: 1.8, coin: true, souls: [{ x: 300, hp: 260 }, { x: -300, hp: 260 }, { x: 360, hp: 280 }], lines: [['morita', 'I’m late, I’m late, I’m so late! My boss is going to kill me!'], ['kaouma', 'You’re already dead.'], ['morita', 'HE doesn’t know that! And those three stole my briefcase!', 'Aah!'], ['kaouma', 'Hold my jacket.']], done: [['morita', 'My briefcase! My lunch is in there!'], ['kaouma', 'You were crying over a sandwich?'], ['morita', 'It’s egg salad. Please, take a coin!']], again: [['morita', 'If anyone asks, I’m on a call.']] },
      { id: 'machine', x: 535, z: -1.4, name: 'Vending machine', verb: 'Hit it', coin: true, kick: 4, glint: true, lines: [['kaouma', 'Something’s rattling in there. I know how to fix these.']], done: [['station', 'Sir! That’s station property!', 'Clunk!'], ['kaouma', 'It gave me change.']], again: [['kaouma', 'Empty. I could still hit it.']] },
      { id: 'jizo', x: -760, name: 'Stone statues', verb: 'Look', coin: true, glint: true, lines: [['kaouma', 'Somebody left a coin for the statues.'], ['kaouma', '...'], ['kaouma', 'I’m not robbing a statue.', null, { m: 'soft' }], ['station', 'Aww! He’s got a heart! Okay, look behind the speaker pole. That’s my snack money. Take one.'], ['kaouma', 'You eat?'], ['station', 'I have DREAMS, sir.']], again: [['kaouma', 'I fixed the little one’s bib. Nobody saw that.', null, { m: 'soft', g: 'nape' }]] },
      { id: 'bench', x: -820, z: 3.0, name: 'Under the bench', verb: 'Search', coin: true, glint: true, lines: [['kaouma', 'A coin. And a sock.'], ['kaouma', 'I’m keeping the coin.']], again: [['kaouma', 'I’m not touching the sock.']] },
      { id: 'l0', x: 930, z: 4.9, name: 'A folded note', verb: 'Read', letter: 0, glint: true, extra: true, lines: [] }, { id: 'l1', x: -560, z: 4.6, name: 'A letter', verb: 'Read', letter: 1, glint: true, extra: true, lines: [] },
      { id: 'fields', x: -1190, z: 2.6, name: 'Gate to the fields', verb: 'Open', extra: true, glint: true, door: 'fields', open: [['station', 'The gate’s open! Mind the crows. They bite. And they’re not crows.']], lines: [['station', 'That gate goes outside! It stays locked until the trains run again.'], ['kaouma', 'What’s out there?'], ['station', 'Fog, dead trees, my old bicycle. Nothing fun!']] },
      { id: 'gate', x: 1130, z: 2.6, name: 'Ticket gate', verb: 'Buy a ticket', gate: true, lines: [['station', 'Six coins! One ticket to Circle Two! Here you go!', 'Ta-da!'], ['kaouma', 'This says “child”.'], ['station', 'It was cheaper! You’re welcome!'], ['kaouma', 'When’s the train?'], ['station', 'So, funny story. The train is stuck. In the tunnel. With the Station Master. And he’s a little bit angry.'], ['kaouma', 'How angry?'], ['station', 'On fire.'], ['kaouma', 'Great. Where’s the tunnel?']], short: [['station', 'Not quite! It’s six coins. Keep asking around!']] },
    ] },
  ] },
  { id: 'nishoto', name: 'The Man You Killed', steps: [
    { do: 'place', id: 'station' }, { do: 'team', who: [0] }, { do: 'unlock', bits: ALL }, { do: 'save', x: 380 },
    { do: 'talk', guest: { h: 1, x: 690 }, lines: [['nishoto', 'You. This ends here.', 'Freeze!', { m: 'shout', g: 'aim', cam: 'low', and: { kaouma: ['focus'] } }], ['kaouma', 'You should have stayed out of my affairs.', null, { m: 'focus', cam: 'over' }], ['nishoto', 'You KILLED me, Kaouma!', null, { m: 'shout', g: 'lean', cam: 'low' }], ['kaouma', 'You shot first.', null, { m: 'calm', g: 'shrug', cam: 'two' }], ['nishoto', 'I said “freeze” first! THEN I shot!'], ['station', 'Gentlemen? No fighting past the yellow line, please.'], ['kaouma', 'Stay out of it!'], ['nishoto', 'Stay out of it, ma’am!']] },
    { do: 'title', big: 'Nishoto', small: 'Ex-detective. Still mad about it' },
    { do: 'learn', title: 'Parry', rival: true, cue: IN.a | IN.b, goals: [{ text: 'Wait for the gold star, then parry as he swings', keys: 'Space', n: 2, on: e => did(e, 'parry') }] },
    { do: 'talk', guest: { h: 1, x: 690 }, lines: [['nishoto', 'Who taught you THAT?'], ['kaouma', 'You did. Just now.'], ['nishoto', 'Okay. No more warm-up.']] },
    { do: 'save', x: 380 },
    { do: 'duel', anime: 'c1_nishoto', title: 'Beat Nishoto', tip: 'A parry leaves him wide open. Make him pay for it.', hp: 1400, pace: 0.8, keen: true },
    { do: 'talk', guest: { h: 1, x: 700, knee: true }, lines: [['nishoto', 'I’ve taken worse.', null, { m: 'strain', cam: 'tight' }], ['kaouma', 'You’re on the floor.'], ['nishoto', 'I’m resting. My ribs hurt.', null, { m: 'sad', cam: 'close' }], ['kaouma', 'You’re dead. You don’t have ribs.'], ['nishoto', 'Then WHY do they HURT?', null, { m: 'shock', cam: 'tight' }], ['station', 'Oh no. Oh no, no, no. That’s him.', 'HWEEEE!', { cam: 'two', and: { kaouma: ['shock', 'up'], nishoto: ['shock', 'up'] } }], ['kaouma', 'The Station Master?'], ['station', 'He’s got the only train, and he won’t give it back.'], ['nishoto', 'That’s theft of public property.'], ['kaouma', 'You’re still doing that? Down here?'], ['nishoto', 'I need that train too. So. Truce. Until Circle Two.', null, { m: 'calm', cam: 'close', wait: 0.7 }], ['kaouma', 'Fine. You walk in front.', null, { m: 'calm', g: 'cross', cam: 'over' }], ['nishoto', 'So you can hit me from behind? Not a chance.']] },
  ] },
  { id: 'tunnel', name: 'The Flooded Tunnel', steps: [
    { do: 'place', id: 'tunnel' }, { do: 'team', who: [0, 1] }, { do: 'unlock', bits: ALL }, { do: 'save', x: -1010 }, { do: 'title', big: 'Wet feet', small: 'The Flooded Tunnel' },
    { do: 'walk', to: 250, text: 'Into the tunnel', behind: true },
    { do: 'talk', lines: [['kaouma', 'It’s wet.'], ['nishoto', 'Wow. You should’ve been the detective.'], ['kaouma', 'I’ll go first. You hold the flashlight.'], ['nishoto', 'I don’t have a flashlight. I have two guns.'], ['kaouma', 'Then go loudly.']] },
    { do: 'learn', title: 'Switch fighters', goals: [{ text: 'Switch to Nishoto', keys: '2', n: 1, on: e => did(e, 'switch') && e.dmg === 1 }, { text: 'Switch back to Kaouma', keys: '1', n: 1, on: e => did(e, 'switch') && e.dmg === 0 }] },
    { do: 'fight', title: 'They spit', tip: 'These keep their distance. Switch to Nishoto: his pistols work from mid range.', tipKeys: '2', souls: [{ x: 330, hp: 220, kind: 'spit' }, { x: 360, hp: 230, kind: 'spit' }, { x: -330, hp: 230, kind: 'spit' }, { x: 300, hp: 240 }], most: 2, calm: 90 },
    { do: 'talk', lines: [['nishoto', 'It spat on my jacket.'], ['kaouma', 'It’s an improvement.'], ['station', 'Hello, tunnel people! Quick safety message! Somebody parked the luggage carts on a slope.', 'Ding dong!'], ['nishoto', 'Who parks a cart on a SLOPE?'], ['station', 'We may never know! It was me! Please jump!']] },
    { do: 'save', x: -500 },
    { do: 'learn', title: 'Runaway carts', carts: 3.4, goals: [{ text: 'Sidestep or jump over the carts', keys: 'S or W', n: 3, on: e => did(e, 'dodge') }] },
    { do: 'walk', to: 160, text: 'Go deeper, and watch for carts', keys: 'S or W', carts: 3.6 },
    { do: 'talk', hush: true, lines: [['nishoto', 'So why’d you do it? Give up your life, I mean.', null, { m: 'calm', cam: 'two' }], ['kaouma', 'How do you know about that?', null, { m: 'focus', cam: 'close' }], ['nishoto', 'Detective.'], ['kaouma', '...There’s a woman. Monica. I’m getting her back.', null, { m: 'sad', g: 'away', cam: 'tight', wait: 1.3 }], ['nishoto', 'Huh.', null, { m: 'soft', cam: 'close', wait: 0.7 }], ['kaouma', 'What?'], ['nishoto', 'I had “world domination” in my notes. I’ll have to redo the whole board.', null, { m: 'soft', g: 'nape', cam: 'two' }]] },
    { do: 'save', x: 160 },
    { do: 'fight', title: 'Both kinds at once', tip: 'Switch whenever you like. The one who rests keeps his health, and his skills recharge.', tipKeys: '1 2', souls: [{ x: 320, hp: 250 }, { x: -340, hp: 230, kind: 'spit' }, { x: 360, hp: 250 }, { x: 340, hp: 240, kind: 'spit' }, { x: -320, hp: 260 }, { x: 420, hp: 250, kind: 'spit' }, { x: 380, hp: 700, mourner: true }], most: 3, calm: 95 },
    { do: 'walk', to: 1000, text: 'Get out of the tunnel', keys: 'S or W', carts: 3.0 },
    { do: 'talk', lines: [['kaouma', 'You’re not a bad shot.'], ['nishoto', 'Was that a compliment?', null, { m: 'smirk', cam: 'close' }], ['kaouma', 'You missed ME, so. No.', null, { m: 'smirk', cam: 'two' }]] },
  ] },
  { id: 'lamps', name: 'Light in the Fog', steps: [
    { do: 'place', id: 'yard' }, { do: 'team', who: [0, 1] }, { do: 'unlock', bits: ALL }, { do: 'save', x: -1150 }, { do: 'title', big: 'Signals', small: 'The signal yard' },
    { do: 'walk', to: -150, text: 'Follow the glow', behind: true },
    { do: 'talk', guest: { h: 2, x: 640, caged: true }, lines: [['cecilia', 'Excuse me. You two. Yes, the loud ones.', null, { cam: 'close' }], ['nishoto', 'Ma’am, are you in a box?'], ['cecilia', 'I am INSIDE a containment field. It is quite different.', null, { cam: 'close' }], ['kaouma', 'How’d you get in there?', null, { cam: 'close' }], ['cecilia', 'I touched it.'], ['kaouma', 'There’s a sign. It says “do not touch”.'], ['cecilia', 'Yes. That is why I touched it.', null, { cam: 'close' }], ['cecilia', 'The signal lamps hold it shut. Turn them all green, please. Today, if possible.']] },
    { do: 'lamps', title: 'Turn every lamp green', n: 3, start: 0b010, tip: 'Hitting a lamp also changes the ones next to it.' },
    { do: 'talk', guest: { h: 2, x: 640, caged: true }, lines: [['cecilia', 'Adequate. There is a second lock.', null, { cam: 'close' }], ['kaouma', 'You could’ve led with that.', null, { cam: 'close' }], ['cecilia', 'You seemed so pleased with yourself.', null, { cam: 'close' }]] },
    { do: 'save', x: -300 },
    { do: 'lamps', title: 'Four lamps, one up high', n: 4, start: 0b1110, high: 3, tip: 'The last lamp hangs too high to reach. Nishoto can shoot it.' },
    { do: 'talk', guest: { h: 2, x: 560 }, lines: [['cecilia', 'Free at last! I aged a century in there.', 'Finally!', { m: 'smirk', g: 'jump', cam: 'low' }], ['nishoto', 'It’s been four minutes, ma’am. Name?'], ['cecilia', 'Cecilia, Enchantress of the Aether. Formerly.'], ['nishoto', 'Why “formerly”?'], ['cecilia', 'There was a misunderstanding about a royal relic.', null, { m: 'calm', g: 'away', cam: 'close', wait: 0.6 }], ['nishoto', 'You stole it.'], ['cecilia', 'I borrowed it with great enthusiasm.', null, { m: 'smirk', cam: 'close' }], ['kaouma', 'I like her.', null, { m: 'smirk', cam: 'two' }], ['cecilia', 'There is a gate home at the very top of this place. I need your train.', null, { m: 'sad', g: 'up', cam: 'tight', wait: 0.6 }], ['nishoto', 'Everybody needs the train!', null, { m: 'strain', g: 'shrug', cam: 'two' }]] },
    { do: 'team', who: [0, 1, 2] }, { do: 'save', x: 300 },
    { do: 'learn', title: 'Cecilia fights from far away', souls: [{ x: 380, hp: 420 }], goals: [{ text: 'Switch to Cecilia', keys: '3', n: 1, on: e => did(e, 'switch') && e.dmg === 2 }, { text: 'Hit it with her light', keys: 'F', n: 4, on: e => mine(e, 'cL1', 'cL2', 'cL3', 'cH1') }, { text: 'Lift it off the ground when it gets close', keys: 'H', n: 1, on: e => mine(e, 'cU1') }], after: 'Finish it' },
    { do: 'fight', title: 'The yard wakes up', tip: 'Three fighters, one team. Use whoever fits.', tipKeys: '1 2 3', souls: [{ x: 340, hp: 260 }, { x: -340, hp: 260 }, { x: 380, hp: 250, kind: 'spit' }, { x: -380, hp: 250, kind: 'spit' }, { x: 340, hp: 280 }, { x: 420, hp: 270 }, { x: -400, hp: 260, kind: 'spit' }, { x: 400, hp: 740, mourner: true }], most: 3, calm: 85 },
    { do: 'talk', lines: [['station', 'One more signal, way down the track. It’s stuck on red. Nobody’s got arms that long!'], ['nishoto', 'That’s out of range.'], ['cecilia', 'Out of YOUR range.']] },
    { do: 'aim', who: 2, title: 'Light the far signal', word: 'Take aim', again: [['cecilia', 'The wind moved it.'], ['kaouma', 'There’s no wind.'], ['cecilia', 'Hush.']] },
    { do: 'talk', lines: [['cecilia', 'You stood in my way.'], ['nishoto', 'Ma’am, you nearly hit me.'], ['cecilia', 'I said what I said.'], ['station', 'Hi again! The big doors are open! Tiny warning: he put guards on them.'], ['kaouma', 'How many?'], ['station', 'Three! See? I’m getting better at counting!']] },
  ] },
  { id: 'guards', name: 'Three Guards', steps: [
    { do: 'place', id: 'hall' }, { do: 'team', who: [0, 1, 2] }, { do: 'unlock', bits: ALL }, { do: 'save', x: -2130 }, { do: 'title', big: 'Staff only', small: 'The Hall of a Hundred Gates' },
    ...guard('inspector', 'genba', -1350, 1080, 'Inspector Genba', 'Nobody can block that club. Parry it, or sidestep, then hit him.', 'Space', [['genba', 'HALT! Tickets, please!', 'Tickets!'], ['kaouma', 'Here.'], ['genba', 'This is a CHILD ticket.'], ['kaouma', 'Yeah.'], ['genba', 'You are not a child!'], ['cecilia', 'He is, a little.'], ['genba', 'Eleven years I have waited for a real ticket crime! ELEVEN YEARS!']], [['genba', 'Fine! Your ticket is... valid.'], ['genba', 'Could I still punch it? The hole, I mean. I never get to do the hole.'], ['kaouma', 'Go ahead.'], ['genba', 'Best. Day. EVER.', 'Ka-chunk!']]),
    ...guard('clerk', 'dobu', 50, 900, 'Dobu, Lost and Found', 'Break his door. Nishoto’s Beatdown does it fastest. If he runs at you, sidestep.', '2 G', [['dobu', 'Lost and Found is closed.'], ['nishoto', 'We’re just walking through.'], ['dobu', 'Did you lose something?'], ['nishoto', 'No.'], ['dobu', 'Then we’re closed.'], ['nishoto', 'And if we HAD lost something?'], ['dobu', 'Also closed.'], ['kaouma', 'Is that a door? Are you holding a door?'], ['dobu', 'Nobody’s claimed it yet.']], [['dobu', 'You broke my door.', null, { m: 'sad', g: 'down', cam: 'close' }], ['nishoto', 'It wasn’t your door.'], ['dobu', 'It was going to be mine on Thursday.', 'Sniff...']]),
    ...guard('cook', 'hibachi', 1450, 860, 'Hibachi, Snack Cart', 'She throws fire and runs away. Cecilia’s Prism Lance reaches her. A parry sends the fire back.', '3 G', [['hibachi', 'Chestnuts! Hot roasted chestnuts! Very hot! CATCH!', 'Hot hot hot!'], ['cecilia', 'How inconvenient. My sleeve is on fire.'], ['hibachi', 'That’s the free sample!'], ['cecilia', 'Gentlemen, step aside. This one is mine.']], [['hibachi', 'You never even paid for the chestnuts!'], ['cecilia', 'Put it on his tab.'], ['kaouma', 'I don’t have a tab.'], ['hibachi', 'You do NOW, handsome!']]),
    { do: 'talk', lines: [['station', 'He’s right behind that door. Um. Good luck! You three are my favorite passengers.'], ['kaouma', 'We’re your only passengers.'], ['station', 'Still counts!'], ['nishoto', 'Any advice?'], ['station', 'Don’t mention the timetable!']] },
  ] },
  { id: 'boss', name: 'The Station Master', steps: [
    { do: 'place', id: 'hall' }, { do: 'team', who: [0, 1, 2] }, { do: 'unlock', bits: ALL }, { do: 'save', x: 1000 }, { do: 'boss', anime: 'c1_boss' },
  ] },
  { id: 'ride', name: 'All Aboard', steps: [
    { do: 'place', id: 'train' }, { do: 'team', who: [0, 1, 2] }, { do: 'save', x: 0 }, { do: 'ride' }, { do: 'end' },
  ] },
  { id: 'fields', name: 'Outside the Station', steps: [
    { do: 'place', id: 'fields' }, { do: 'team', who: [0, 1, 2] }, { do: 'unlock', bits: ALL }, { do: 'save', x: -2340 }, { do: 'title', big: 'Outside', small: 'The fields around the Fog Station' },
    { do: 'walk', to: -1990, text: 'Look around', behind: true },
    { do: 'explore', title: 'Find the bicycle', coins: 3, tip: 'Three pieces, lost in the fog. Look for glints of light.', ready: 'Take the pieces back to the speaker pole', got: '+1 piece', spots: [
      { id: 'f_pole', x: -1900, name: 'Speaker pole', verb: 'Talk', gate: true, glint: true, short: [['station', 'You came outside! Did you find my bicycle?'], ['nishoto', 'Where did you leave it?'], ['station', 'Everywhere! It’s in three pieces.'], ['kaouma', 'How does a bicycle end up in three pieces?'], ['station', 'I rode it.', 'Crash!']], lines: [['station', 'You found all of her! She’s beautiful!', 'My baby!'], ['nishoto', 'The bell’s rusty, the wheel’s bent, and the seat is a turnip.'], ['station', 'Turnips are very comfortable!'], ['cecilia', 'Do you have legs?'], ['station', 'What a rude question. Thank you for the bicycle!']] },
      { id: 'f_tree', x: -1240, name: 'Crooked tree', verb: 'Shake it', coin: true, kick: 4, glint: true, lines: [['kaouma', 'There’s something shiny up there.'], ['cecilia', 'I could lift it down.'], ['kaouma', 'Or I could hit the tree.']], done: [['kaouma', 'OW!', 'Ding!'], ['cecilia', 'Or you could hit the tree.'], ['nishoto', 'It’s a bell. It’s in the shape of his head now.']], again: [['kaouma', 'The tree won.']] },
      { id: 'l2', x: -760, name: 'A torn page', verb: 'Read', letter: 2, glint: true, extra: true, lines: [] },
      { id: 'f_kenji', x: -260, name: 'Kenji', verb: 'Talk', look: 'kenji', tall: 1.75, coin: true, race: { to: 1000, sec: 9 }, lines: [['kenji', 'People! Real people! I’ve been out here with a lamp and a turnip.'], ['nishoto', 'Is that turnip on a bicycle seat?'], ['kenji', 'It IS the bicycle seat. Tell you what. Touch my far lamp and get back here before mine burns out, and she’s yours.'], ['kaouma', 'You named the turnip?'], ['kenji', 'Her name is Yumi.']], done: [['kenji', 'Wow! Okay. A deal’s a deal. Be good, Yumi.'], ['kaouma', 'I’m not saying goodbye to a turnip.'], ['cecilia', 'Goodbye, Yumi.']], fail: [['kenji', 'Ooh, so close! Lamp’s out. I’ve got more matches, though!']], again: [['kenji', 'Is Yumi eating well?']] },
      { id: 'l3', x: 260, name: 'An oily paper', verb: 'Read', letter: 3, glint: true, extra: true, lines: [] },
      { id: 'f_umbrella', x: 760, name: 'Red umbrella', verb: 'Pick up', glint: true, extra: true, lines: [['kaouma', 'A red umbrella.', 'Squeak!'], ['nishoto', 'It squeaks.'], ['kaouma', 'The old lady’s going to cry.'], ['cecilia', 'And then make you eat again.'], ['kaouma', '...Yeah. I’ll bring it to her.']], again: [['kaouma', 'It’s where the umbrella was.']] },
      { id: 'f_well', x: 1180, name: 'Old well', verb: 'Look inside', coin: true, glint: true, souls: [{ x: 300, hp: 280, kind: 'spit' }, { x: -300, hp: 300 }, { x: 330, hp: 300 }, { x: -340, hp: 280, kind: 'spit' }], lines: [['nishoto', 'There’s a wheel floating in there.'], ['kaouma', 'I’ll get it.'], ['nishoto', 'There are also four people floating in there.'], ['kaouma', '...You get it.', 'Splash!']], done: [['nishoto', 'Got the wheel. And a cold.'], ['kaouma', 'You can’t catch a cold. You’re dead.'], ['nishoto', 'Achoo!']], again: [['kaouma', 'Just water now. Mostly.']] },
      { id: 'l4', x: 1520, name: 'A clean envelope', verb: 'Read', letter: 4, glint: true, extra: true, lines: [] },
      { id: 'f_crow', x: 1830, name: 'Scarecrow', verb: 'Poke it', glint: true, extra: true, souls: [{ x: 320, hp: 320 }, { x: -320, hp: 320 }, { x: 330, hp: 1150, mourner: true }], lines: [['cecilia', 'Please don’t poke that.'], ['kaouma', 'It’s a scarecrow.'], ['cecilia', 'It’s breathing.'], ['kaouma', 'I already poked it.']], done: [['cecilia', 'What did we learn?'], ['kaouma', 'Poke harder.']], again: [['cecilia', 'No.']] },
      { id: 'l5', x: 2120, name: 'A stained diary', verb: 'Read', letter: 5, glint: true, extra: true, lines: [] },
      { id: 'f_edge', x: 2300, name: 'The edge of Circle 1', verb: 'Touch it', glint: true, extra: true, lines: [['kaouma', 'It’s a wall. Made of light.', 'Bzzt!'], ['cecilia', 'The edge of the Circle. You can’t walk out of Limbo.'], ['nishoto', 'Did you try walking harder?'], ['kaouma', 'I’m going to try running.'], ['cecilia', 'Take the train.']] },
    ] },
    { do: 'end' },
  ] },
];
