const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const { MatchingEngine } = require('../src/engine');

describe('market orders', () => {
  test('market buy executa contra o melhor offer, ao preço do offer', () => {
    const engine = new MatchingEngine();
    engine.addLimitOrder('sell', 2100, 100);
    engine.addLimitOrder('sell', 2000, 100);

    const result = engine.addMarketOrder('buy', 100);

    assert.deepEqual(result, { trades: [{ price: 2000, qty: 100, orderId: 2 }] });
    assert.deepEqual(engine.getBook().offers, [
      { id: 1, side: 'sell', price: 2100, qty: 100 },
    ]);
  });

  test('market sell executa contra o melhor bid, ao preço do bid', () => {
    const engine = new MatchingEngine();
    engine.addLimitOrder('buy', 900, 100);
    engine.addLimitOrder('buy', 1000, 100);

    const result = engine.addMarketOrder('sell', 100);

    assert.deepEqual(result.trades, [{ price: 1000, qty: 100, orderId: 2 }]);
    assert.deepEqual(engine.getBook().bids, [
      { id: 1, side: 'buy', price: 900, qty: 100 },
    ]);
  });

  test('execução parcial deixa o restante da ordem no livro', () => {
    const engine = new MatchingEngine();
    engine.addLimitOrder('sell', 2000, 100);

    const result = engine.addMarketOrder('buy', 30);

    assert.deepEqual(result.trades, [{ price: 2000, qty: 30, orderId: 1 }]);
    assert.deepEqual(engine.getBook().offers, [
      { id: 1, side: 'sell', price: 2000, qty: 70 },
    ]);
  });

  test('consome ordens do mesmo preço respeitando a ordem de chegada', () => {
    const engine = new MatchingEngine();
    engine.addLimitOrder('sell', 2000, 100);
    engine.addLimitOrder('sell', 2000, 200);

    const result = engine.addMarketOrder('buy', 150);

    assert.deepEqual(result.trades, [
      { price: 2000, qty: 100, orderId: 1 },
      { price: 2000, qty: 50, orderId: 2 },
    ]);
    assert.deepEqual(engine.getBook().offers, [
      { id: 2, side: 'sell', price: 2000, qty: 150 },
    ]);
  });

  test('atravessa vários níveis de preço, do melhor para o pior', () => {
    const engine = new MatchingEngine();
    engine.addLimitOrder('sell', 2100, 100);
    engine.addLimitOrder('sell', 2000, 100);

    const result = engine.addMarketOrder('buy', 150);

    assert.deepEqual(result.trades, [
      { price: 2000, qty: 100, orderId: 2 },
      { price: 2100, qty: 50, orderId: 1 },
    ]);
    assert.deepEqual(engine.getBook().offers, [
      { id: 1, side: 'sell', price: 2100, qty: 50 },
    ]);
  });

  test('market com livro vazio não gera trades', () => {
    const engine = new MatchingEngine();

    const result = engine.addMarketOrder('buy', 100);

    assert.deepEqual(result, { trades: [] });
    assert.deepEqual(engine.getBook(), { bids: [], offers: [] });
  });

  test('market maior que a liquidez executa o disponível e descarta o resto', () => {
    const engine = new MatchingEngine();
    engine.addLimitOrder('sell', 2000, 150);

    const result = engine.addMarketOrder('buy', 200);

    assert.deepEqual(result.trades, [{ price: 2000, qty: 150, orderId: 1 }]);
    assert.deepEqual(engine.getBook(), { bids: [], offers: [] });
  });

  test('market não consome o próprio lado do livro', () => {
    const engine = new MatchingEngine();
    engine.addLimitOrder('buy', 1000, 100);

    const result = engine.addMarketOrder('buy', 50);

    assert.deepEqual(result.trades, []);
    assert.deepEqual(engine.getBook().bids, [
      { id: 1, side: 'buy', price: 1000, qty: 100 },
    ]);
  });

  test('market não recebe id: a próxima limit continua a sequência', () => {
    const engine = new MatchingEngine();
    engine.addLimitOrder('sell', 2000, 100);
    engine.addMarketOrder('buy', 10);

    assert.equal(engine.addLimitOrder('buy', 1000, 100).id, 2);
  });
});

describe('validação de market orders', () => {
  for (const qty of [0, -10, 1.5, NaN, '100']) {
    test(`rejeita quantidade inválida: ${String(qty)}`, () => {
      const engine = new MatchingEngine();
      assert.throws(() => engine.addMarketOrder('buy', qty), /quantidade/i);
    });
  }

  test('rejeita side inválido', () => {
    const engine = new MatchingEngine();
    assert.throws(() => engine.addMarketOrder('hold', 100), /side/i);
  });
});
