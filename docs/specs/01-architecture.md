# 1. Architecture

16-bit DOS program (Borland C++ 1991, large model), VGA mode 13h, 320×200 with 256 colours. Pixels are not square: show the picture at 4:3. The sound and music drivers are separate resident programs (`SOUNDRV.COM`, MIDPAK) and are not needed for a port.

## Display
- **Background page**: 640×200. Screens put one picture in each half. `scroll` runs from 0 to 320.
- **Frame**: the visible 320 columns are copied from the background, then sprites, text and buttons are drawn on top, then it is shown.
- **Palette**: 256 × 3 values, 6 bits each. It comes from the picture loaded in the **left** half. Exception: the dinosaur list. **Colour 0 is always forced to black.** Pictures placed over a background (`PENS.PIC` parts and others) treat colour 0 as transparent and do not change the palette.
- While a message is open, colours 0x27–0xEF are shown at two thirds brightness.
- Screens fade to black and back in 16 steps.
- Fixed colours used by the interface: 0xF5 white, 0xF7 grey, 0xF9 black text, 0xFD red (stopped clock).

## Timing
The PC timer runs at 18.2065 Hz. Each screen waits a fixed number of ticks per frame:

| Ticks | Screens |
|---|---|
| 1 | park, mall, diner, office, dinosaur mart, top ten after its first 27 frames |
| 2 | real estate, store, bank, status, information pages, auction, award, "nice try" |
| 3 | employment, start menu, credits, top ten opening |

**One game day passes every 20 frames** while the clock is not stopped. The clock is a counter of stop requests; it runs only at zero.

## Main loop, for each frame
1. Copy the background; call the screen's draw function.
2. Wait for the next frame time.
3. Move and draw the ACT actors (document 5).
4. Draw the button bar and the calendar button.
5. Call the screen's event function with (hit area, event): 0 idle, 1 pressed, 2 released, 3 clicked.
6. Show the frame; apply the new scroll position.
7. Handle keys.
8. If the clock runs, count the frame; after 20, run one day.
9. If a quarter is due and the player is not in a shop, run the end of the quarter.

## Input
- Hit areas are searched in the order they were added; the first enabled match wins. A click counts when press and release are on the same area.
- The bar is centred at the bottom: `x = 160 − n·(w+1)/2`, `y = 199 − h`, with the calendar first.
- Original keys: F1 or `/` help, Tab next item, Space click, Esc menu, Ctrl+S sound, arrows move the pointer.
- Holding the mouse button on an empty place scrolls 8 pixels a frame toward that side, or 16 with both buttons.

## Random numbers
Borland `rand()`: `state = state × 0x15A4E35 + 1` (32 bits), result `(state >> 16) & 0x7FFF`. Ranges are taken with `%`.

## Shopping carts
Purchases change a second copy of the state (cash, land, pens, staff, food, stands). The real copy changes only with the OK button. Opening a shop resets the copy, except when coming back from the status page.

## Screen numbers

| No. | Screen | No. | Screen |
|---|---|---|---|
| 0 | Park | 11 | Dinosaur information |
| 1 | Mall | 12 | Extinction theories |
| 2 | Real estate | 14 | Top ten |
| 3 | Employment | 15 | Bank |
| 4 | Diner | 16 | Best Amusement Park Award |
| 5 | Status | 17 | "Nice try" |
| 6 | Office | 18 | Start menu |
| 7 | General store | 19, 20 | Credits |
| 8 | Dinosaur mart | 99 | Quit |
| 10 | Auction | | |

The song for each screen is a byte list at DS:3C91 indexing `DINO5A, DINOCITY, DINOFKEY, EXTINCT, DINOPARK` (.XMI).
