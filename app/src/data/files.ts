/** A case-insensitive set of the user's original game files. */
export class GameFiles {
  private m = new Map<string, Uint8Array>();
  set(name: string, d: Uint8Array) { this.m.set(name.split(/[\\/]/).pop()!.toUpperCase(), d); }
  has(name: string) { return this.m.has(name.toUpperCase()); }
  get(name: string): Uint8Array {
    const d = this.m.get(name.toUpperCase());
    if (!d) throw new Error(`Missing game file ${name}`);
    return d;
  }
  names() { return [...this.m.keys()]; }
  entries() { return [...this.m.entries()]; }
}
/** Files without which the game cannot run. Sounds and music are optional. */
export const REQUIRED = ('DINOPARK.EXE STRINGS.DAT VARS.DAT FONT.PIC BTNS.ACT MALL.ACT MALL.PIC PARK.ACT PENS.ACT PENS.PIC ' +
  'BLUEPRNT.ACT BLUEPRNT.PIC REALEST.ACT REALEST.PIC EMPOFF.ACT EMPOFF.PIC DINER.ACT DINER.PIC STORE.ACT STORE.PIC ' +
  'DINOMART.ACT DINOMART.PIC OFFICE.ACT OFFICE.PIC AUCTION.ACT AUCTION.PIC BANK.ACT CREDITS.ACT CREDITS.PIC TOPTEN.ACT ' +
  'TOPTEN.PIC WINSHOP.ACT WINSHOP.PIC').split(' ');
export const isGameFile = (n: string) => /\.(ACT|PIC|ABT|XMI|DAT|DMO)$|^DINOPARK\.EXE$|^DINOSG\.\d+$/i.test(n);
