# Windows app

Wraps the built game (`dist/`) in a window that works without internet and packs it as one installer. `.github/workflows/windows.yml` builds it on a Windows machine, installs it, starts it and checks it.

- `app/`: the window, full screen, Quit game
- `build.mjs`, `installer.nsi`: make `Jigoku-Ascent-Beta-Setup.exe`
- `test.cjs`: starts the installed app and looks at it
