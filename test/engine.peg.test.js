import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { MatchingEngine } from '../src/engine.js';

const createExampleBook = () => {
  const engine = new MatchingEngine();
  engine.addLimitOrder('buy', 1000, 200);
  engine.addLimitOrder('buy', 999, 100);
  engine.addLimitOrder('sell', 1050, 100);
  return engine;
};

describe('peg orders: exemplo do enunciado', () => {
  test('peg bid entra no preço do bid, atrás das ordens que já estavam lá', () => {
    const engine = createExampleBook();

    const result = engine.addPegOrder('bid', 'buy', 150);

    assert.deepEqual(result, { id: 4, trades: [] });
    assert.deepEqual(engine.getBook().bids, [
      { id: 1, side: 'buy', price: 1000, qty: 200 },
      { id: 4, side: 'buy', price: 1000, qty: 150, peg: 'bid' },
      { id: 2, side: 'buy', price: 999, qty: 100 },
    ]);
  });

  test('quando surge um bid melhor, a peg sobe junto e fica atrás dele', () => {
    const engine = createExampleBook();
    engine.addPegOrder('bid', 'buy', 150);

    engine.addLimitOrder('buy', 1010, 300);

    assert.deepEqual(engine.getBook().bids, [
      { id: 5, side: 'buy', price: 1010, qty: 300 },
      { id: 4, side: 'buy', price: 1010, qty: 150, peg: 'bid' },
      { id: 1, side: 'buy', price: 1000, qty: 200 },
      { id: 2, side: 'buy', price: 999, qty: 100 },
    ]);
  });
});

describe('peg orders: acompanhando a referência', () => {
  test('peg desce quando o bid de referência é cancelado', () => {
    const engine = createExampleBook();
    engine.addPegOrder('bid', 'buy', 150);
    engine.addLimitOrder('buy', 1010, 300);

    engine.cancelOrder(5);

    const peg = engine.getBook().bids.find((order) => order.id === 4);
    assert.equal(peg.price, 1000);
  });

  test('peg desce quando o bid de referência é consumido', () => {
    const engine = createExampleBook();
    engine.addPegOrder('bid', 'buy', 150);
    engine.addLimitOrder('buy', 1010, 300);

    engine.addMarketOrder('sell', 300);

    assert.deepEqual(engine.getBook().bids, [
      { id: 1, side: 'buy', price: 1000, qty: 200 },
      { id: 4, side: 'buy', price: 1000, qty: 150, peg: 'bid' },
      { id: 2, side: 'buy', price: 999, qty: 100 },
    ]);
  });

  test('peg acompanha quando o bid de referência é alterado', () => {
    const engine = createExampleBook();
    engine.addPegOrder('bid', 'buy', 150);

    engine.updateOrder(1, 1020, 200);

    const peg = engine.getBook().bids.find((order) => order.id === 4);
    assert.equal(peg.price, 1020);
  });

  test('peg offer acompanha o melhor preço de venda', () => {
    const engine = createExampleBook();
    engine.addLimitOrder('sell', 1100, 50);

    engine.addPegOrder('offer', 'sell', 80);
    assert.equal(engine.getBook().offers[1].price, 1050);

    engine.addLimitOrder('sell', 1040, 100);

    assert.deepEqual(engine.getBook().offers, [
      { id: 6, side: 'sell', price: 1040, qty: 100 },
      { id: 5, side: 'sell', price: 1040, qty: 80, peg: 'offer' },
      { id: 3, side: 'sell', price: 1050, qty: 100 },
      { id: 4, side: 'sell', price: 1100, qty: 50 },
    ]);
  });

  test('peg ignora outras pegs ao procurar a referência', () => {
    const engine = new MatchingEngine();
    engine.addLimitOrder('buy', 1000, 100);
    engine.addPegOrder('bid', 'buy', 50);
    engine.addPegOrder('bid', 'buy', 60);

    engine.cancelOrder(1);
    engine.addLimitOrder('buy', 900, 100);

    const prices = engine.getBook().bids.map((order) => order.price);
    assert.deepEqual(prices, [900, 900, 900]);
  });

  test('sem referência, a peg mantém o último preço', () => {
    const engine = new MatchingEngine();
    engine.addLimitOrder('buy', 1000, 100);
    engine.addPegOrder('bid', 'buy', 50);

    engine.cancelOrder(1);

    assert.deepEqual(engine.getBook().bids, [
      { id: 2, side: 'buy', price: 1000, qty: 50, peg: 'bid' },
    ]);
  });
});

describe('peg orders: como ordem do livro', () => {
  test('peg pode ser executada por uma market, ao preço dela', () => {
    const engine = new MatchingEngine();
    engine.addLimitOrder('buy', 1000, 100);
    engine.addPegOrder('bid', 'buy', 50);

    const result = engine.addMarketOrder('sell', 150);

    assert.deepEqual(result.trades, [
      { price: 1000, qty: 100, orderId: 1 },
      { price: 1000, qty: 50, orderId: 2 },
    ]);
  });

  test('peg pode ser cancelada pelo id', () => {
    const engine = new MatchingEngine();
    engine.addLimitOrder('buy', 1000, 100);
    engine.addPegOrder('bid', 'buy', 50);

    engine.cancelOrder(2);

    assert.equal(engine.getBook().bids.length, 1);
  });

  test('alterar uma peg lança erro', () => {
    const engine = new MatchingEngine();
    engine.addLimitOrder('buy', 1000, 100);
    engine.addPegOrder('bid', 'buy', 50);

    assert.throws(() => engine.updateOrder(2, 1000, 80), /peg/i);
  });
});

describe('peg orders: validação', () => {
  test('sem bid no livro, peg bid é rejeitada e não consome id', () => {
    const engine = new MatchingEngine();
    engine.addLimitOrder('sell', 1050, 100);

    assert.throws(() => engine.addPegOrder('bid', 'buy', 150), /referência/i);
    assert.equal(engine.addLimitOrder('buy', 1000, 100).id, 2);
  });

  test('sem offer no livro, peg offer é rejeitada', () => {
    const engine = new MatchingEngine();

    assert.throws(() => engine.addPegOrder('offer', 'sell', 150), /referência/i);
  });

  test('combinações peg bid sell e peg offer buy são rejeitadas', () => {
    const engine = createExampleBook();

    assert.throws(() => engine.addPegOrder('bid', 'sell', 100), /peg/i);
    assert.throws(() => engine.addPegOrder('offer', 'buy', 100), /peg/i);
  });

  test('referência inválida é rejeitada', () => {
    const engine = createExampleBook();

    assert.throws(() => engine.addPegOrder('mid', 'buy', 100), /peg/i);
  });

  test('quantidade inválida é rejeitada', () => {
    const engine = createExampleBook();

    assert.throws(() => engine.addPegOrder('bid', 'buy', 0), /quantidade/i);
  });
});
