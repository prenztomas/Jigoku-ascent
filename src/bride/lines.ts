// Everything that is said on the bridge. She has waited so long that she talks to strangers like family.
import type { Hero } from '../engine/moves';
import type { Mood } from '../view/faces';
import type { Gesture } from '../view/freed';
/** who says it, what, and once she is freed the face and the gesture that go with it */
export type Line = [who: 'b' | 'h', text: string, mood?: Mood, does?: Gesture];
export const HELLO: Partial<Record<Hero, Line[]>> = {
  0: [['b', 'You’re late. The rice went cold.'], ['h', 'I don’t know you.'], ['b', 'No. But you’re looking for a woman. I can smell it on you.'], ['b', 'Kaouma? It’s me. I’m so cold.'], ['h', '...That’s her voice.'], ['h', 'Take it out of your mouth. NOW.']],
  1: [['b', 'There you are! Shoes off, dear. You’re dripping on the bridge.'], ['h', 'Ma’am, how long have you been standing here?'], ['b', 'Not long. What year is it?'], ['h', '...Oh boy.'], ['b', 'Detective? Is anybody still looking for me?'], ['h', 'That’s not your voice. Whose is it?']],
  2: [['b', 'Such a pretty dress. Were you going to a wedding too?'], ['h', 'You’re tied to this bridge. Who did that to you?'], ['b', 'Nobody. I tied the knot myself, so he’d know where to find me.'], ['h', 'Then let me cut it.'], ['b', 'DON’T you touch it.']],
  5: [['b', 'Big brother! Wait for me!'], ['h', 'Nice try. My sister’s louder than that.'], ['b', 'Is she? Say something else, then. I learn fast.'], ['h', 'Lady, I’ve got a sword and no patience.'], ['b', 'He said that too. The no patience part.']],
  6: [['b', 'Little one. Do you miss somebody?'], ['h', 'Um... I miss lunch.'], ['b', '...What?'], ['h', 'Your neck is REALLY long. Is that comfy?'], ['b', 'It’s... nobody’s ever asked me that.'], ['b', 'No. You don’t get to be cute. Hold still!']],
};
export const BYE: Partial<Record<Hero, Line[]>> = {
  0: [['b', 'Oh! The floor’s so close.', 'shout', 'hands'], ['h', 'You were a lot taller a minute ago.'], ['b', '...Did I do the voices again?'], ['h', 'Yeah.'], ['b', 'I’m sorry. That was a rotten thing to do to you.', 'hurt', 'chest'], ['h', 'Did you hear her? For real?'], ['b', 'Only through you. You carry her around pretty loud.'], ['b', 'Go on, then. One of us should get to stop waiting.']],
  1: [['b', '...Oh no. Did I bite anyone?'], ['h', 'You clapped me. Between two hands. Like a mosquito.'], ['b', 'With THESE?', 'shout', 'hands'], ['h', 'They were bigger.'], ['b', 'I’m SO sorry.', 'hurt', 'bow'], ['h', 'What was his name? I find people. Used to be my job.'], ['b', 'You know, I can’t remember. Isn’t that awful? ...It’s kind of nice.', 'smirk']],
  2: [['b', '...It’s quiet. I can’t hear any of them.', 'calm', 'chest'], ['h', 'How is it?'], ['b', 'Strange. My feet hurt. I don’t think I’ve sat down since the wedding.'], ['h', 'Then sit. He can come and find a chair.'], ['b', 'Ha! He can bring his OWN chair.', 'smirk']],
  5: [['b', '...Is my hair on fire?'], ['h', 'It was. It’s out now.'], ['b', 'And I yelled at you with your sister’s voice. Oh, I want to crawl under the bridge.', 'hurt', 'chest'], ['h', 'Forget it. You never got the volume right.'], ['b', 'Go walk next to her, will you? Not in front. Next to.']],
  6: [['b', '...You’re still here?'], ['h', 'You fell down. You don’t leave when somebody falls down.'], ['b', 'No. I guess you don’t.'], ['h', 'Your neck’s short again!'], ['b', 'Oh, thank goodness. I couldn’t find a scarf.', 'smirk', 'chest']],
};
export const LAST: Line = ['b', 'Here, give me your wrist. It’s only a loose thread. Pull it if you ever get stuck waiting.', 'smirk'];
/** the three voices in the lanterns, for whoever is in the ring */
export const VOICES: Partial<Record<Hero, string[][]>> = {
  0: [['Kaouma, it’s me!', 'I’m over here!', 'Don’t leave me again'], ['You came!', 'It’s so dark', 'Hold my hand?']], 1: [['Detective, help!', 'You closed my case', 'He’s getting away!'], ['Nobody looked', 'It was the neighbor', 'You promised me']],
  2: [['Come home, Cecilia', 'We forgive you', 'It’s safe up here'], ['Does it still hurt?', 'You were right', 'Come back up']], 5: [['Big brother!', 'You walk too fast!', 'I fell down...'], ['Wait for me!', 'I’m lost', 'Don’t go!']], 6: [['Do you miss me?', 'Come closer', 'Are you scared?'], ['Why isn’t this working?', 'Boo?', 'Please be scared']],
};
export const PLEA: Partial<Record<Hero, string>> = { 0: 'Kaouma... say you’re coming. Just say it.', 1: 'Detective... tell me you found him.', 2: 'You understand, don’t you? Stay with me.', 5: 'Big brother... answer me. Please?', 6: 'Little one... don’t go. Say you’ll stay.' };
