import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { MatchingEngine } from '../../src/engine.js';
import { bid } from '../helpers.js';

describe('getBook', () => {
  describe('comportamento', () => {
    test('deve devolver o livro vazio numa engine nova', () => {
      const engine = new MatchingEngine();

      const book = engine.getBook();

      assert.deepEqual(book, { bids: [], offers: [] });
    });

    test('deve devolver uma cópia que, se alterada, não muda o livro', () => {
      const engine = new MatchingEngine();
      engine.addLimitOrder('buy', 1000, 100);
      const book = engine.getBook();

      book.bids[0].qty = 999;
      book.bids.push(bid(99, 1, 1));

      assert.deepEqual(engine.getBook().bids, [bid(1, 1000, 100)]);
    });
  });
});
