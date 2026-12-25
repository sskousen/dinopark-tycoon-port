# 7. Mistakes in the original

| No. | What happens in the original | In the port |
|---|---|---|
| 1 | The appeal bonus uses the pen's number as a species number, so the animals' own appeal never matters to visitors | Kept; it shapes the balance |
| 2 | Above $9.75 the price factor is never set, so an unknown value is used. The office cannot reach that price | Treated as 0 |
| 3 | The search for neighbours to eat misses the end mark of its list and can damage memory | Stops at the mark |
| 4 | The over-eating check looks at pen 1 only, because its loop never moves on | Kept |
| 5 | A dinosaur was meant to die without a vet, but the loop stops before that case | Kept (never happens) |
| 6 | When grown plants exceed 999, the shopping-cart copy receives the overflow | Kept |
| 7 | The movement delay instruction of actors does nothing | Kept |
| 8 | In the store, electricity bought on the pen plan is missing from the running total, so the money is handled wrongly on OK or Cancel | **Fixed**: counted like fences |
| 9 | Electricity subtracts 5 from chances of about 1,000 in 10,000, probably meant to be a percentage | Kept |
| 10 | The dinosaurs' climate, shown in the guide, is used nowhere | Kept |

Small additions in the port: touch dragging, mouse wheel, a full-colour pointer, text fields that open the on-screen keyboard, negative amounts labelled on graphs, an optional smoothing filter (`app/src/smooth.ts`), export and import of saved games.
