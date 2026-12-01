const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const { MatchingEngine } = require('../src/engine');

describe('limit orders entrando no livro', () => {
  test('uma limit buy aparece nos bids com id, preço e quantidade', () => {
    const engine = new MatchingEngine();

    const result = engine.addLimitOrder('buy', 1000, 100);

    assert.deepEqual(result, { id: 1, trades: [] });
    assert.deepEqual(engine.getBook(), {
      bids: [{ id: 1, side: 'buy', price: 1000, qty: 100 }],
      offers: [],
    });
  });

  test('uma limit sell aparece nos offers', () => {
    const engine = new MatchingEngine();

    engine.addLimitOrder('sell', 2000, 50);

    assert.deepEqual(engine.getBook(), {
      bids: [],
      offers: [{ id: 1, side: 'sell', price: 2000, qty: 50 }],
    });
  });

  test('bids ficam ordenados do maior preço para o menor', () => {
    const engine = new MatchingEngine();

    engine.addLimitOrder('buy', 999, 100);
    engine.addLimitOrder('buy', 1010, 100);
    engine.addLimitOrder('buy', 1000, 100);

    const prices = engine.getBook().bids.map((order) => order.price);
    assert.deepEqual(prices, [1010, 1000, 999]);
  });

  test('offers ficam ordenados do menor preço para o maior', () => {
    const engine = new MatchingEngine();

    engine.addLimitOrder('sell', 1100, 100);
    engine.addLimitOrder('sell', 1050, 100);
    engine.addLimitOrder('sell', 1200, 100);

    const prices = engine.getBook().offers.map((order) => order.price);
    assert.deepEqual(prices, [1050, 1100, 1200]);
  });

  test('ordens no mesmo preço respeitam a ordem de chegada', () => {
    const engine = new MatchingEngine();

    engine.addLimitOrder('sell', 2000, 100);
    engine.addLimitOrder('sell', 1900, 50);
    engine.addLimitOrder('sell', 2000, 200);

    const ids = engine.getBook().offers.map((order) => order.id);
    assert.deepEqual(ids, [2, 1, 3]);
  });

  test('ids são gerados em sequência, independente do lado', () => {
    const engine = new MatchingEngine();

    assert.equal(engine.addLimitOrder('buy', 1000, 1).id, 1);
    assert.equal(engine.addLimitOrder('sell', 2000, 1).id, 2);
    assert.equal(engine.addLimitOrder('buy', 900, 1).id, 3);
  });

  test('getBook devolve uma cópia: alterar o resultado não altera o livro', () => {
    const engine = new MatchingEngine();
    engine.addLimitOrder('buy', 1000, 100);

    const book = engine.getBook();
    book.bids[0].qty = 999;
    book.bids.push({ id: 99, side: 'buy', price: 1, qty: 1 });

    assert.deepEqual(engine.getBook().bids, [
      { id: 1, side: 'buy', price: 1000, qty: 100 },
    ]);
  });
});

describe('validação de limit orders', () => {
  for (const qty of [0, -10, 1.5, NaN, '100']) {
    test(`rejeita quantidade inválida: ${String(qty)}`, () => {
      const engine = new MatchingEngine();
      assert.throws(() => engine.addLimitOrder('buy', 1000, qty), /quantidade/i);
    });
  }

  for (const price of [0, -100, 10.5, NaN, '1000']) {
    test(`rejeita preço inválido: ${String(price)}`, () => {
      const engine = new MatchingEngine();
      assert.throws(() => engine.addLimitOrder('buy', price, 100), /preço/i);
    });
  }

  test('rejeita side inválido', () => {
    const engine = new MatchingEngine();
    assert.throws(() => engine.addLimitOrder('hold', 1000, 100), /side/i);
  });

  test('ordem rejeitada não entra no livro nem consome id', () => {
    const engine = new MatchingEngine();

    assert.throws(() => engine.addLimitOrder('buy', 1000, 0));
    const result = engine.addLimitOrder('buy', 1000, 100);

    assert.equal(result.id, 1);
    assert.equal(engine.getBook().bids.length, 1);
  });
});
