# DinoPark Tycoon 1.04 – reimplementation specification

Enough detail to rebuild the game around its **original data files**. None of the game's art, sound or text is reproduced here.

| File | Contents |
|---|---|
| [01-architecture.md](01-architecture.md) | Program structure, main loop, timing, display, input |
| [02-file-formats.md](02-file-formats.md) | PIC, ACT, ABT, XMI, STRINGS, VARS, TOPTEN, CFG and saved games |
| [03-data-tables.md](03-data-tables.md) | Tables inside `DINOPARK.EXE` and the meaning of every value in `VARS.DAT` |
| [04-simulation.md](04-simulation.md) | The economy, in exact order, with rounding |
| [05-actor-scripts.md](05-actor-scripts.md) | The animation language in ACT files |
| [06-screens.md](06-screens.md) | Every screen: pictures, buttons, behaviour |
| [07-original-bugs.md](07-original-bugs.md) | Mistakes in the original and what the port does about them |
| [08-verification.md](08-verification.md) | What was checked, how, and what was not |

**Where code and text differ, the code in `port/app/src` is the reference.** `src/sim/sim.ts` is the tested version of document 04.

## Conventions
- "DS:xxxx" is an offset in the data segment of the executable. File position = MZ header size + 0x2FD3 × 16 + offset. The file must be 268,128 bytes with `1.04` at DS:3D21.
- Numbers are little-endian unless stated. `i16`, `u8` and so on give type and width.
- Function addresses are written `segment:offset`, with segments 0x1000 higher than in the file, as Ghidra shows them.
