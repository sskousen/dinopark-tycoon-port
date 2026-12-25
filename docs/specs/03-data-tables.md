# 3. Data tables

## VARS.DAT

| Index | Value | Meaning |
|---|---|---|
| 0 | 5000 | Starting cash, starting debt, loan unit |
| 1 | 350 | Starting ticket price, cents |
| 2, 3 | 2, 1 | Daily mood: middle and spread |
| 4–7 | 250, 500, 750, 1250 | Bonus of fliers, newspaper, radio, TV, in 1/10,000 |
| 8 | 100 | Base visitors |
| 9, 10 | 10, 10 | % per species, % per species with two or more |
| 11–13 | 0, 10, 20 | % for appeal class 0, 1, 2 |
| 14–16 | 100, 125, 150 | % for average fence wood, chain link, cement |
| 17–24 | 250, 200, 500, 100, 750, 50, 975, 25 | Four pairs: highest price, visitors % |
| 25–36 | 100, 66, 33, 66, 100, 66, 33, 66, 100, 66, 33, 66 | % by season × 3 + land (desert, plains, marsh) |
| 37, 38 | 20, 35 | Capacity without parking, capacity per lot |
| 39 | 50 | Visitors per guard |
| 40 | 5 | Not used by the simulation |
| 41 | 20 | % of visitors lost per hungry week |
| 42 | 100 | Spending when stands are overcrowded, cents |
| 43 | 500 | Highest spending, cents |
| 44 | 400 | Visitors per stand at which spending reaches 0 |
| 45, 46 | 80, 80 | Supplies, % of food and gift income |
| 47–49 | 25, 10, 5 | Monthly meat spoilage %, small to large |
| 50–58 | 50, 25, 0, 0, 25, 50, 25, 0, 25 | Monthly plant spoilage %, size × 3 + land |
| 59–67 | 0, 0, 1, 1, 0, 0, 0, 1, 0 | Plants grown per seed, size × 3 + land |
| 68–71 | 25, 25, 50, 100 | Not used by the simulation |
| 72 | 25 | Birth % |
| 73 | 100000 | Visitors per quarter one manager handles |
| 74–76 | 1250, 1000, 750 | Escape chance for wood, chain link, cement, in 1/10,000 |
| 77 | 5 | Subtracted for electricity |
| 78 | 3 | Pens per maintenance worker |
| 79 | 37 | Income tax % |
| 80 | 165 | Monthly payment per started 5,000 of debt |
| 81 | 25 | Monthly seed loss % |
| 82 | 15 | Not used by the simulation |
| 83 | 5000 | Highest debt |
| 84, 85 | 10, 5 | Points lost without a guide; points per extra guide |
| 86 | 100000 | "Rich" limit |
| 87 | 5 | Disaster % |
| 88, 89 | 10000, 1000 | Repaving per lot, licence per dinosaur |

## Tables in the executable (DS offsets)

| Offset | Type | Contents |
|---|---|---|
| 3C91 | u8 × 21 | Song of each screen |
| 3CA5 | 8 bytes each | Buttons: id, sprite, far pointer to the help text. Count at 3D15 |
| 42FA | | Ground lines in the park |
| 439C | 20 bytes × 10 | Pens: tag, x, y, x2, y2, … |
| 4466 | u8 × 10 | Drawing order: low 4 bits pen, high bits flags |
| 4470, 475A, 4A28 | | Electric sparks, visitors' path points, parking spaces |
| 4550 | 26 bytes × 20 | Species, below |
| 5492, 5496, 549C | | First picture of each fence, road positions, plants in pens |
| 54C4–5514 | | Positions of decorations and stands |
| 58A6 | hit area × 7 | Mall |
| 5A4C | i16 × 3 | Land prices |
| 5A52 / 5B32 / 5AA2 / 5BD2 | hit area × 3 / 10 / 9 / 8 | Real estate, pen plan, employment, diner |
| 5D85 | 0x36 bytes × 6 | Jobs: i16 monthly pay, far pointer to the name at +2 |
| 5EF5 | u16 × 9 | Food prices: meat, plants, seeds × small, medium, large |
| 6208 / 62F0 / 6370 | hit area × 11 / 8 / 6 | Office desk, guide menu, ledger tabs |
| 62BC | i16 | Coins dropped per session. Positions follow at 62BE |
| 63D4 | u8 × 5 | Graph colours |
| 68EC, 6900 | far × 5, i16 × 5 | Hit areas of the store pages and their number |
| 693E | i16 × 4 | Food stand, restrooms, gift stand, parking |
| 6946 | i16 × 4 | Wood, chain link, cement, electricity |
| 695E | i32 × 4 | Advertising |
| 6D3E–6DFA | | Auction: bidder positions and sprites, phrases, mouth movements |
| 7113 | u8 × 13 | Days of each month |
| 7122 | i8 × 30 | Three neighbours for each pen, −1 = none |

**Hit area**, 16 bytes: `i16 x0, y0, x1, y1, id`, far pointer to help text, `i16` enabled. x runs to 639.

**Species**, 26 bytes: far pointer to name; far pointer to drawing routine; `i16` x offset, y offset, movement delay, frame delay, food per week, diet (0 meat, 1 plants), appeal class; `i32` price. The values are listed in `../HOW-TO-PLAY.md`. The animations of the drawing routines are frame lists at 4A50–5456; see `app/src/screens/park.ts`.

Far pointers are stored as offset, then segment, before relocation. Position in the program image = segment × 16 + offset.

## Price summary

| | |
|---|---|
| Land | desert 500, plains 1,000, marsh 750 |
| Fences | 1,000 / 2,500 / 5,000, electricity 1,000 |
| Buildings | food 5,000, restrooms 1,000, gifts 7,500, parking 10,000 |
| Ads | 750 / 2,500 / 10,000 / 50,000 |
| Meat, plants, seeds | 25/75/100, 12/18/25, 1/5/9 |
| Pay | maintenance 1,400, vet 1,800, guard 1,250, guide 900, operator 1,100, manager 2,400 |
