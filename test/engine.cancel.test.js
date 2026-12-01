const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const { MatchingEngine } = require('../src/engine');

describe('cancelamento de ordens', () => {
  test('cancelar um bid remove só ele e mantém a ordem dos demais', () => {
    const engine = new MatchingEngine();
    engine.addLimitOrder('buy', 1000, 100);
    engine.addLimitOrder('buy', 1000, 200);
    engine.addLimitOrder('buy', 1000, 300);

    engine.cancelOrder(2);

    assert.deepEqual(engine.getBook().bids, [
      { id: 1, side: 'buy', price: 1000, qty: 100 },
      { id: 3, side: 'buy', price: 1000, qty: 300 },
    ]);
  });

  test('cancelar uma offer remove ela do livro', () => {
    const engine = new MatchingEngine();
    engine.addLimitOrder('buy', 1000, 100);
    engine.addLimitOrder('sell', 2000, 100);

    engine.cancelOrder(2);

    assert.deepEqual(engine.getBook(), {
      bids: [{ id: 1, side: 'buy', price: 1000, qty: 100 }],
      offers: [],
    });
  });

  test('devolve a ordem cancelada', () => {
    const engine = new MatchingEngine();
    engine.addLimitOrder('sell', 2000, 100);

    const cancelled = engine.cancelOrder(1);

    assert.deepEqual(cancelled, { id: 1, side: 'sell', price: 2000, qty: 100 });
  });

  test('ordem cancelada não é mais consumida por market', () => {
    const engine = new MatchingEngine();
    engine.addLimitOrder('sell', 2000, 100);
    engine.addLimitOrder('sell', 2100, 100);

    engine.cancelOrder(1);
    const result = engine.addMarketOrder('buy', 100);

    assert.deepEqual(result.trades, [{ price: 2100, qty: 100, orderId: 2 }]);
  });

  test('ordem cancelada não é mais consumida por limit', () => {
    const engine = new MatchingEngine();
    engine.addLimitOrder('buy', 1000, 100);

    engine.cancelOrder(1);
    const result = engine.addLimitOrder('sell', 1000, 100);

    assert.deepEqual(result.trades, []);
    assert.deepEqual(engine.getBook().offers, [
      { id: 2, side: 'sell', price: 1000, qty: 100 },
    ]);
  });

  test('cancelar ordem parcialmente executada remove o restante', () => {
    const engine = new MatchingEngine();
    engine.addLimitOrder('sell', 2000, 100);
    engine.addMarketOrder('buy', 30);

    const cancelled = engine.cancelOrder(1);

    assert.equal(cancelled.qty, 70);
    assert.deepEqual(engine.getBook(), { bids: [], offers: [] });
  });

  test('id inexistente lança erro', () => {
    const engine = new MatchingEngine();
    engine.addLimitOrder('buy', 1000, 100);

    assert.throws(() => engine.cancelOrder(99), /não encontrada/i);
    assert.equal(engine.getBook().bids.length, 1);
  });

  test('cancelar a mesma ordem duas vezes lança erro na segunda', () => {
    const engine = new MatchingEngine();
    engine.addLimitOrder('buy', 1000, 100);

    engine.cancelOrder(1);

    assert.throws(() => engine.cancelOrder(1), /não encontrada/i);
  });

  test('cancelar ordem totalmente executada lança erro', () => {
    const engine = new MatchingEngine();
    engine.addLimitOrder('sell', 2000, 100);
    engine.addMarketOrder('buy', 100);

    assert.throws(() => engine.cancelOrder(1), /não encontrada/i);
  });
});
