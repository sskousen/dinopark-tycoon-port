# 6. Screens

Source for each screen: `port/app/src/screens/`. "Left" and "right" are the halves of the 640-pixel background.

**Buttons (id):** OK 2, Cancel 4, status 1, information 5, new 3, bid 8, buy 9, plan 10, park 11, previous 6, next 7, hire 13, fire 14, calendar 15.

**Shared by the shops:** changes are made to the shopping cart. OK appears when something has changed and refuses if cash is short. Cancel asks first. Double-click buys. The status button opens the summary and returns.

| Screen | Pictures | Behaviour |
|---|---|---|
| **Start menu** | CREDITS 2 | New game, old game, top ten, with rolling credits. With no input the demo credits follow |
| **Bank** | OFFICE 10, BANK.ACT | Shown first in a new game, with a message about the $5,000. Later: borrow and pay off |
| **Mall** | MALL | Six shops and the office, one screen wide. Shows a sign for an open auction. Reminds a new player about open tasks |
| **Real estate** | REALEST, REALEST.ACT, plan | Choose a land type, buy, place the plot. The first purchase locks the type |
| **General store** | STORE 0–5 | Tabs: cover, fences, buildings (up to 3), ads (one each), gift. Fences go to the plan, where only improvements are allowed. A visit costing $10,000 or more unlocks the next gift |
| **Employment** | EMPOFF 0–1 | Six jobs, 0–99 each. The right half shows the list with pay |
| **Diner** | DINER 0–3 | Meat, plants, seeds in three sizes. Holding a button repeats. At most 999 |
| **Dinosaur mart** | DINOMART | 20 animals. One of each per quarter. Then place it on the plan |
| **Placing** | BLUEPRNT | Needs a fence. Two of a kind at most. A different species is swapped and must be placed in turn |
| **Office desk** | OFFICE 0 | Eleven objects: visitors, food, operators, staff advice, profit, dinosaurs, ledger, guide, gifts, bank, sell. The plan button shows the pens |
| **Ledger** | OFFICE 1–8 | Below |
| **Dinosaur guide** | OFFICE 9 | What are dinosaurs, ages, evolution, types, sizes, reconstruction, extinction, list with one page per species |
| **Status** | WINSHOP | Dinosaurs, plots, pens used, weeks of food, stands, staff. The clock stops. A hand drops up to 3 coins a visit, 6 a session, worth $1 each |
| **Park** | WORLD, PENS | Below |
| **Auction** | AUCTION, plan | See document 4 |
| **Top ten** | TOPTEN | List of names and scores |
| **Award, "nice try"** | BAPA, NICETRY | After first place; after bankruptcy or a low score |

## Ledger

| Page | Contents |
|---|---|
| Inventory | Each pen: species, number, value, box "to auction" (one per species) |
| Visits | Visitors per month, up to five years as lines; ticket price for each season, $0.50–$9.50, only for seasons that have not begun |
| Food, gifts | Profit per month; stands and operators per quarter |
| Staff | Number and monthly pay |
| Profit and loss | Graph of expenses (red), income, profit (green) for one year, or a table |

Staff advice shows the last of these that applies: maintenance < plots/5; vets < used pens/10; visitors > 1,000 per guide; visitors > 500 per guard.

## Park
- Order: sky and ground by land type and season, roads, perimeter, pens in the order of DS:4466 with rear fence, animals, front fence, then buildings and decorations.
- Up to 32 visitors walk between the path points; cars fill the parking spaces.
- Each species has its own idle, walking and eating animations, chosen at random.
- Five neglected weeks show cracked paths. Electric fences spark.
- The mall button leaves; an auction sign appears while one is open.

## Dialogs
A box with a coloured bar, one of eleven dinosaur heads (sprites 0x3F–0x49; 0x41 is replaced by 0x42; 0x4A on 25 December) and the text, word-wrapped. The clown's nose (0x43) honks when clicked.

The menu holds save, load, new game, quit, music, sound, animation and volume.
