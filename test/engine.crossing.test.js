const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const { MatchingEngine } = require('../src/engine');

describe('limit orders que cruzam o livro', () => {
  test('limit buy acima do melhor offer executa ao preço do offer', () => {
    const engine = new MatchingEngine();
    engine.addLimitOrder('sell', 2000, 100);

    const result = engine.addLimitOrder('buy', 2500, 100);

    assert.deepEqual(result, {
      id: 2,
      trades: [{ price: 2000, qty: 100, orderId: 1 }],
    });
    assert.deepEqual(engine.getBook(), { bids: [], offers: [] });
  });

  test('limit buy exatamente no preço do offer executa', () => {
    const engine = new MatchingEngine();
    engine.addLimitOrder('sell', 2000, 100);

    const result = engine.addLimitOrder('buy', 2000, 100);

    assert.deepEqual(result.trades, [{ price: 2000, qty: 100, orderId: 1 }]);
    assert.deepEqual(engine.getBook(), { bids: [], offers: [] });
  });

  test('limit buy abaixo do offer não executa e fica no livro', () => {
    const engine = new MatchingEngine();
    engine.addLimitOrder('sell', 2000, 100);

    const result = engine.addLimitOrder('buy', 1999, 100);

    assert.deepEqual(result, { id: 2, trades: [] });
    assert.deepEqual(engine.getBook(), {
      bids: [{ id: 2, side: 'buy', price: 1999, qty: 100 }],
      offers: [{ id: 1, side: 'sell', price: 2000, qty: 100 }],
    });
  });

  test('execução parcial: o restante fica no livro ao preço-limite', () => {
    const engine = new MatchingEngine();
    engine.addLimitOrder('sell', 2000, 100);

    const result = engine.addLimitOrder('buy', 2200, 250);

    assert.deepEqual(result.trades, [{ price: 2000, qty: 100, orderId: 1 }]);
    assert.deepEqual(engine.getBook(), {
      bids: [{ id: 2, side: 'buy', price: 2200, qty: 150 }],
      offers: [],
    });
  });

  test('atravessa vários preços e para no preço-limite', () => {
    const engine = new MatchingEngine();
    engine.addLimitOrder('sell', 2000, 100);
    engine.addLimitOrder('sell', 2100, 100);
    engine.addLimitOrder('sell', 2200, 100);

    const result = engine.addLimitOrder('buy', 2100, 300);

    assert.deepEqual(result.trades, [
      { price: 2000, qty: 100, orderId: 1 },
      { price: 2100, qty: 100, orderId: 2 },
    ]);
    assert.deepEqual(engine.getBook(), {
      bids: [{ id: 4, side: 'buy', price: 2100, qty: 100 }],
      offers: [{ id: 3, side: 'sell', price: 2200, qty: 100 }],
    });
  });

  test('respeita a ordem de chegada entre ordens do mesmo preço', () => {
    const engine = new MatchingEngine();
    engine.addLimitOrder('sell', 2000, 100);
    engine.addLimitOrder('sell', 2000, 100);

    const result = engine.addLimitOrder('buy', 2000, 150);

    assert.deepEqual(result.trades, [
      { price: 2000, qty: 100, orderId: 1 },
      { price: 2000, qty: 50, orderId: 2 },
    ]);
  });

  test('limit totalmente executada recebe id mas não entra no livro', () => {
    const engine = new MatchingEngine();
    engine.addLimitOrder('sell', 2000, 300);

    const result = engine.addLimitOrder('buy', 2000, 100);

    assert.equal(result.id, 2);
    assert.deepEqual(engine.getBook(), {
      bids: [],
      offers: [{ id: 1, side: 'sell', price: 2000, qty: 200 }],
    });
  });

  test('limit sell abaixo do melhor bid executa ao preço do bid', () => {
    const engine = new MatchingEngine();
    engine.addLimitOrder('buy', 1000, 100);

    const result = engine.addLimitOrder('sell', 900, 100);

    assert.deepEqual(result.trades, [{ price: 1000, qty: 100, orderId: 1 }]);
    assert.deepEqual(engine.getBook(), { bids: [], offers: [] });
  });

  test('limit sell acima do bid não executa e fica no livro', () => {
    const engine = new MatchingEngine();
    engine.addLimitOrder('buy', 1000, 100);

    const result = engine.addLimitOrder('sell', 1001, 100);

    assert.deepEqual(result.trades, []);
    assert.deepEqual(engine.getBook().offers, [
      { id: 2, side: 'sell', price: 1001, qty: 100 },
    ]);
  });

  test('limit sell atravessa bids e para no preço-limite', () => {
    const engine = new MatchingEngine();
    engine.addLimitOrder('buy', 1000, 100);
    engine.addLimitOrder('buy', 990, 100);
    engine.addLimitOrder('buy', 980, 100);

    const result = engine.addLimitOrder('sell', 990, 250);

    assert.deepEqual(result.trades, [
      { price: 1000, qty: 100, orderId: 1 },
      { price: 990, qty: 100, orderId: 2 },
    ]);
    assert.deepEqual(engine.getBook(), {
      bids: [{ id: 3, side: 'buy', price: 980, qty: 100 }],
      offers: [{ id: 4, side: 'sell', price: 990, qty: 50 }],
    });
  });
});
