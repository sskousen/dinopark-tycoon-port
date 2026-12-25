# DinoPark Tycoon for modern devices

A new engine for the 1993 DOS game *DinoPark Tycoon*, written in TypeScript with an HTML canvas. It runs in browsers and as an app on Android, macOS and Linux, with touch, mouse and keyboard.

## You need the original game
**This project does not include DinoPark Tycoon. You must obtain the original game legally yourself.** The engine cannot run without its files: the art, sound, music, text and data all come from your own copy, which must be the DOS version 1.04.

The original game is still copyrighted. This repository does not contain its files or say where to download them, and the MIT license here gives you no rights to them. Please do not post game files in issues or pull requests.

This is an unofficial project, not connected with the makers or owners of the game. All rights to the original remain with them.

## Written by AI
**This entire project was written by AI**: Claude, Anthropic's AI model, working in Claude Code. That covers the analysis of the original program, the engine, the tests, the specifications, the guides and this README. A person set the goals, made the decisions and tried the app on a Mac, but did not write the code or the documents.

The simulation is tested against results recorded from the original program, but expect mistakes elsewhere.

| | |
|---|---|
| [docs/MANUAL.md](docs/MANUAL.md) | What each decision does: hiring, dinosaurs, parking, fences, with measured effects |
| [docs/HOW-TO-PLAY.md](docs/HOW-TO-PLAY.md) | Every mechanic with its exact numbers, and a strategy |
| [docs/specs/](docs/specs/README.md) | File formats and rules, detailed enough to reimplement the game |
| `app/` | The game |
| `re/scripts/` | The analysis scripts. Not needed to play |

## Play
Needs Node.js 22 or later.
```
cd app
npm install
npm run dev
```
Open http://127.0.0.1:8093, press **Choose files or zip…** and select everything in the original game folder, or a zip of it. Then press **Play**. The files stay in the browser's storage on that device.

## Tablets and phones
The simplest way is to install it as a web app:

1. Run `npm run build` and put `app/dist/` on a web server **with HTTPS**. Browsers only allow installing and offline play over HTTPS.
2. Open the address on the device.
   - Android (Chrome): menu → *Install app*.
   - iPad or iPhone (Safari): *Share* → *Add to Home Screen*.
   - macOS: Safari *File* → *Add to Dock*, or Chrome *Install*.
3. Copy the game's zip to the device and choose it on the first screen.

For your own private server you can put the original files in a folder beside `index.html`, with an `index.json` listing their names, and open `?data=folder/`. Do not do this on a public site; the game is copyrighted.

## Building the apps
All commands run in `app/`. Results of the desktop builds go to `app/release/`.

| Target | Needs | Command | State |
|---|---|---|---|
| Android 6 or later | JDK 21 and the Android SDK, with `JAVA_HOME` and `ANDROID_HOME` set | `npm run android:apk` | Played in an Android 15 tablet emulator |
| macOS | – | `npm run desktop:build -- darwin-arm64 darwin-x64` | Run on a Mac |
| Linux, Windows | – | `npm run desktop:build -- linux-x64 win32-x64` | Linux run; Windows not tried |
| iPad, iPhone | a Mac with Xcode | `npm run ios:add` once, then `npx cap open ios` | Not tried |

- The Android file is `android/app/build/outputs/apk/debug/app-debug.apk`. It is debug-signed: fine for your own devices, not for a store.
- Mac apps built on another system are unsigned, and Apple silicon refuses them. Sign once on the Mac: `codesign --force --deep --sign - "DinoPark player.app"`
- Change the placeholder id `org.example.dinoparkplayer` in `capacitor.config.json`, `electron/package.mjs` and `android/` before you publish a build.

### Personal build with the game inside
`bash personal.sh` makes Android and Mac apps that contain your game files and start straight away, in `release/personal/`. Set `DINOPARK_DIR` to the original game folder. **Do not publish these builds**: the game is copyrighted.

## Saved games
Saves use the original format, so they can be exchanged with the DOS game. Export them with the *Files and saved games* button; clearing the browser's data deletes them.

## Development
```
DINOPARK_DIR=/path/to/original/game npm test
```
Checks types and compares the simulation with results recorded from the original program (`test/data/`). Without `DINOPARK_DIR`, the folder above the repository is used. `npm run effects` repeats the measurements in the manual.

Python and Ghidra scripts in `re/scripts/` expect their tools in `re/tools/` and write to `re/build/`. Neither folder is in the repository, because the output contains parts of the original program.

## License
[MIT](LICENSE). It covers this repository only, not the original game or its files.
