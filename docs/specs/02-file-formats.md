# 2. File formats

Working decoders: `port/app/src/data/assets.ts`, `src/sim/save.ts`, `src/engine/music.ts`.

## PIC – pictures
```
char[4] "UNCP"
u32     offset[n]        positions counted from the start of the file; the table starts at byte 4
```
The number of pictures is `offset[0] / 4 − 1`. Each picture:
```
u32 length   u16 width   u16 height   u8 palette[768] (0–63)   u16 packedSize   data
```
Rows are stored with an even length (`width + (width & 1)`). Pictures up to 0x40 wide are stored raw. Wider ones use run lengths: a byte `b < 0x80` is followed by `b + 1` literal bytes; otherwise the next byte repeats `257 − b` times.

`FONT.PIC` holds two fonts as 16×16 grids of 8×8 cells, in character code order. A letter's advance is its rightmost used column + 1, plus 1. An empty cell advances half the widest letter plus 1. Line heights are 8 and 6.

## ACT – sprites and animation scripts
```
char[4] "UNC2" or "UNCS"
u16 sprites
u32 size                 only in UNC2
u16 actors   u16 actorBytes
```
Each sprite: eight 16-bit values `w, h, x0, x1, y0, y1, controlLength, pixelLength`, then the control bytes, then the pixels. Control byte: `0` ends the sprite; bit 7 moves to the next row first; the low 6 bits are a count; bit 6 set copies that many pixels, clear skips them.

Then for each actor: `u16 length` and its script. **Numbers inside scripts are big-endian** (document 5). A table of u32 offsets follows and can be ignored.

## ABT – sound effects
```
u16 samples   u16 rate (Hz)   u8 block (0x20)   u8 2   u16 0x80   u8 firstSample
```
8-bit unsigned samples, packed. For each code byte `b`:

| b | Meaning |
|---|---|
| bit 7 set | one sample with value `(b << 1) & 255` |
| bit 6 set | repeat the last sample `b & 63` times |
| otherwise | a block of `block` differences. `b >> 4` selects 1, 2 or 4 bits each; step = `(b & 15) + 1` |

With `half = 2^(bits−1)`, a code below `half` subtracts `step × (half − code)`, others add `step × (code − half + 1)`. Limit the result to 0–255. The highest bits come first.

## XMI – music
Standard Miles XMIDI: find the `EVNT` chunk. A delay is the sum of consecutive bytes below 0x80. Note-on events carry a variable-length duration and there are no note-offs. The clock is 120 Hz. Controllers 116 and 117 mark loops. Songs repeat.

## STRINGS.DAT
`u32 offset[228]`, then text lines. Placeholders are those of `printf`.

## VARS.DAT
90 values, `i32`. See document 3.

## TOPTEN.DAT
10 records of 25 bytes: name (21 bytes, zero-terminated) and `u32` score. If the file is missing, every name is "MECC" with scores 100,000 down to 10,000.

## DINOSG.nnn – saved games
4,051 bytes. Header of 42 bytes: `"DINOSG"`, name (30 characters at byte 6), `"1.04"` at byte 37. Then the fields in this order, without padding:

| Offset | Field | Type | Count | DS |
|---|---|---|---|---|
| 42 | monthVisitors | i32 | 1 | 70EA |
| 46 | month | i16 | 1 | D06A |
| 48 | year | i16 | 1 | D068 |
| 50 | season | i16 | 1 | D066 |
| 52 | weekInQ | i16 | 1 | C2CD |
| 54 | escaped | i16 | 1 | 70E8 |
| 56 | quarterPending | i16 | 1 | C349 |
| 58 | yearEnd | i16 | 1 | C347 |
| 60 | day | i16 | 1 | 62B8 |
| 62 | tickets | i32 | 60 | CF5F |
| 302 | price | i32 | 60 | CE6F |
| 542 | speciesCount | i16 | 20 | C34F |
| 582 | unk377 | u8 | 48 | C377 |
| 630 | hFood | i16 | 60 | CD7F |
| 750 | hGift | i16 | 60 | CD07 |
| 870 | hClerk | i16 | 60 | CDF7 |
| 990 | foodInc | i32 | 60 | CC17 |
| 1230 | giftInc | i32 | 60 | CB27 |
| 1470 | foodCost | i32 | 60 | CA37 |
| 1710 | giftCost | i32 | 60 | C947 |
| 1950 | salaries | i32 | 60 | C767 |
| 2190 | dinoCost | i32 | 60 | C677 |
| 2430 | improve | i32 | 60 | C587 |
| 2670 | adCost | i32 | 60 | C497 |
| 2910 | dinoFood | i32 | 60 | C3A7 |
| 3150 | dinoSales | i32 | 60 | C857 |
| 3390 | admissions | i32 | 4 | C337 |
| 3406 | stock | u8 | 20 | BE94 |
| 3426 | monthStart | i32 | 1 | 70F0 |
| 3430 | cash2 | i32 | 1 | BE34 |
| 3434 | cash | i32 | 1 | 5C6C |
| 3438 | lastProfit | i32 | 1 | 70F4 |
| 3442 | pens | pen | 10 | 439C |
| 3642 | pens2 | pen | 10 | BA8A |
| 3842 | land | i16 | 1 | 70E6 |
| 3844 | land2 | i16 | 1 | BE0A |
| 3846 | prevScreen | i16 | 1 | 3C68 |
| 3848 | screen | i16 | 1 | 3C60 |
| 3850 | hungry | i32 | 1 | 70F8 |
| 3854 | food | i16 | 9 | 70CC |
| 3872 | stands | i16 | 4 | 70DE |
| 3880 | staff | i16 | 6 | 70C0 |
| 3892 | auctionDays | i16 | 1 | 70EE |
| 3894 | yearStart | i32 | 1 | 70FC |
| 3898 | ads | i16 | 4 | 6956 |
| 3906 | loan | i32 | 1 | C327 |
| 3910 | intro | u8 | 1 | C326 |
| 3911 | overfed | u8 | 1 | C325 |
| 3912 | warnings | u8 | 1 | C2C8 |
| 3913 | disasters | i16 | 1 | C2C6 |
| 3915 | gifts | i16 | 1 | C323 |
| 3917 | decor | i16 | 10 | C30F |
| 3937 | plantAge | i16 | 1 | C30D |
| 3939 | stopCount | i16 | 1 | 3D1D |
| 3941 | stopped | i16 | 1 | 3C6A |
| 3943 | closureDays | i16 | 1 | C309 |
| 3945 | closureKind | i16 | 1 | C307 |
| 3947 | sickType | i16 | 1 | C305 |
| 3949 | sickDays | i16 | 1 | C303 |
| 3951 | visitors | i32 | 1 | C34B |
| 3955 | queueRaw | i16 | 26 | C2D1 |
| 4007 | dow | i16 | 1 | 7101 |
| 4009 | auctionItem | i16 | 1 | 6D3A |
| 4011 | auctionsLeft | i16 | 1 | C298 |
| 4013 | auctionShown | u8 | 20 | C270 |
| 4033 | food2 | i16 | 9 | BB52 |

- A **pen** is 20 bytes: ten `i16`: tag, x, y, x2, y2, fence (−2 not owned, −1 none, 0 wood, 1 chain link, 2 cement), electricity, species (−1 empty), count, marked for auction. Take the first five from DS:439C, not from the file.
- Histories are 5 years × 12 months, with the current year first.
- The two saves shipped with the game contain leftover memory in unused fields, including the list of animals already auctioned. Do not trust those; the game clears them at the next quarter.
