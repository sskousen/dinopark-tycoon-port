# 4. Simulation

The tested implementation is `port/app/src/sim/sim.ts`, a port of code segment 391F. Integer division truncates. `V[n]` is a value from `VARS.DAT` (document 3), `r%n` a random draw. **Draw order matters** if you want identical results to the original. `quarters = year×4 + month/3`, counted from 0 and **doubled while cash > V86**.

The player-facing explanation, with tables and examples, is `../HOW-TO-PLAY.md`. This document fixes order and formulas.

## Day
1. Weekday +1. Stop if the clock is stopped.
2. Sickness: if nobody is sick, `quarters > 8` and `r%30 = 0`, a random employee is away for 7 days (staff −1). Otherwise count down and return them.
3. Count down a closure. Day of month +1.
4. **Visitors**, **auction countdown** (at 0, settle unsold animals), **concessions**. Store the number of stands in the history.
5. On the last day of the month: **month end**.
6. Every 7th day: **week end**.
7. In the middle of the month: warn if cash < next loan payment + half the monthly wages and credit is left. In February and August, with no vet, pen 1 occupied and `quarters > 4`: set over-eating.
8. Remove cash above 200,000,000.

## Visitors
```
mood  = V2 + r%(2·V3+1) − V3
v     = V8
for each species owned:            v += v·V9/100;  if two or more of it: multi++
repeat multi times:                v += v·V10/100
for each occupied pen i:           v += v·V[11 + appeal(species number i)]/100      (pen index: original bug)
if v = 100: v = 0
limit = (parking ? V38·lots : V37)·mood;   v = min(v, limit)
v = v·(10000 + sum of V4..V7 for active ads)/10000
v = v·V[14 + average fence]/100            0 if the sum of fence values is negative or no pen is occupied
v = v·tier/100                             price ≤ V17→V18, ≤ V19→V20, ≤ V21→V22, ≤ V23→V24, else 0
v = v·V[25 + season·3 + land]/100
pct = (V39·guards < v) ? 90 : 100
pct = guides ? pct + V85·min(guides−1, occupied pens) : pct − V84
v = v·pct/100
v = v·(100 − V41·min(hungryDays/7, 5))/100
v = 0 if there are no employees, or the park is closed
```
Income `v·price/100` (prices in cents). People shown in the park: `min(32, v/V2)`.

## Concessions (food, then gifts)
Nothing without operators. With `Q = V44/4`, `D = V43/4`, `per = v/stands`:
```
spend = per = 0 ? 0 : per ≤ V44 ? V43 − D·(per/Q) : V42            cents per visitor
e = operators/stands, extra = operators%stands
a = e ? spend + D·(e−1) : 0;   b = extra ? spend + D·e : spend
spend = (a·(stands−extra) + b·extra)/stands
if spend: spend += r%100 − r%100
limit to 0..V43;   revenue = v·spend/100;   supplies = revenue·V45/100 (gifts V46)
```
**Splitting operators** between `f` food and `g` gift stands: while operators remain, give f and g; when fewer than f+g are left, food gets the larger half. During a food closure all operators sell gifts; food income is then left out of the ledger but, as in the original, the operators' food share still counts toward cash.

## Month end
1. Store tickets and price in the history.
2. For each size i: meat spoils V[47+i]%. Plants grow `V[59+i·3+land]·seeds[i]`, at most 999. Plants spoil V[50+i·3+land]%. Seeds spoil V81%.
3. Loan: payment `p = ceil(loan/V0)·V80`. Take p from cash; if p < loan, subtract `loan/100` from p; loan −= p. **If cash < 0: game over.**
4. Decorative plants age by a month, up to 24. Month +1. After March, June, September and December the quarter end becomes due.

## Week end
1. **Wages**: rounds over the six jobs. Each round pays one person of each job `salary/4` if that is less than cash; otherwise everyone unpaid in that job leaves. A sick employee is paid.
2. **Feeding**: a vet clears over-eating. Need per diet = Σ appetite × count, ×1.5 when over-eating. Take from small, medium, large. No employees, or anything missing: hungry days +7 (else 0), and with chance 1/3 a warning.
3. **Warnings**, each at most once a quarter with chance `100·week/12`%: no guide; and, if `quarters > 8` and V39·guards < visitors, half of all food is destroyed.
4. **Disasters** (below).
5. **Escapes** if `quarters > 3`. **Eating neighbours** if hungry days > 28 and `quarters > 6`.
6. Week of the quarter +1. Neglect: without maintenance and `quarters > 2`, +1 up to 5, else 0.

## Escapes
1. Every occupied pen without a fence empties. Stop early once the number of escaped animals reaches `quarters`.
2. If anything has escaped this quarter, stop.
3. For fence kinds none, wood, chain link, cement, and each pen of that kind: chance in 10,000 = `((V[74+kind] − (electric ? V77 : 0))/12)·week`. The first breakout in a kind ends that kind; no further kinds are tried.
4. If nothing escaped: with chance `safe·100/V78 − 100·maintenance` percent, the first occupied pen breaks out.

A breakout removes all animals, the fence and the electricity.

## Eating neighbours
For each meat-eating pen, look at its neighbours (DS:7122, three per pen, −1 ends). The first occupied neighbour with a lower appeal class loses one animal. At most one meal a week.

## Disasters
Only if cash ≥ V86. On the first of July (month 6, day 0): V89 per dinosaur, if affordable. On the first of February: V88 per parking lot. Then choose a starting bit `1 << r%8` and try up to eight bits, doubling each time. Attempt i needs `quarters ≥ i + 5`, a bit not used this quarter, and `r%100 < V87`. The first success ends the search.

| Bit | Event |
|---|---|
| 1 | Lawsuit `1000·(r%20 + 10)` if something escaped this quarter |
| 2 | If `r%2 = 0`: plague kills `(r%dinosaurs)/(vets+1)`, from the first pens on |
| 4 | Theft of the most expensive species' animal; with guards only if `r%guards = 0` |
| 8 | Food stands closed for 7 days, if there are any |
| 16, 32 | Park closed for 7 days |
| 64, 128 | Nothing |

## Quarter end
1. quarters +1. Season message.
2. If `quarters > 6` and V73·managers < visitors of the quarter, a random employee leaves.
3. Clear ads. Up to 4 new auction items. Marked pens each hand over one animal.
4. **Escapes** check.
5. Restock the mart. Next season.
6. After December: **tax** `V79`% of the cash gained since the last year end; move the histories back a year; **births**; go to the office. A birth needs count > 1, `r%100 < 50/(count−1)` and `r%100 < V72`.
7. Open the auction for 14 days if any owned pen has fewer than two animals.
8. Reset week, escapes, warnings and disasters.

## Auction
```
competition = ((2000 − 100·species owned)·7500/2000)/100 + 25        percent
limit       = price·(r%50 + 50)/100        first bid = price/2
next bid    = (bid·105/100 rounded down to 50), at least bid + 50
```
- A rival is ready at first with chance `competition`; again after each player bid. For the player's own animal, rivals bid while the price is below the limit; otherwise after each rival bid another follows with chance 1/2. The same bidder never bids twice in a row.
- Two calls ("once", "twice") of 20 frames without a bid end the sale.
- Own animal sold: 90% of the final bid. Never offered because the player stayed away: `price·(r%50+50)/100` for each, total minus 10%.

## New game and prices
Cash and debt V0; all four ticket prices V1; no land. Credit: `min(V0, V83 − debt)`. Selling the park: for each owned pen `landPrice·(year+10)/10`, for each occupied pen one animal's price, minus the debt.
