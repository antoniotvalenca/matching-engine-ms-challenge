import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { MatchingEngine } from '../../src/engine.js';
import { bid, offer, trade, ignoreError } from '../helpers.js';

describe('cancelOrder', () => {
  describe('comportamento', () => {
    test('deve remover um bid mantendo a ordem dos demais', () => {
      const engine = new MatchingEngine();
      engine.addLimitOrder('buy', 1000, 100);
      engine.addLimitOrder('buy', 1000, 200);
      engine.addLimitOrder('buy', 1000, 300);

      engine.cancelOrder(2);

      assert.deepEqual(engine.getBook().bids, [bid(1, 1000, 100), bid(3, 1000, 300)]);
    });

    test('deve remover uma offer', () => {
      const engine = new MatchingEngine();
      engine.addLimitOrder('buy', 1000, 100);
      engine.addLimitOrder('sell', 2000, 100);

      engine.cancelOrder(2);

      assert.deepEqual(engine.getBook(), { bids: [bid(1, 1000, 100)], offers: [] });
    });

    test('deve devolver a ordem cancelada', () => {
      const engine = new MatchingEngine();
      engine.addLimitOrder('sell', 2000, 100);

      const cancelledOrder = engine.cancelOrder(1);

      assert.deepEqual(cancelledOrder, offer(1, 2000, 100));
    });

    test('não deve deixar a ordem cancelada ser consumida por uma market', () => {
      const engine = new MatchingEngine();
      engine.addLimitOrder('sell', 2000, 100);
      engine.addLimitOrder('sell', 2100, 100);
      engine.cancelOrder(1);

      const result = engine.addMarketOrder('buy', 100);

      assert.deepEqual(result.trades, [trade(2100, 100, 2)]);
    });

    test('não deve deixar a ordem cancelada ser consumida por uma limit', () => {
      const engine = new MatchingEngine();
      engine.addLimitOrder('buy', 1000, 100);
      engine.cancelOrder(1);

      const result = engine.addLimitOrder('sell', 1000, 100);

      assert.deepEqual(result.trades, []);
    });
  });

  describe('casos extremos', () => {
    test('deve devolver só o restante de uma ordem parcialmente executada', () => {
      const engine = new MatchingEngine();
      engine.addLimitOrder('sell', 2000, 100);
      engine.addMarketOrder('buy', 30);

      const cancelledOrder = engine.cancelOrder(1);

      assert.deepEqual(cancelledOrder, offer(1, 2000, 70));
    });

    test('deve tirar do livro o restante de uma ordem parcialmente executada', () => {
      const engine = new MatchingEngine();
      engine.addLimitOrder('sell', 2000, 100);
      engine.addMarketOrder('buy', 30);

      engine.cancelOrder(1);

      assert.deepEqual(engine.getBook(), { bids: [], offers: [] });
    });
  });

  describe('validação', () => {
    test('deve rejeitar id inexistente', () => {
      const engine = new MatchingEngine();

      assert.throws(() => engine.cancelOrder(99), /não encontrada/i);
    });

    test('não deve alterar o livro quando o id não existe', () => {
      const engine = new MatchingEngine();
      engine.addLimitOrder('buy', 1000, 100);

      ignoreError(() => engine.cancelOrder(99));

      assert.deepEqual(engine.getBook(), { bids: [bid(1, 1000, 100)], offers: [] });
    });

    test('deve rejeitar cancelar a mesma ordem duas vezes', () => {
      const engine = new MatchingEngine();
      engine.addLimitOrder('buy', 1000, 100);
      engine.cancelOrder(1);

      assert.throws(() => engine.cancelOrder(1), /não encontrada/i);
    });

    test('deve rejeitar cancelar uma ordem totalmente executada', () => {
      const engine = new MatchingEngine();
      engine.addLimitOrder('sell', 2000, 100);
      engine.addMarketOrder('buy', 100);

      assert.throws(() => engine.cancelOrder(1), /não encontrada/i);
    });
  });
});
