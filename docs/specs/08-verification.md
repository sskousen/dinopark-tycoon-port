# 8. Verification

## Simulation: compared with the original machine code
`port/re/scripts/oracle.py` runs functions of the real `DINOPARK.EXE` in a processor emulator (Unicorn) on random game states and stores the results. `port/app/test/differential.test.ts` gives the same states and the same random seed to the port and compares **every field**.

- 12 of 12 routines agree: the complete **day** and **quarter end** (360 cases each), and separately visitors, concessions, food spoilage, feeding, wages, warnings, disasters, escapes, eating neighbours and births (60 each).
- 1,320 cases are part of the tests. A separate run of 5,500 cases with another seed also agreed.
- Cases that trigger faults 2 and 3 of document 7 are left out, because the original result is undefined there.

Not covered this way: the shops, the bank, the auction, the sale of the park and everything drawn on screen. Those were ported by reading the code.

## Saved games
Both shipped saves load, are written again and load with the same content. Damaged files are refused.

## Graphics and data
All PIC, ACT and ABT files decode, except picture 3 of `F6BG.PIC`, which the game never uses.

## The port in a browser
Played by script in Chrome with the original files: all screens opened, land, fences, staff, food and dinosaurs bought, an auction won, a game saved and loaded, bankruptcy, park sale, high score, touch taps and dragging, portrait and landscape, import from a zip. An accelerated run of more than 14 game months had no errors.

## Packages
- Android: played in an Android 15 tablet emulator with touch and mouse input: import through the system file picker, buying land, dragging the park, Back button, saving with the on-screen keyboard, restart and load, sharing a save.
- macOS: run by the owner on a Mac, who reported that it seems to work fine.
- Linux desktop: imported the files, started a game and reached the mall.

## Not verified
- **No side-by-side comparison with the original program running**, as no DOS emulator was available. Positions, colours and timing come from reading the code. Small visual differences are possible.
- **iOS and Windows packages have not been built.**
- Safari, Firefox and physical tablets are untested.
- Music uses a simple built-in synthesiser. It plays the right notes, but does not sound like an AdLib or MT-32.
