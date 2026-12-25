# 5. Actor scripts

An ACT file may hold small programs that move and animate sprites without help from the game code. Implementation: `port/app/src/engine/actors.ts`.

**16-bit operands are big-endian**, unlike everything else in the game.

## Actor state
Position x, y; speed vx, vy; base sprite; frame; frame count; animation mode, list and list position; frame delay; layer 0–15; visible flag; an optional wait. All actors share 64 variables, which the game also reads and writes to start or observe animations.

## Each frame
1. Every actor that is not waiting runs its script until an instruction waits or the script ends.
2. Unless it is in a timed wait: add the speed to the position, then advance the animation if its delay has passed.
3. Draw visible actors by layer, using sprite `base + frame`. x is a position in the 640-pixel world.
4. Test the waits. If one is met, continue that script at once.

An actor whose script has ended stops animating but keeps moving and stays visible.

## Instruction length

| Code | Operands | Total bytes |
|---|---|---|
| 00–0F, 66, FF | none | 1 |
| 10–3F | i8 | 2 |
| 40–5B | i16 | 3 |
| 5C–65 | i8, i8 | 3 |
| 67–7F | i16, i8 | 4 |
| 80–8F | i8, i16 | 4 |
| 90–AF | i8, i8, jump | 4 |
| B0–CF | i16, i16 | 5 |
| D0–EF | i16, i16, jump | 6 |
| F7 | i8, count, count bytes | 3 + count |
| F0–FE | count, i8, count bytes | 3 + count |

**Jumps** are one byte, relative to the start of the instruction: below 0x80 forward by that amount, otherwise back by `value − 0x7E`.

## Instructions

| Code | Effect |
|---|---|
| 03 | End |
| 05 / 06 / 07 | Animate forward / backward / back and forth over `count` frames |
| 10 | Layer |
| 11 | Frame; stops the animation |
| 12 | Visible 0/1 |
| 14, 15 | vx, vy |
| 16 | Variable = 0 |
| 17 | Jump |
| 18 | Movement delay. Has no effect in the original |
| 1A | Frame delay, in units of 2 ticks |
| 1B, 1C | Base sprite, frame count |
| 40, 41 | x, y |
| 47 | Tag |
| 4E | Wait that many ticks |
| 5D, 61 | Variable = value, variable += value |
| F2 / F4 | Frame list, repeated forward / backward |
| F3 / F5 | Frame list, once forward / backward |
| F6 | Random frame from a list |

Frame lists end at the first negative byte.

| Condition | Wait | Jump if |
|---|---|---|
| Animation finished (modes 05–07) | 04 | – |
| Frame = p | 19 | 5E |
| Variable p = 1 | 1D | 5F |
| Variable p = 0 | 1E | 60 |
| Variable p = q | 5C | 90 |
| x = p, y = p | 45, 46 | 66, 67 |
| x < p, x > p | 4A, 4B | 6B, 6C |
| y < p, y > p | 4C, 4D | 6D, 6E |
| x = p or / and y = q | B1 / B2 | D0 / D1 |
| x < p or / and y < q | B4 / B5 | D3 / D4 |
| x > p or / and y > q | B6 / B7 | D5 / D6 |
