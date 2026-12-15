import { Deck } from './deck';

describe('Deck', () => {
  it('never returns the same index twice in a row', () => {
    for (const size of [2, 3, 10, 12]) {
      const deck = new Deck(size);
      let previous = deck.next();
      for (let i = 0; i < 500; i++) {
        const value = deck.next(previous);
        expect(value).not.toBe(previous);
        previous = value;
      }
    }
  });

  it('shows every item once before any repeats', () => {
    const deck = new Deck(10);
    const round = new Set(Array.from({ length: 10 }, () => deck.next()));
    expect(round.size).toBe(10);
  });

  it('avoids the index on screen when starting a new round', () => {
    const deck = new Deck(3, () => 0);
    for (let i = 0; i < 50; i++) {
      const avoid = i % 3;
      expect(deck.next(avoid)).not.toBe(avoid);
    }
  });

  it('handles a single item', () => {
    const deck = new Deck(1);
    expect(deck.next()).toBe(0);
    expect(deck.next()).toBe(0);
  });
});
