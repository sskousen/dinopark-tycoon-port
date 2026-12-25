# DinoPark Tycoon: what every decision does

Look up a decision, see its effect. The effects were **measured** by running the game's own rules, changing one thing at a time. Some results contradict what the game tells you.

- Strategy, formulas and controls: [HOW-TO-PLAY.md](HOW-TO-PLAY.md)
- Repeat the measurements: `port/app/tools/effects.ts` (`npm run effects`)

**The two test parks** used below, both with $2.50 tickets on plains, averaged over a year:

| | Small park | Big park |
|---|---|---|
| Dinosaurs | 4 species, one each, wooden fences | 10 species in pairs, cement fences |
| Buildings | 1 parking lot | 3 lots, 3 food and 3 gift stands |
| Staff | 2 guards, 1 guide | 9 guards, 6 guides, 6 operators |
| Visitors a day | 87 | 497 |
| Income a month | $6,600 | $56,000 |

"Real monthly cost" of staff is higher than the listed pay, because wages are taken weekly and a year has 52 weeks.

## The ten most useful facts

1. **Parking limits almost every park.** Adding dinosaurs without parking often brings nobody.
2. **Large and small dinosaurs attract the same number of visitors.** Large ones only cost more.
3. **A second dinosaur of the same kind rarely pays**, and it doubles what you lose in a breakout.
4. **At most one breakout normally happens per quarter**, and from the second year you should expect one nearly every quarter.
5. **Security guards cost more than they bring in**, at any park size.
6. **The first tour guide is the best first hire**: the cheapest employee, and useful.
7. **$2.50 is the best ticket price.** $3.00 halves your visitors.
8. **Electric fences do practically nothing.**
9. **Restrooms do nothing.**
10. **Hungry dinosaurs drive visitors away fast**: 20% fewer for each week.

---

## 1. Hiring

Hiring and firing are free and take effect at once. Wages are only taken on every seventh day.

| Job | Listed pay | Real monthly cost |
|---|---|---|
| Tour guide | $900 | $975 |
| Concessions operator | $1,100 | $1,192 |
| Security guard | $1,250 | $1,354 |
| Maintenance person | $1,400 | $1,517 |
| Veterinarian | $1,800 | $1,950 |
| Manager | $2,400 | $2,600 |

**If you have no employees at all:** no visitors come and the dinosaurs are not fed. Any one employee prevents this.

**If you cannot pay:** everyone who is not paid quits.

### Hiring a security guard

| Effect | Details |
|---|---|
| Visitors | Each guard covers 50 visitors a day. If you have too few, you lose **10 points, whether you lack one guard or ten**. A partial number helps only on days with few visitors |
| Vandals | From the tenth quarter, too few guards means vandals destroy **half of all your food**, at most once a quarter |
| Rustlers | Only with $100,000 or more. Without guards or with one guard, a theft attempt always succeeds. With two it succeeds half the time, with four a quarter |
| Escapes, fences | No effect |

**Is it worth it?** Not for income. A guard costs $1,354 a month and saves about 5 visitors a day, or $380 a month. Measured over a year, in a big park:

| Guards | Yearly profit compared with none |
|---|---|
| 1 | −$16,000 |
| 4 | −$63,000 |
| 13 (full cover) | −$213,000 |

**Advice:** hire none. Protect yourself from vandals by keeping only a few weeks of food. Hire two if you are rich and own a very expensive dinosaur.

### Hiring a tour guide

| Guides | Effect on visitors |
|---|---|
| None | −10 points, and complaints |
| First | Removes the −10 points |
| Each further one | +5 points, up to one extra guide for each pen in use |

| Guides | Small park, income a month | Big park, income a month |
|---|---|---|
| 0 instead of 1 | −$730 | −$4,450 |
| 1 more | +$330 | about +$1,750 |

**Is it worth it?** The first guide costs less than any other employee, so make it your first hire. Further guides pay for themselves from about **200–250 visitors a day**. Then hire one more than the number of pens in use: in the big park, going from 1 guide to 11 added $134,000 a year.

### Hiring a maintenance person

| Effect | Details |
|---|---|
| Escapes "due to poor maintenance" | Risk at each check = 33% for each pen in use, minus 100% for each worker. One worker covers three pens |
| Paths | With none, the paths crack after a few weeks. This is only visual |
| Broken fences | **No effect.** Dinosaurs still break through fences |

**Is it worth it?** Usually not, for a surprising reason. Once a dinosaur has escaped, no other can escape until the next quarter, as long as every pen has a fence. In a park of any size one escapes sooner or later anyway. Maintenance changes *which* pen and *when*, but rarely *whether*.

| Maintenance staff, big park | Breakouts per quarter | Yearly profit |
|---|---|---|
| 4 | 1.0 | reference |
| 2 | 1.0 | +$37,000 |
| 0 | 1.0 | +$73,000 |
| 0, with a decoy pen (section 3) | 1.0 | +$88,000 |

**Advice:** worth having only while you own one to three pens and could not afford to lose an animal.

### Hiring a veterinarian

| Effect | Details |
|---|---|
| Over-eating | From August of year 2, in the middle of every February and August, a park without a vet begins to need **50% more food**. A vet stops it at the next feeding |
| Plague (rich parks only) | Deaths are divided by the number of vets + 1 |
| Births, hunger, escapes | No effect |

**Is it worth it?** One vet is worth about $8,500 a year in the big park. More than one is a loss. The over-eating check only looks at **pen 1**: if that pen is empty in mid-February and mid-August, you need no vet.

### Hiring a concessions operator

Without operators, stands sell nothing. One operator per stand is essential. A second at each stand raises spending by up to $1.25 per visitor. In the big park, two per stand earned the same as one, and three lost $29,000 a year.

### Hiring a manager

Prevents one random employee from quitting at the end of each quarter, from the seventh quarter on. That employee can simply be hired again for free, so a manager **costs about $32,000 a year for nothing**. Check your staff list at the start of each quarter instead.

---

## 2. Dinosaurs: large and small

### What size changes

| | Small (class 0) | Medium (1) | Large (2) |
|---|---|---|---|
| Examples | Coelophysis, Deinonychus, Hypsilophodon, Ornithomimus | Stegosaurus, Allosaurus, Hadrosaurus | Tyrannosaurus, Apatosaurus, Triceratops |
| **Visitors attracted** | **the same** | **the same** | **the same** |
| Price | $1,250–$1,500 | $3,250–$7,250 | $1,750–$9,750 |
| Food each year | $600–$1,300 | $1,200–$2,600 | $1,900–$16,800 |
| Chance to escape | the same | the same | the same |
| Loss in an escape | small | medium | large |
| Can be eaten by a neighbour | yes, by medium and large meat-eaters | yes, by Tyrannosaurus | no |
| Stolen by rustlers | hardly ever | only if your most expensive | first choice |
| Value when you sell the park | low | medium | high |

The designers meant large dinosaurs to draw bigger crowds. A mistake in the program reads the wrong number, so the bonus depends on the **pen** instead:

| Pen | 4, 8 | 1, 2, 3, 6, 9, 10 | 5, 7 |
|---|---|---|---|
| Bonus to visitors | +20% | +10% | none |

In a year-long test, ten expensive species earned **$144,000 less** than ten cheap ones.

### Yearly food cost of one animal

Bought in the smallest size, without spoilage:

| Dinosaur | Price | Food a year | | Dinosaur | Price | Food a year |
|---|---|---|---|---|---|---|
| Hypsilophodon | $1,500 | $624 | | Corythosaurus | $7,250 | $1,872 |
| Ornithomimus | $1,250 | $1,248 | | Edmontosaurus | $6,000 | $2,496 |
| Hadrosaurus | $3,500 | $1,248 | | Saurolophus | $5,500 | $2,496 |
| Stegosaurus | $3,250 | $1,248 | | Albertosaurus | $3,400 | $2,600 |
| Coelophysis | $1,250 | $1,300 | | Allosaurus | $4,250 | $2,600 |
| Deinonychus | $1,250 | $1,300 | | Iguanodon | $8,500 | $3,120 |
| Pentaceratops | $1,750 | $1,872 | | Triceratops | $7,500 | $3,744 |
| Panaplosaurus | $3,250 | $1,872 | | Tyrannosaurus | $9,750 | $9,100 |
| Ankylosaurus | $5,750 | $1,872 | | Apatosaurus | $8,750 | $12,480 |
| | | | | Diplodocus | $9,250 | $16,848 |

**Best buys:** Coelophysis, Deinonychus, Hypsilophodon, Ornithomimus, Pentaceratops. Then Stegosaurus, Panaplosaurus, Albertosaurus and Hadrosaurus.

### Adding another dinosaur

Your animals could draw this many visitors a day, if parking allowed it. The best pens are filled first (4, 8, 1, 2, 3, 6, 9, 10, 5, 7):

| Different species | 1 | 2 | 3 | 4 | 5 | 6 | 8 | 10 |
|---|---|---|---|---|---|---|---|---|
| One of each | 132 | 174 | 210 | 253 | 304 | 367 | 536 | 646 |
| Two of each | 145 | 210 | 277 | 368 | 487 | 646 | 1,140 | 1,666 |

The highest parking limit is 60 visitors with no lot, 105 with one, 210 with two and 315 with three. So:

- **One dinosaur already fills a park with one lot.** Three fill two lots, and six fill three.
- After that, a new species adds no visitors by itself. It still allows one more useful guide, which makes further pens worthwhile, though less and less.

| Pens in use (3 lots, all staffed) | 3 | 4 | 5 | 6 | 8 | 10 |
|---|---|---|---|---|---|---|
| Yearly profit | $212,000 | $285,000 | $346,000 | $386,000 | $432,000 | $461,000 |

### Two of the same kind

Costs a second price and second food bill, and you lose both in a breakout. In the big park, pairs earned **$30,000 less** a year than single animals. They help only with few species and plenty of parking. They can also breed, with a 12.5% chance each New Year.

### Meat-eaters and plant-eaters

- Meat costs twice as much per unit as plants.
- From the end of year 2, after five hungry weeks, a meat-eater eats a neighbour of a smaller class, at most one a week. Small meat-eaters never do.

| Pen | Neighbours at risk | | Pen | Neighbours at risk |
|---|---|---|---|---|
| 1 | 3, 4, 5 | | 6 | 2, 8 |
| 2 | 6, 8 | | 7 | 3, 5, 10 |
| 3 | 1, 7, 9 | | 8 | 2, 6 |
| 4 | 1, 5 | | 9 | 3, 10 |
| 5 | 1, 4, 7 | | 10 | 7, 9 |

---

## 3. Fences

### Upgrading a fence

A better fence does two things: it brings visitors, and it delays escapes.

| All pens | Visitors | Escape chance per pen and week, end of quarter |
|---|---|---|
| Wood, $1,000 | normal | 12.5% |
| Chain link, $2,500 | +25% | 10% |
| Cement, $5,000 | +50% | 7.4% |

- The visitor bonus uses the **average** of all pens in use, rounded down. With three cement pens and one wooden pen you get only +25%.
- The visitor bonus comes **on top of** the parking limit, which makes it so valuable. In the big park, changing all pens from wood to cement was worth $228,000 a year.
- **Electricity** ($1,000) lowers the chance by 0.1 points on wood and chain link, and by nothing on cement.
- **No fence at all:** the animals always leave, and this can happen in several pens at once.

### What a breakout costs

All animals in the pen, the fence and any electricity. For a pair of Tyrannosaurus behind cement that is $24,500; for one Coelophysis behind wood, $2,250.

In the first year fences are only tested at the end of each quarter. From the second year they are tested weekly.

### The decoy pen

After one breakout, the rest of your fenced park is safe until the next quarter. You can use this:

1. Put one cheap animal behind a **wooden** fence in your lowest-numbered pen, ideally pen 1.
2. Keep everything else behind cement.
3. Employ no maintenance staff, and have at least three pens in use.

From the second year, the decoy escapes in the first week of the quarter, and the others stay. In the first year it only improves your odds, because fences are tested once, at the end of the quarter. For ten expensive pens this raised profit by $94,000 a year compared with the same park without a decoy. While the wooden pen stands, the fence bonus drops to +25%; it returns once the decoy is gone. Rebuild the decoy at the start of each quarter.

If you are rich, an escape can lead to a lawsuit of $10,000–$29,000, about once in four years.

---

## 4. Parking

### Building a parking lot ($10,000)

Parking sets how many visitors can come. Each day the limit is 1, 2 or 3 times this number, at random:

| Lots | Limit each day | Average |
|---|---|---|
| 0 | 20, 40 or 60 | 40 |
| 1 | 35, 70 or 105 | 70 |
| 2 | 70, 140 or 210 | 140 |
| 3 (maximum) | 105, 210 or 315 | 210 |

Ticket price, fences, guides, ads and season then multiply the result, so a good park has far more visitors than this.

| New lot | Small park, income a month | Big park, income a month |
|---|---|---|
| First | +$2,700 | +$9,600 |
| Second | +$6,200 | +$19,000 |
| Third | +$3,600 | +$14,000 |

**Is it worth it?** It is the best investment in the game. A lot pays for itself in one to four months. The first adds less, because without it you already have 20 places. The third adds less in a small park, because four dinosaurs cannot fill it on busy days.

**Side effects**
- More visitors per stand means each spends less (section 5).
- More visitors need more guards, if you use them.
- In rich parks, repaving can cost $10,000 per lot in some years.

---

## 5. Stands

### Building a food or gift stand

Both work the same way. Food costs $5,000 and gifts $7,500, so build food first. Each needs an operator.

| Visitors per stand | 1–99 | 100–199 | 200–299 | 300–399 | 400 | more |
|---|---|---|---|---|---|---|
| Each visitor spends | $5.00 | $3.75 | $2.50 | $1.25 | nothing | $1.00 |
| Your profit (20%) | $1.00 | $0.75 | $0.50 | $0.25 | nothing | $0.20 |

| Change | Effect |
|---|---|
| First food stand with one operator, small park | +$2,270 a month, before $1,192 wages |
| Food and gift stand, small park | +$4,530 a month, before $2,383 wages |
| Big park, 6 stands and 6 operators | +$18,200 a month, before $7,150 wages |

**Is it worth it?** Yes, from about 50 visitors a day. Add another stand when you pass 100 visitors for each.

### Building restrooms ($1,000)

No effect on visitors or money.

---

## 6. Ticket price

| Price | Visitors, small park | Gate income a month |
|---|---|---|
| $1.50 | 87 | $4,000 |
| **$2.50** | **87** | **$6,600** |
| $3.00 | 45 | $4,100 |
| $5.00 | 45 | $6,900 |
| $7.50 | 23 | $5,200 |
| $9.50 | 11 | $3,200 |

- Below $2.50 you gain nobody.
- $5.00 brings slightly more at the gate, but half as many people at your stands. With stands, $2.50 wins clearly: by $124,000 a year in a park with five pens.
- $5.00 is sensible only while you have no stands.

---

## 7. Advertising

Lasts only to the end of the current quarter.

| Ad | Cost | Gain in the big park, for a whole quarter |
|---|---|---|
| Fliers | $750 | $3,800 |
| Newspaper | $2,500 | $8,200 |
| Radio | $10,000 | $12,100 |
| TV | $50,000 | $17,300 |

**Is it worth it?** In a big park, fliers, the newspaper and just barely radio, if bought in the first days of a quarter. TV never. In the small park, none pay: fliers bring $200 a quarter.

---

## 8. Food

| Decision | Effect |
|---|---|
| Buying larger sizes | Feeds no more. It only spoils at a different rate |
| Letting food run out | 20% fewer visitors after one week, 40% after two, none after five. Back to normal as soon as they are fed |
| Storing a lot | Spoils monthly, and vandals can destroy half |
| Planting the right seed | Marsh: spores. Desert: flowers. Plains: tree seedlings. Each gives one plant a month and lasts about four months |
| Planting the wrong seed | Nothing grows |

---

## 9. Land and season

| | Winter | Spring | Summer | Fall |
|---|---|---|---|---|
| Desert, $500 | **129** | 87 | 46 | 87 |
| Plains, $1,000 | 88 | **128** | 87 | 46 |
| Marsh, $750 | 46 | 87 | **129** | 87 |

Visitors a day in the small park. The yearly average is the same, so **the cheapest land is the best**. Desert is also best at the start, because the game begins in winter. Marsh has the cheapest seeds. The land type does not affect your dinosaurs.

---

## 10. Getting rich

At **$100,000 in cash** the game becomes harder:

- Disasters begin: plague, rustlers, lawsuits, closures.
- Yearly licences ($1,000 per dinosaur) and repaving ($10,000 per lot) can be charged.
- Time limits on hard events arrive in half the time.

In the big park this cost about **$52,000 a year**. You can avoid it by keeping cash below $100,000, but at that income there is little left worth buying, and your cash is your final score.

**The loan:** $165 a month on $5,000, of which about $50 is interest. Pay it off early. Only a park with a loan can go bankrupt.

**Income tax:** 37% of the cash you gained in the year. Buying things in December lowers it.

---

## 11. Quick reference

| If you… | Then |
|---|---|
| hire the first guide | dinosaurs are fed, +10 points of visitors |
| hire a guard | almost nothing, for $1,354 a month |
| hire maintenance staff | fewer early escapes, rarely fewer in total |
| build a parking lot | up to twice the visitors, if you have the dinosaurs |
| buy a large dinosaur | the same visitors as a small one, for more money |
| buy a second of the same kind | little, unless parking is plentiful |
| upgrade all fences | +25% or +50% visitors |
| upgrade some fences | no bonus until the average rises a whole step |
| add electricity | nothing you would notice |
| build restrooms | nothing |
| raise the price from $2.50 to $3.00 | half the visitors |
| skip feeding for a week | 20% fewer visitors |
| have more than $100,000 | disasters and fees |

## How sure are these numbers?

- The visitor, money, food, breakout and disaster rules gave the same results as the original program in random tests.
- Monthly figures average 24,000 simulated days. Yearly figures average 150 simulated years, in which lost animals and fences were replaced only at the start of each quarter. You can replace them sooner and do better.
- The yearly parks had 10 cheap species in pairs, 3 lots, 6 stands, 11 guides, 12 operators, 4 maintenance staff and 1 vet unless stated.
- Your park will differ. Trust the direction and rough size, not the last digit.
