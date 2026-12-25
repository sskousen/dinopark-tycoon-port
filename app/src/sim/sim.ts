/**
 * The park simulation, a direct port of module 391f of DINOPARK.EXE. Integer widths, the
 * order of operations and the order of random draws all follow the original, so that a
 * given state and random seed give the same result (see test/differential.test.ts).
 */
import { fmt, money } from '../data/assets.ts';
import { GameState, Rng, NPENS, NSTAFF, MAINT, VET, SECURITY, GUIDE, CLERK, MANAGER } from './state.ts';
import type { Rules } from './state.ts';

export interface SimHost {
  message(text: string): Promise<void>;
  /** pens or fences changed: redraw the park or the blueprint */
  parkChanged(): void;
  gameOver(): Promise<void>;
  goto(screen: number): void;
  seasonBell(): void;
}
const mul = Math.imul, u = (n: number) => n >>> 0, s16 = (n: number) => (n << 16) >> 16;
const udiv = (a: number, b: number) => (u(a) / u(b)) | 0, idiv = (a: number, b: number) => (a / b) | 0;
export const article = (n: string) => 'AEIOU'.includes(n[0]?.toUpperCase()) ? 'an' : 'a';
const plural = (n: string) => n.endsWith('s') ? 'es' : 's';
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

export class Sim {
  constructor(public s: GameState, public r: Rules, public rng: Rng, public host: SimHost) {}
  str(i: number, ...a: (string | number)[]) { return fmt(this.r.strings[i], ...a); }
  private name(sp: number) { return this.r.species[sp].name; }
  addCash(n: number) { this.s.cash = (this.s.cash + n) | 0; this.s.cash2 = (this.s.cash2 + n) | 0; }
  totalStaff() { return this.s.staff.reduce((a, b) => a + b, 0); }
  totalDinos() { return this.s.pens.reduce((a, p) => a + (p.species !== -1 ? p.count : 0), 0); }

  loanPayment() { const { V } = this.r, l = this.s.loan; return mul(idiv(l, V[0]) + (l % V[0] > 0 ? 1 : 0), V[80]); }
  borrowable() { const { V } = this.r; return this.s.loan + V[0] >= V[83] ? V[83] - this.s.loan : V[0]; }

  calcVisitors() {
    const { s, r: { V, species }, rng } = this;
    const mood = V[2] + rng.next() % (V[3] * 2 + 1) - V[3];
    s.admission = s.admissions[s.season];
    s.speciesCount.fill(0);
    for (const p of s.pens) if (p.species !== -1) s.speciesCount[p.species] += p.count;
    let v = V[8], multi = 0;
    for (let i = 0; i < 20; i++) { if (s.speciesCount[i]) v += udiv(mul(v, V[9]), 100); if (s.speciesCount[i] > 1) multi++; }
    while (multi--) v += udiv(mul(v, V[10]), 100);
    // The original indexes the species table with the pen number here, not the pen's species.
    for (let i = 0; i < NPENS; i++) if (s.pens[i].species !== -1) v += udiv(mul(v, V[11 + species[i].appeal]), 100);
    if (v === 100) v = 0;
    const lots = s.stands[3] ? s16(V[38] * s.stands[3]) : V[37], limit = s16(lots * mood);
    if (u(limit) < u(v)) v = limit;
    let boost = 10000; for (let i = 0; i < 4; i++) if (s.ads[i]) boost += V[4 + i];
    v = udiv(mul(v, boost), 10000);
    let fence = 0, occupied = 0;
    for (const p of s.pens) if (p.fence !== -2 && p.count) { fence += p.fence; occupied++; }
    v = udiv(mul(v, fence < 0 || !occupied ? 0 : V[14 + idiv(fence, occupied)]), 100);
    // Above the last price step ($9.75) the original multiplies by an uninitialised variable; nobody comes.
    let tier = 0; while (tier < 4 && u(s.admission) > u(V[17 + tier * 2])) tier++;
    v = udiv(mul(v, tier < 4 ? V[18 + tier * 2] : 0), 100);
    v = s.land < 0 ? 0 : udiv(mul(v, V[25 + s.season * 3 + s.land]), 100);
    let pct = mul(V[39], s.staff[SECURITY]) < v ? 90 : 100;
    if (!s.staff[GUIDE]) pct -= V[84]; else pct += V[85] * Math.min(s.staff[GUIDE] - 1, occupied);
    v = udiv(mul(v, pct), 100);
    v = udiv(mul(v, 100 - V[41] * Math.min(udiv(s.hungry, 7), 5)), 100);
    if (!this.totalStaff() || s.closureDays && s.closureKind === 0) v = 0;
    s.visitors = v; s.onScreen = Math.min(32, udiv(v, Math.max(1, V[2])));
    s.monthVisitors = (s.monthVisitors + v) | 0;
    this.addCash(udiv(mul(v, s.admission), 100));
  }

  /** how many clerks serve food (which=0) or gifts (which=1) */
  splitClerks(which: number, own: number, other: number, clerks: number) {
    if (!own) return 0; if (!other) return clerks;
    const food = which ? other : own, gift = which ? own : other; let f = 0, g = 0;
    while (clerks > 0) {
      if (clerks < food + gift) { g += clerks >> 1; f += clerks - (clerks >> 1); clerks = 0; }
      else { f += food; g += gift; clerks -= food + gift; }
    }
    return which ? g : f;
  }
  clerksFor(which: number) {
    const { s } = this, own = s.stands[which * 2];
    if (which && own && s.closureDays && s.closureKind === 1) return s.staff[CLERK];
    return this.splitClerks(which, own, s.stands[which ? 0 : 2], s.staff[CLERK]);
  }
  calcConcessions() {
    const { s, r: { V }, rng } = this, m = s.month;
    const Q = idiv(V[44], 4) || 1, D = idiv(V[43], 4), n = [0, 0], rev = [0, 0], cost = [0, 0]; let profit = 0;
    if (s.staff[CLERK]) for (let i = 0; i < 2; i++) {
      n[i] = this.clerksFor(i); const stands = s.stands[i * 2];
      const per = stands ? udiv(s.visitors, stands) : 0;
      let spend = per <= V[44] ? (per ? V[43] - mul(D, udiv(per, Q)) : 0) : V[42];
      if (!stands) spend = 0; else {
        const e = idiv(n[i], stands), extra = n[i] % stands;
        const a = e ? spend + mul(D, e - 1) : 0, b = extra ? spend + mul(D, e) : spend;
        spend = udiv(mul(a, stands - extra) + mul(b, extra), stands);
      }
      if (spend) { const p = rng.next() % 100; spend += p - rng.next() % 100; }
      spend = Math.max(0, Math.min(V[43], spend));
      rev[i] = udiv(mul(s.visitors, spend), 100); cost[i] = udiv(mul(V[45 + i], rev[i]), 100); profit += rev[i] - cost[i];
    }
    const crowd = (k: number, stands: number) => k ? Math.min(5, udiv(s.visitors, mul(Q, k))) || (stands ? 1 : 0) : 0;
    s.foodCrowd = crowd(n[0], s.stands[0]); s.giftCrowd = crowd(n[1], s.stands[2]);
    if (!(s.closureDays && s.closureKind === 1)) { s.foodInc[m] += rev[0]; s.foodCost[m] += cost[0]; }
    s.giftInc[m] += rev[1]; s.giftCost[m] += cost[1]; s.hClerk[m] = s.staff[CLERK];
    this.addCash(profit);
    s.restCrowd = s.stands[1] ? Math.min(5, udiv(s.visitors, s.stands[1] * 50)) : 0;
  }
  foodSpoilGrow() {
    const { s, r: { V } } = this;
    for (let i = 0; i < 3; i++) {
      const M = i, P = 3 + i, S = 6 + i;
      let d = idiv(mul(V[47 + i], s.food[M]), 100); s.food[M] -= d; s.food2[M] -= d;
      let g = mul(V[59 + i * 3 + s.land], s.food[S]); s.food[P] += g;
      if (s.food[P] > 999) { g = s.food[P] - 999; s.food[P] = 999; } // original quirk: the cart copy receives the overflow
      s.food2[P] += g; if (s.food2[P] > 999) s.food2[P] = 999;
      d = idiv(mul(V[50 + i * 3 + s.land], s.food[P]), 100); s.food[P] -= d; s.food2[P] -= d;
      d = idiv(mul(V[81], s.food[S]), 100); s.food[S] -= d; s.food2[S] -= d;
    }
  }
  async feedDinos() {
    const { s, r, rng } = this; if (s.staff[VET]) s.overfed = 0;
    const dinos = this.totalDinos(), staff = this.totalStaff(); if (!dinos) return;
    let unfed = !staff;
    if (staff) {
      const need = [0, 0];
      for (const p of s.pens) if (p.species !== -1) need[r.species[p.species].diet] += r.species[p.species].appetite * p.count;
      for (let d = 0; d < 2; d++) {
        if (!need[d]) continue; if (s.overfed) need[d] += need[d] >> 1;
        for (let k = 0; k < 3; k++) {
          const i = d * 3 + k;
          if (need[d] < s.food[i]) { s.food[i] -= need[d]; s.food2[i] -= need[d]; need[d] = 0; break; }
          need[d] -= s.food[i]; s.food[i] = 0;
        }
        if (need[d]) unfed = true;
      }
    }
    if (!unfed) { s.hungry = 0; return; }
    s.hungry += 7;
    if (rng.next() % 3 === 2 && s.screen !== 4) {
      await this.host.message(staff ? this.str(0x87, dinos < 2 ? r.t.is : r.t.sAre) : this.str(0x88)); s.warnings |= 4;
    }
  }
  async births() {
    const { s, r, rng } = this;
    for (const p of s.pens) if (p.count > 1 && rng.next() % 100 < idiv(50, p.count - 1) && rng.next() % 100 < r.V[72]) {
      p.count++; const n = this.name(p.species); await this.host.message(this.str(0x86, article(n), n));
    }
  }
  removeDino(i: number) {
    for (const p of [this.s.pens[i], this.s.pens2[i]]) { p.count--; if (!p.count) { p.auction = 0; p.species = -1; } }
  }
  async payStaff() {
    const { s, r } = this, before = s.cash2;
    if (s.sickDays) { s.staff[s.sickType]++; s.staff2[s.sickType]++; }
    const due = [...s.staff];
    for (let paid = true; paid;) {
      paid = false;
      for (let i = 0; i < NSTAFF; i++) {
        if (!due[i]) continue; const w = idiv(r.salary[i], 4);
        if (w < s.cash) { this.addCash(-w); due[i]--; paid = true; }
        else {
          await this.host.message(this.str(0x1b, due[i], r.staffName[i], due[i] < 2 ? r.t.has : r.t.sHave));
          s.staff[i] -= due[i]; s.staff2[i] -= due[i]; due[i] = 0;
        }
      }
    }
    s.salaries[s.month] += before - s.cash2;
    if (s.sickDays) { if (!s.staff[s.sickType]) s.sickDays = 0; else { s.staff[s.sickType]--; if (s.staff2[s.sickType]) s.staff2[s.sickType]--; } }
  }
  async warnRandom() {
    const { s, r, rng } = this, p = idiv(s.weekInQ * 100, 12);
    // The original also has a "dinosaur dies because there is no vet" case, but its loop stops before reaching it.
    for (const bit of [1, 2]) {
      if (s.warnings & bit || rng.next() % 100 >= p) continue;
      if (bit === 1) { if (!s.staff[GUIDE] && s.visitors) await this.host.message(this.str(0x8a + rng.next() % 3)); }
      else if (s.quarters > 8 && mul(r.V[39], s.staff[SECURITY]) < s.visitors) {
        await this.host.message(this.str(0x5b));
        for (let i = 0; i < 9; i++) { const h = idiv(s.food[i], 2); s.food[i] -= h; s.food2[i] -= h; }
      }
      s.warnings |= bit;
    }
  }
  async randomDisaster() {
    const { s, r: { V, species }, rng } = this; if (s.cash2 < V[86]) return;
    const dinos = this.totalDinos();
    if (s.day === 0) {
      if (s.month === 6) { const c = mul(V[89], dinos); if (c < s.cash2) { await this.host.message(this.str(0xda, money(c))); this.addCash(-c); } }
      else if (s.month === 1) { const c = mul(V[88], s.stands[3]); if (c) { await this.host.message(this.str(0xdb, money(c))); this.addCash(-c); } }
    }
    let bit = 1 << (rng.next() % 8);
    for (let i = 0; i < 8; i++, bit <<= 1) {
      if (s.disasters & bit || s.quarters < i + 5 || rng.next() % 100 >= V[87]) continue;
      s.disasters |= bit;
      switch (bit) {
        case 1: if (s.escaped) { const c = 1000 * (rng.next() % 20 + 10); await this.host.message(this.str(0xd4, money(c))); this.addCash(-c); } break;
        case 2: {
          if (!dinos || rng.next() % 2) break; let n = rng.next() % dinos; if (s.staff[VET]) n = idiv(n, s.staff[VET] + 1); if (!n) break;
          await this.host.message(this.str(0xd5, n));
          for (let k = 0; n;) if (s.pens[k].species === -1) k++; else { this.removeDino(k); n--; }
          this.host.parkChanged(); break;
        }
        case 4: {
          if (s.staff[SECURITY] && rng.next() % s.staff[SECURITY]) break; let best = -1, pr = 0;
          s.pens.forEach((p, k) => { if (p.species !== -1 && species[p.species].price > pr) { pr = species[p.species].price; best = k; } });
          if (best < 0) break; await this.host.message(this.str(0xd6, this.name(s.pens[best].species))); this.removeDino(best); this.host.parkChanged(); break;
        }
        case 8: if (s.stands[0]) { await this.host.message(this.str(0xd7)); s.closureKind = 1; s.closureDays = 7; } break;
        case 16: case 32: await this.host.message(this.str(bit === 16 ? 0xd8 : 0xd9)); s.closureKind = 0; s.closureDays = 7; break;
      }
      return;
    }
  }
  private penEscape(i: number) {
    const p = this.s.pens[i], q = this.s.pens2[i];
    while (p.count) { this.s.escaped++; this.removeDino(i); }
    if (q.fence === p.fence) q.fence = -1; if (q.elec === p.elec) q.elec = 0; p.fence = -1; p.elec = 0;
  }
  private async escape(i: number, text: number) {
    const p = this.s.pens[i], n = this.name(p.species), c = p.count;
    const t = this.str(text, c === 1 ? article(n) : c, n, c > 1 ? plural(n) : '');
    await this.host.message(c === 1 && text !== 0xb1 ? cap(t) : t); this.penEscape(i);
  }
  async checkEscapes() {
    const { s, r: { V }, rng } = this, before = s.escaped; let safe = 0;
    for (let i = 0; i < NPENS; i++) if (s.pens[i].count && s.pens[i].fence === -1) { await this.escape(i, 0xb1); if (s.escaped - before >= s.quarters) break; }
    if (s.escaped !== before) this.host.parkChanged(); if (s.escaped) return;
    for (let f = -1; f < 3 && !s.escaped; f++) for (let i = 0; i < NPENS; i++) {
      const p = s.pens[i]; if (!p.count || p.fence !== f) continue;
      const chance = idiv(f < 0 ? 10000 : V[74 + f] - (p.elec ? V[77] : 0), 12) * s.weekInQ;
      if (chance <= rng.next() % 10000) { safe++; continue; }
      await this.escape(i, 0x21); break;
    }
    if (!s.escaped && rng.next() % 100 < idiv(safe * 100, V[78]) - 100 * s.staff[MAINT]) {
      const i = s.pens.findIndex(p => p.count); if (i >= 0) await this.escape(i, 0x22);
    }
    if (s.escaped !== before) this.host.parkChanged();
  }
  async starvingEat() {
    const { s, r } = this;
    for (let i = 0; i < NPENS; i++) {
      const sp = s.pens[i].species; if (sp === -1 || r.species[sp].diet) continue;
      for (const k of r.neighbours[i]) {
        if (k < 0) break; /* the original misses this end marker and damages memory */ const q = s.pens[k].species; if (q === -1 || r.species[q].appeal >= r.species[sp].appeal) continue;
        await this.host.message(cap(this.str(0xd0, article(this.name(sp)), this.name(sp), this.name(q))));
        this.removeDino(k); this.host.parkChanged(); return;
      }
    }
  }
  /** Dinosaurs left with an auction nobody attended. */
  async settleAuction() {
    const { s, r, rng } = this; let t = 0;
    for (let i = 0; i < 20; i++) if (s.auctionOwn[i]) t += idiv(mul(r.species[i].price, rng.next() % 50 + 50), 100);
    s.auctionOwn.fill(0); t -= idiv(t, 10); if (t) await this.host.message(this.str(0xa2, money(t)));
    s.dinoSales[s.month] = t; this.addCash(t);
  }
  private histories() { const s = this.s; return [s.tickets, s.price, s.foodInc, s.giftInc, s.foodCost, s.giftCost, s.dinoSales, s.salaries, s.dinoCost, s.improve, s.adCost, s.dinoFood, s.hFood, s.hGift, s.hClerk]; }
  async yearEnd() {
    const { s, r: { V } } = this;
    if (s.cash > s.yearStart) { const t = idiv(mul(V[79], s.cash - s.yearStart), 100); await this.host.message(this.str(0xa0, money(t))); s.cash -= t; }
    s.yearStart = s.cash;
    for (const h of this.histories()) { h.copyWithin(12, 0, 48); h.fill(0, 0, 12); }
  }
  async endQuarter() {
    const { s, r, rng } = this; s.quarters++;
    const q = (s.month + 9) % 12, visitors = s.tickets[q] + s.tickets[q + 1] + s.tickets[q + 2];
    if (s.season !== 3) { this.host.seasonBell(); await this.host.message(this.str(0x1c + s.season)); }
    if (s.quarters > 6 && mul(r.V[73], s.staff[MANAGER]) < visitors) {
      let k = rng.next() % (NSTAFF - 1);
      for (let i = 0; i < NSTAFF; i++, k++) { if (k >= NSTAFF - 1) k = 0; if (s.staff[k]) { s.staff[k]--; if (s.staff2[k]) s.staff2[k]--; await this.host.message(this.str(0x20, r.staffName[k])); break; } }
    }
    s.ads.fill(0); s.auctionItem = -1; s.auctionsLeft = 4; s.auctionShown.fill(0); s.auctionOwn.fill(0);
    let room = 0, sent = 0;
    for (let i = 0; i < NPENS; i++) {
      const p = s.pens[i];
      if (p.auction && p.species !== -1) { s.auctionOwn[p.species] = 1; this.removeDino(i); p.auction = 0; sent++; }
      if (p.fence !== -2 && p.count < 2) room++;
    }
    if (sent) { await this.host.message(this.str(0xb2, sent, sent === 1 ? 'has' : 'have')); this.host.parkChanged(); }
    await this.checkEscapes();
    s.stock.fill(1); s.quarterPending = 0; s.season++;
    if (s.month === 12) { s.month = 0; await this.yearEnd(); s.season = 0; s.year++; s.yearEnd = 1; await this.births(); if (s.screen !== 6) this.host.goto(6); }
    else s.resume();
    if (room) { s.auctionDays = 14; s.auctionItem = -1; }
    s.weekInQ = 0; s.escaped = 0; s.warnings = 0; s.disasters = 0; s.resetCart(); s.changed = true;
  }
  async day() {
    const { s, r, rng } = this, { V } = r; s.dow++; if (s.stopped) return;
    s.changed = false; s.quarters = s.year * 4 + idiv(s.month, 3); if (s.cash2 > V[86]) s.quarters *= 2;
    if (!s.sickDays) {
      if (s.quarters > 8 && rng.next() % 30 === 0) {
        let k = rng.next() % NSTAFF;
        for (let i = 0; i < NSTAFF; i++, k++) { if (k === NSTAFF) k = 0; if (s.staff[k]) { s.sickDays = 7; s.sickType = k; s.staff[k]--; if (s.staff2[k]) s.staff2[k]--; await this.host.message(this.str(0xd1 + rng.next() % 3, r.staffName[k])); s.changed = true; break; } }
      }
    } else if (!--s.sickDays) { s.staff[s.sickType]++; s.staff2[s.sickType]++; s.changed = true; }
    if (s.closureDays) s.closureDays--;
    s.day++; this.calcVisitors();
    if (s.auctionDays && !--s.auctionDays) await this.settleAuction();
    this.calcConcessions(); s.hFood[s.month] = s.stands[0]; s.hGift[s.month] = s.stands[2];
    if (s.day === r.days[s.month]) {
      s.tickets[s.month] = s.monthVisitors; s.monthVisitors = 0; s.price[s.month] = s.admissions[s.season];
      this.foodSpoilGrow(); s.day = 0; s.lastProfit = s.cash - s.monthStart; s.monthStart = s.cash;
      if (s.loan) {
        let p = this.loanPayment(); this.addCash(-p); if (p < s.loan) p -= idiv(s.loan, 100); s.loan -= p;
        if (s.cash < 0) { await this.host.message(this.str(0x97)); await this.host.gameOver(); return; }
        if (s.loan <= 0) { s.loan = 0; await this.host.message(this.str(0x85)); }
      }
      if (s.plantAge < 24) s.plantAge++;
      s.month++; if (s.month % 3 === 0) { s.quarterPending = 1; s.pause(); }
    }
    if (s.dow % 7 === 0) {
      s.dow = 0; s.changed = true;
      await this.payStaff(); await this.feedDinos(); await this.warnRandom(); await this.randomDisaster();
      if (s.quarters > 3) await this.checkEscapes(); if (s.hungry > 28 && s.quarters > 6) await this.starvingEat();
      s.weekInQ++;
      if (!s.staff[MAINT] && s.neglect < 5) { if (s.quarters > 2 && ++s.neglect > 4 && s.screen === 0) this.host.parkChanged(); } else s.neglect = 0;
    }
    if (r.days[s.month] >> 1 === s.day) {
      let bills = Math.min(s.loan, this.loanPayment()); for (let i = 0; i < NSTAFF; i++) bills += idiv(s16(s.staff[i] * r.salary[i]), 2);
      if (s.cash < bills && this.borrowable()) await this.host.message(this.str(0x80));
      // The original's loop never advances its pointer, so only the first pen counts here.
      if ((s.month === 1 || s.month === 7) && !s.staff[VET] && s.pens[0].species !== -1 && s.pens[0].count && s.quarters > 4) { s.overfed = 1; if (!s.hungry) await this.host.message(this.str(0x89)); }
    }
    if (s.cash > 200000000) { const d = s.cash - 200000000; s.cash -= d; s.cash2 = Math.max(0, s.cash2 - d); }
  }
}
