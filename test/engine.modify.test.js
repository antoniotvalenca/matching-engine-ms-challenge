const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const { MatchingEngine } = require('../src/engine');

describe('alteração de ordens', () => {
  test('reproduz o exemplo do enunciado: mudar o preço recoloca a ordem na faixa certa', () => {
    const engine = new MatchingEngine();
    engine.addLimitOrder('buy', 1000, 200);
    engine.addLimitOrder('buy', 999, 100);
    engine.addLimitOrder('sell', 1050, 100);

    engine.modifyOrder(1, 998, 200);

    assert.deepEqual(engine.getBook(), {
      bids: [
        { id: 2, side: 'buy', price: 999, qty: 100 },
        { id: 1, side: 'buy', price: 998, qty: 200 },
      ],
      offers: [{ id: 3, side: 'sell', price: 1050, qty: 100 }],
    });
  });

  test('mudar o preço para uma faixa ocupada coloca a ordem no fim da fila', () => {
    const engine = new MatchingEngine();
    engine.addLimitOrder('sell', 2100, 100);
    engine.addLimitOrder('sell', 2000, 100);
    engine.addLimitOrder('sell', 2000, 100);

    engine.modifyOrder(1, 2000, 100);

    const ids = engine.getBook().offers.map((order) => order.id);
    assert.deepEqual(ids, [2, 3, 1]);
  });

  test('diminuir só a quantidade perde a prioridade', () => {
    const engine = new MatchingEngine();
    engine.addLimitOrder('buy', 1000, 100);
    engine.addLimitOrder('buy', 1000, 200);

    engine.modifyOrder(1, 1000, 80);

    assert.deepEqual(engine.getBook().bids, [
      { id: 2, side: 'buy', price: 1000, qty: 200 },
      { id: 1, side: 'buy', price: 1000, qty: 80 },
    ]);
  });

  test('aumentar só a quantidade perde a prioridade', () => {
    const engine = new MatchingEngine();
    engine.addLimitOrder('buy', 1000, 100);
    engine.addLimitOrder('buy', 1000, 200);

    engine.modifyOrder(1, 1000, 300);

    assert.deepEqual(engine.getBook().bids, [
      { id: 2, side: 'buy', price: 1000, qty: 200 },
      { id: 1, side: 'buy', price: 1000, qty: 300 },
    ]);
  });

  test('qualquer alteração perde a prioridade, mesmo sem mudar valores', () => {
    const engine = new MatchingEngine();
    engine.addLimitOrder('buy', 1000, 100);
    engine.addLimitOrder('buy', 1000, 200);

    engine.modifyOrder(1, 1000, 100);

    const ids = engine.getBook().bids.map((order) => order.id);
    assert.deepEqual(ids, [2, 1]);
  });

  test('mudar preço e quantidade ao mesmo tempo', () => {
    const engine = new MatchingEngine();
    engine.addLimitOrder('buy', 1000, 100);
    engine.addLimitOrder('buy', 990, 100);

    engine.modifyOrder(2, 1010, 50);

    assert.deepEqual(engine.getBook().bids, [
      { id: 2, side: 'buy', price: 1010, qty: 50 },
      { id: 1, side: 'buy', price: 1000, qty: 100 },
    ]);
  });

  test('a ordem alterada mantém o mesmo id', () => {
    const engine = new MatchingEngine();
    engine.addLimitOrder('buy', 1000, 100);

    const result = engine.modifyOrder(1, 990, 100);

    assert.deepEqual(result, { id: 1, trades: [] });
    assert.equal(engine.getBook().bids[0].id, 1);
  });

  test('novo preço que cruza o livro executa e o restante volta com o mesmo id', () => {
    const engine = new MatchingEngine();
    engine.addLimitOrder('buy', 1000, 200);
    engine.addLimitOrder('sell', 1050, 100);

    const result = engine.modifyOrder(1, 1050, 200);

    assert.deepEqual(result, {
      id: 1,
      trades: [{ price: 1050, qty: 100, orderId: 2 }],
    });
    assert.deepEqual(engine.getBook(), {
      bids: [{ id: 1, side: 'buy', price: 1050, qty: 100 }],
      offers: [],
    });
  });

  test('novo preço que cruza totalmente tira a ordem do livro', () => {
    const engine = new MatchingEngine();
    engine.addLimitOrder('sell', 2000, 100);
    engine.addLimitOrder('buy', 1500, 300);

    engine.modifyOrder(1, 1500, 100);

    assert.deepEqual(engine.getBook(), {
      bids: [{ id: 2, side: 'buy', price: 1500, qty: 200 }],
      offers: [],
    });
  });

  test('ordem alterada continua podendo ser cancelada pelo mesmo id', () => {
    const engine = new MatchingEngine();
    engine.addLimitOrder('buy', 1000, 100);

    engine.modifyOrder(1, 990, 50);
    engine.cancelOrder(1);

    assert.deepEqual(engine.getBook(), { bids: [], offers: [] });
  });

  test('id inexistente lança erro', () => {
    const engine = new MatchingEngine();

    assert.throws(() => engine.modifyOrder(99, 1000, 100), /não encontrada/i);
  });

  test('preço inválido lança erro e não altera o livro', () => {
    const engine = new MatchingEngine();
    engine.addLimitOrder('buy', 1000, 100);

    assert.throws(() => engine.modifyOrder(1, 0, 100), /preço/i);
    assert.deepEqual(engine.getBook().bids, [
      { id: 1, side: 'buy', price: 1000, qty: 100 },
    ]);
  });

  test('quantidade inválida lança erro e não altera o livro', () => {
    const engine = new MatchingEngine();
    engine.addLimitOrder('buy', 1000, 100);

    assert.throws(() => engine.modifyOrder(1, 1000, -5), /quantidade/i);
    assert.deepEqual(engine.getBook().bids, [
      { id: 1, side: 'buy', price: 1000, qty: 100 },
    ]);
  });
});
