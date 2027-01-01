# 地獄 Jigoku Ascent

A martial arts fighting game set in the Japanese Hells, played in the browser. This is a beta: a story through the first four Circles, and a training ground with every playable fighter.

**Play it:** https://prenztomas.github.io/Jigoku-ascent/

## Publishing a change

Anything that lands on the `main` branch is tested, built and published to the link above by itself, usually within a few minutes. The [Actions tab](https://github.com/prenztomas/Jigoku-ascent/actions) shows whether it worked. If a build fails, the last good version stays online.

## Running it on a computer

Needs [Node.js](https://nodejs.org) 22 or newer.

```
npm install
npm run dev      # play it locally while editing
npm test         # check the fight rules
npm run build    # make the finished site in dist/
```

The finished site is plain files with no server and no outside services, so `dist/` can be hosted anywhere.

## Where things are

- `src/engine`: the fight itself, frame data and rules
- `src/view`: 3D drawing, effects, physics and sound
- `src/game`: controls, the training dummy and cut-ins
- `tools`: scripts that build the character models and test the game

This repository is public. Keep unreleased story, concept art and design notes out of it.

Third-party licenses are in `public/third-party-licenses.txt`.
