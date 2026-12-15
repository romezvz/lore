/**
 * Picks indexes from a list in random order without repeats: every item appears once before any
 * comes back, and a new round never starts with the item that ended the previous one, so the
 * same question never shows twice in a row. State lives in memory only.
 */
export class Deck {
  private order: number[] = [];
  private last = -1;

  constructor(
    private readonly size: number,
    private readonly random: () => number = Math.random,
  ) {}

  /** Next index. `avoid` (for example the index on screen) is never returned when size > 1. */
  next(avoid = this.last): number {
    if (this.size <= 1) return (this.last = 0);
    if (this.order.length === 0) this.order = this.shuffle();
    let index = this.order.findIndex((item) => item !== avoid);
    if (index === -1) {
      this.order = this.shuffle();
      index = this.order.findIndex((item) => item !== avoid);
    }
    const [value] = this.order.splice(index, 1);
    return (this.last = value);
  }

  private shuffle(): number[] {
    const items = Array.from({ length: this.size }, (_, i) => i);
    for (let i = items.length - 1; i > 0; i--) {
      const j = Math.floor(this.random() * (i + 1));
      [items[i], items[j]] = [items[j], items[i]];
    }
    return items;
  }
}
