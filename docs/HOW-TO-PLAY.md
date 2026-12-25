# DinoPark Tycoon: how every mechanic works

**Looking for the effect of one decision, such as hiring a guard or building a lot? See [MANUAL.md](MANUAL.md).**

This guide explains what the game actually calculates. The numbers come from `DINOPARK.EXE` 1.04 and `VARS.DAT`, not from guesswork: the port's simulation gave the same results as the original machine code on thousands of random test cases (see `specs/08-verification.md`).

`⌊x⌋` means "rounded down". The game uses whole numbers and rounds down after nearly every step.

## 1. The short version

1. You start with $5,000, all of it borrowed. The loan costs $165 a month.
2. Buy one or two plots, a fence, a dinosaur and its food, hire someone, then press the park button. Time does not run until you do.
3. Keep **at least one employee** or nobody can visit and nobody feeds the dinosaurs.
4. **Set tickets to $2.50** (office → ledger → Visits). It earns the same at the gate as $5.00 with twice the visitors, and those visitors also buy food and gifts.
5. Avoid prices between the steps. The starting price of $3.50 draws no more people than $5.00 does.
6. Buy the cheapest size of dinosaur food. All sizes feed equally.
7. Hire a tour guide first. Guards, managers and most maintenance staff cost more than they bring in.
8. Skip electricity. It lowers the escape chance by a tenth of a percentage point at best, and not at all on cement.
9. Collect different species first, then pairs.
10. If you owe money, never let your balance go below zero when a loan payment is taken. That ends the game.

## 2. Time

Quarter numbers in this guide count from the start of the game: the fifth quarter is winter of year 2. While you have more than $100,000 every such limit arrives in about half the time.

| Unit | Length |
|---|---|
| One day | 20 screen updates, about 1.1 seconds in the park or mall |
| Month | 28–31 days, no leap years |
| Week | 7 days: wages, feeding, breakdowns |
| Quarter | 3 months: Winter (Jan–Mar), Spring, Summer, Fall |

A full year takes about 7 minutes of park time. In the store, the real estate office and the employment office days pass two to three times slower, because those screens update less often.

**When the clock stops.** The balance is **red** while the clock is stopped and white while it runs. It stops in the office, the bank, the status page, the dinosaur guide, the auction, and while you place things on the pen plan. It keeps running inside shops, but the end of a quarter waits until you leave.

**What happens when**

| When | What |
|---|---|
| Every day | Visitors arrive, tickets and concessions are paid |
| Every 7th day | Wages, feeding, warnings, disasters, escapes |
| Middle of the month | Warning if you may not cover the coming bills |
| End of month | Food spoils and grows, loan payment |
| End of quarter | Ads end, auction opens, marked dinosaurs leave, fences are checked, the mart restocks |
| End of year | Income tax, births, office summary |

## 3. Money

**The loan.** The bank lends at most $5,000 in total. Each month you pay $165. Of that, 1% of the debt ($50 at first) is interest and the rest repays the loan. At the bank you can pay off up to $5,000 at once.

**Losing.** After the monthly loan payment, a negative balance means the bank takes the park. This check happens **only while you have a loan**. With no loan, a negative balance is not fatal, though wages and shopping stop.

**Income tax.** At the end of December you pay 37% of the amount your cash grew since the previous year end. Money spent before New Year is not taxed.

**Fees for rich parks (cash $100,000 or more)**
- $1,000 per dinosaur on 1 July.
- $10,000 per parking lot on 1 February.
- Each is only charged if that date is also a weekly pay day, which happens about one year in seven.

**The $200 million limit.** Cash above $200,000,000 is discarded.

**Free coins.** On the status page a hand sometimes drops a coin. Click it for $1.

## 4. Land

| Land | Price per plot | Winter | Spring | Summer | Fall |
|---|---|---|---|---|---|
| Desert | $500 | 100% | 66% | 33% | 66% |
| Plains | $1,000 | 66% | 100% | 66% | 33% |
| Marsh | $750 | 33% | 66% | 100% | 66% |

The percentages multiply your visitors. Over a year all three average about 66%.

- The first purchase fixes the land type for the whole park. There are 10 plots.
- Land also decides which seeds grow and how fast plants spoil (section 7).
- The guide lists a "climate" for each dinosaur. **It has no effect in the simulation.**

## 5. Visitors: the full calculation

Every day the game starts from 100 and applies these steps in order:

1. **Species:** +10% for each different species you own, compounding.
2. **Pairs:** +10% again for each species of which you own two or more.
3. **Appeal:** +0%, +10% or +20% for each occupied pen. Because of a programming mistake this depends on the **pen's number**, not on the animal inside it:

   | Pen | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
   |---|---|---|---|---|---|---|---|---|---|---|
   | Bonus | 10% | 10% | 10% | 20% | 0% | 10% | 0% | 20% | 10% | 10% |

   So fill pens 4 and 8 early, and pens 5 and 7 last.
4. A park with no dinosaurs gets 0.
5. **Parking limit:** a daily mood of 1, 2 or 3 times 20 without a parking lot, or times 35 × lots. This is a hard cap on the result so far:

   | Lots | 0 | 1 | 2 | 3 |
   |---|---|---|---|---|
   | Most visitors before the next steps | 20–60 | 35–105 | 70–210 | 105–315 |

6. **Advertising:** the bonuses add up. Fliers +2.5%, newspaper +5%, radio +7.5%, TV +12.5%.
7. **Fences:** by the average fence around occupied pens. Wood ×1.00, chain link ×1.25, cement ×1.50. The average is rounded down, so one wooden pen among cement ones costs you the bonus. An occupied pen with no fence pulls the average down further.
8. **Ticket price** (section 6).
9. **Season and land** (section 4).
10. **Security:** if guards × 50 is less than the visitors so far, −10 points.
11. **Tour guides:** no guide −10 points. The first guide removes that. Each further guide adds +5 points, up to one extra guide per occupied pen.
12. **Hunger:** −20% for each week in a row without enough food. After five weeks nobody comes.
13. No employees at all, or the park closed: 0.

Everything after the parking limit still multiplies the result, so price, fences and guides can lift you well above it.

**Example.** Plains, spring, 3 species, no pairs, in pens 1, 2 and 4, wooden fences, one lot, $2.50 tickets, one guide, three guards. 100 → 133 (species) → 146, 160 and then 192 (pens). Parking on an average day limits that to 70. Ticket price ×2 = 140 visitors, or $350 at the gate.

## 6. Ticket price

You set one price for each season, from $0.50 to $9.50, in steps of $0.50. A season is locked once it has started.

| Price up to | Visitors | Gate income per 100 possible visitors at that price |
|---|---|---|
| $2.50 | 200% | $500 |
| $5.00 | 100% | $500 |
| $7.50 | 50% | $375 |
| $9.75 | 25% | $237 at $9.50, the highest you can set |

Only the top price of each step makes sense. **$2.50 is the best price** as soon as you have concessions, since twice as many people buy food. One cost comes with it: more stands, to keep crowds small. The starting price is $3.50, which is a poor one: you get the $5.00 crowd at $3.50 each.

## 7. Dinosaurs and food

### The animals

| Dinosaur | Price | Food | Units a week | Size class |
|---|---|---|---|---|
| Albertosaurus | $3,400 | meat | 2 | 1 |
| Allosaurus | $4,250 | meat | 2 | 1 |
| Ankylosaurus | $5,750 | plants | 3 | 1 |
| Apatosaurus | $8,750 | plants | 20 | 2 |
| Coelophysis | $1,250 | meat | 1 | 0 |
| Corythosaurus | $7,250 | plants | 3 | 1 |
| Deinonychus | $1,250 | meat | 1 | 0 |
| Diplodocus | $9,250 | plants | 27 | 2 |
| Edmontosaurus | $6,000 | plants | 4 | 1 |
| Hadrosaurus | $3,500 | plants | 2 | 1 |
| Hypsilophodon | $1,500 | plants | 1 | 0 |
| Iguanodon | $8,500 | plants | 5 | 2 |
| Ornithomimus | $1,250 | plants | 2 | 0 |
| Panaplosaurus | $3,250 | plants | 3 | 1 |
| Pentaceratops | $1,750 | plants | 3 | 2 |
| Saurolophus | $5,500 | plants | 4 | 2 |
| Stegosaurus | $3,250 | plants | 2 | 1 |
| Triceratops | $7,500 | plants | 6 | 2 |
| Tyrannosaurus | $9,750 | meat | 7 | 2 |
| Vegasaurus | $25,000 | – | – | a joke; you are never charged |

All species attract visitors equally, so the best value is in the cheap ones: **Coelophysis, Deinonychus, Hypsilophodon, Ornithomimus and Pentaceratops**.

The mart has one of each species per quarter. You can put two of the same species in a pen; only births can take it higher. Clicking a pen with a different species swaps the animals.

### Food

| | Small | Medium | Large |
|---|---|---|---|
| Meat price | $25 | $75 | $100 |
| Meat spoiled each month | 25% | 10% | 5% |
| Plant price | $12 | $18 | $25 |
| Plants spoiled each month: desert | 50% | 0% | 25% |
| … plains | 25% | 25% | 0% |
| … marsh | 0% | 50% | 25% |
| Seed price | $1 (spores) | $5 (flowers) | $9 (trees) |

**One unit feeds the same whatever its size.** Feeding uses small first, then medium, then large. So:
- Meat: buy small, for about a month at a time.
- Plants: medium on desert, small on marsh. On plains, large never spoils, but small is still cheaper if eaten within a month or two.

**Seeds** turn into plants every month without being used up, but 25% of the seeds die each month. Each land grows only one kind:

| Land | Seed that grows | Gives each month |
|---|---|---|
| Marsh | fungus spores ($1) | 1 small plant per seed |
| Desert | flower seeds ($5) | 1 medium plant per seed |
| Plains | tree seedlings ($9) | 1 large plant per seed |

The other two seed types do nothing at all on that land. Losses are rounded down, so **three seeds or fewer never die**. A seed yields about 4 plants before it dies, so on a marsh a $1 spore replaces roughly $48 of plants. You can store 999 of each item.

### Hunger

Feeding happens every week and needs at least one employee of any kind. Meat-eaters and plant-eaters are counted separately; if either group runs short, the hunger counter rises by a week. Plentiful food the next week resets it to zero.

From the end of year 2, after five hungry weeks in a row, a meat-eater can **eat a neighbour** of a lower size class.

### Births

Once a year, on New Year's Day, each pen with two or more animals has a chance of one baby: 12.5% for two, about 6% for three, 4% for four. Babies are free and raise the pen above two.

## 8. Fences and escapes

| Fence | Price per pen | Chance per week, late in the quarter |
|---|---|---|
| Wood | $1,000 | up to 12.5% |
| Chain link | $2,500 | up to 10% |
| Cement | $5,000 | up to 7.4% |
| Electricity | $1,000 extra | 0.1 points less on wood or chain link, nothing on cement |

- The chance applies to each occupied pen. It is zero on the first pay day of a quarter and rises evenly every week.
- Weekly checks start in year 2. The check at the end of each quarter happens from the beginning.
- **After one breakout, nothing else escapes for the rest of that quarter**, unless a pen has no fence.
- A breakout costs you **all animals in the pen, the fence and the electricity**.
- Animals in a pen without a fence always leave.
- Replacing a fence costs the full price of the new one; you cannot go back to a weaker fence.

**Maintenance.** After the fence check there is a second risk, equal to 33% × occupied pens − 100% × maintenance workers. One worker covers three pens. With none, three occupied pens mean a certain escape at the next check. But after one escape the other fenced pens are safe until the next quarter, and from year 2 a fence usually breaks sooner or later anyway. Over whole years, maintenance staff cost more than they save; see the manual.

From the fourth quarter, five weeks without maintenance also crack the paths. That only changes how the park looks.

## 9. Staff

| Job | Monthly pay | What they do | How many |
|---|---|---|---|
| Maintenance | $1,400 | Prevents "poor maintenance" escapes | 0; perhaps 1 while you own up to three pens |
| Veterinarian | $1,800 | Stops over-eating; divides plague deaths by (vets + 1) | 1 by August of year 2, or none if pen 1 is empty in mid-February and mid-August |
| Security guard | $1,250 | Avoids −10% visitors, food theft, rustlers | 0; the visitors saved never pay the wages |
| Tour guide | $900 | +10 points for the first, +5 for each further one | 1, then one per occupied pen from about 200 visitors a day |
| Concessions operator | $1,100 | Runs food and gift stands | at least 1 per stand |
| Manager | $2,400 | Stops staff from quitting | 0; hire again whoever leaves |

- A quarter of the monthly pay is taken **every seven days**, so a year costs 13 "months".
- The game pays one person of each job in turn. When the cash runs out, everyone not yet paid quits.
- **Managers:** one is enough for 100,000 visitors a quarter. With none, from the end of the seventh quarter you lose a random employee every quarter.
- **Vets:** from August of year 2, in the middle of each February and August, a park with no vet starts over-eating, needing 50% more food until you hire one. The check only looks at pen 1, so leaving that pen empty avoids it.
- **Sickness:** from the tenth quarter, about once every 30 days someone is away for a week. They are not paid less.

## 10. Stands and concessions

| Building | Price | Effect |
|---|---|---|
| Food stand | $5,000 | Sells food |
| Gift stand | $7,500 | Sells gifts, by the same formula |
| Restrooms | $1,000 | Appearance only |
| Parking lot | $10,000 | Raises the visitor limit (section 5) |

You can own three of each.

**What each visitor spends**, separately on food and on gifts, depends on how many visitors share a stand:

| Visitors per stand | 1–99 | 100–199 | 200–299 | 300–399 | 400 | more |
|---|---|---|---|---|---|---|
| Spending each | $5.00 | $3.75 | $2.50 | $1.25 | $0 | $1.00 |

Each **extra** operator at a stand adds $1.25 per visitor, up to $5.00. A small random amount (up to $0.99 either way) is added, and the result never exceeds $5.00.

**80% of the income goes on supplies**, so your profit is 20%: about $1 per visitor at best, from each type of stand. The ledger shows this profit.

Without operators you sell nothing. Operators are divided between food and gifts, first one per stand and then around again, so hire as many as you have stands.

*Is it worth it?* 90 visitors a day give about $90 a day per stand type, or $2,700 a month, against $1,190 in real monthly pay for one operator. With 40 visitors it barely pays. Open stands once you regularly see more than 60 visitors.

## 11. Advertising and gifts

| Ad | Price | Visitors |
|---|---|---|
| Fliers | $750 | +2.5% |
| Newspaper | $2,500 | +5% |
| Radio | $10,000 | +7.5% |
| TV | $50,000 | +12.5% |

An ad lasts **until the end of the quarter**, so buy it on the quarter's first days. Fliers need about $30,000 of quarterly takings to pay for themselves and TV about $400,000. For small parks no ad is worth buying.

**Free gifts:** each time you check out at the General Store having spent $10,000 or more, you get the next decoration: torches, plants, volcano, fountain, large fountain, carousel, and finally a handshake. They are only decoration. Despite the text in the catalogue, they bring no visitors.

## 12. Auctions

An auction opens for 14 days after each quarter in which you have a pen with room. A sign appears in the park and in the mall while the clock runs.

**Buying**
- Up to 4 animals are offered, only species you have room for.
- Bidding starts at half the shop price. Each raise is 5%, rounded down to $50, and at least $50.
- After your bid, the chance that anyone answers is 100% with no species and falls by about 4 points for each species you own: about 62% with ten. **A varied park gets bargains.**
- The highest bid wins after "once… twice…". You pay at once and place the animal.
- Bid as soon as the item appears, while the price is still half. **Each bid you place wins outright whenever nobody answers**: never with no species, about 19 times in 100 with five species, 38 in 100 with ten.
- Rivals have no upper limit on animals you do not own, so stop when the price passes the mart's. Always look at the auction before the mart.

**Selling**
- In the office ledger (Inventory), tick a pen. You can mark one pen per species. One animal leaves it when the quarter ends.
- If you attend, others bid up to a secret limit of 50–99% of the shop price. You get 90% of the winning bid.
- If you stay away, it is sold for 50–99% of the shop price, minus 10%.

Buying at half price and selling later can therefore make a profit, but it is slow.

## 13. Disasters

These need **cash of $100,000 or more**. They begin in the fourth quarter at the earliest. Every week the game makes several rolls of 5%, more as the quarters pass, up to eight. At most one event happens a week and each kind once per quarter.

| Event | Effect | Protection |
|---|---|---|
| Lawsuit | $10,000–$29,000, if an animal escaped this quarter | Prevent escapes |
| Plague | Kills some animals | Vets: deaths ÷ (vets + 1) |
| Rustlers | Steal your most valuable animal | Guards: 1 chance in the number of guards, so you need at least two |
| Health inspection | Food stands close for a week | Have gift stands too |
| Broken water main | Park closed for a week | None |
| Highway repairs | Park closed for a week | None |

Staying below $100,000 by buying things avoids all of these, the fees in section 3 and the doubled quarter count.

**Vandals** are separate: from the tenth quarter, or the sixth if you are rich, too few guards can cost you half of **all** your food, at most once per quarter.

## 14. A plan that works

1. **Setup ($5,000).** One marsh or desert plot, a wooden fence, a Coelophysis, Deinonychus or Hypsilophodon, food for a month, one tour guide. Set all four ticket prices to $2.50. Press the park button.
2. **First year.** Weekly escapes have not started and quarter checks are mild. Add cheap species one pen at a time, and a parking lot as soon as you can pay $10,000.
3. **After each breakout** replace the animal and fence. Nothing else escapes until the next quarter.
4. **At each new quarter** go to the auction first, then the mart.
5. **Once you pass 60 visitors a day** build a food stand, then a gift stand, with one operator each.
6. **During year 2** hire a vet, add guides and parking lots, and upgrade fences. Cement gives half as many visitors again and the lowest escape risk. Upgrade every occupied pen, because the lowest ones pull down the average.
7. **Pay off the loan** as soon as it is comfortable. Without a loan the bank cannot close you down.
8. **Before 31 December** make your planned purchases, to reduce tax.

## 15. Finishing

Selling the park (office, bottom right) pays 10% more for land with each year played, plus the shop price of **one animal per occupied pen**, minus the loan. Buildings and fences are worth nothing. The cash is your score. Beat the tenth place to enter the list; beat the first to win the Best Amusement Park Award.

Selling through the auction first gets you some money for the second animal in a pen, which the park sale ignores.

## 16. Controls in the new version

| Action | Touch | Mouse and keyboard |
|---|---|---|
| Choose | Tap | Click, or Space |
| Look around wide screens | Drag sideways | Wheel, or hold the button near a side |
| Read this manual (the game waits) | Book button | Same |
| Help on an item | `?`, then tap it | F1 while pointing |
| Menu: save, load, sound | ☰ | Esc |
| Buy directly | Double-tap an item | Double-click |
| Change food quickly | Hold *less* or *more* | Same |
| Next item | – | Tab |
| Sound on or off | Menu | Ctrl+S |
| Smooth picture on or off | Menu → *Smooth* | Same |
