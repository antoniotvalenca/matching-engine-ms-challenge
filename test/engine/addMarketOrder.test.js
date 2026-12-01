import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { MatchingEngine } from '../../src/engine.js';
import { bid, offer, trade } from '../helpers.js';

describe('addMarketOrder', () => {
  describe('comportamento', () => {
    test('deve executar uma compra contra o melhor offer, ao preço do offer', () => {
      const engine = new MatchingEngine();
      engine.addLimitOrder('sell', 2100, 100);
      engine.addLimitOrder('sell', 2000, 100);

      const result = engine.addMarketOrder('buy', 100);

      assert.deepEqual(result.trades, [trade(2000, 100, 2)]);
    });

    test('deve remover do livro o offer totalmente executado', () => {
      const engine = new MatchingEngine();
      engine.addLimitOrder('sell', 2100, 100);
      engine.addLimitOrder('sell', 2000, 100);

      engine.addMarketOrder('buy', 100);

      assert.deepEqual(engine.getBook(), { bids: [], offers: [offer(1, 2100, 100)] });
    });

    test('deve executar uma venda contra o melhor bid, ao preço do bid', () => {
      const engine = new MatchingEngine();
      engine.addLimitOrder('buy', 900, 100);
      engine.addLimitOrder('buy', 1000, 100);

      const result = engine.addMarketOrder('sell', 100);

      assert.deepEqual(result.trades, [trade(1000, 100, 2)]);
    });

    test('deve deixar no livro o restante da ordem parcialmente executada', () => {
      const engine = new MatchingEngine();
      engine.addLimitOrder('sell', 2000, 100);

      engine.addMarketOrder('buy', 30);

      assert.deepEqual(engine.getBook(), { bids: [], offers: [offer(1, 2000, 70)] });
    });

    test('deve atravessar vários níveis de preço, do melhor para o pior', () => {
      const engine = new MatchingEngine();
      engine.addLimitOrder('sell', 2100, 100);
      engine.addLimitOrder('sell', 2000, 100);

      const result = engine.addMarketOrder('buy', 150);

      assert.deepEqual(result.trades, [trade(2000, 100, 2), trade(2100, 50, 1)]);
    });

    test('deve devolver apenas os trades, sem id', () => {
      const engine = new MatchingEngine();
      engine.addLimitOrder('sell', 2000, 100);

      const result = engine.addMarketOrder('buy', 100);

      assert.deepEqual(result, { trades: [trade(2000, 100, 1)] });
    });

    test('não deve consumir um id', () => {
      const engine = new MatchingEngine();
      engine.addLimitOrder('sell', 2000, 100);
      engine.addMarketOrder('buy', 10);

      const result = engine.addLimitOrder('buy', 1000, 100);

      assert.equal(result.id, 2);
    });
  });

  describe('prioridade', () => {
    test('deve consumir ordens do mesmo preço na ordem de chegada', () => {
      const engine = new MatchingEngine();
      engine.addLimitOrder('sell', 2000, 100);
      engine.addLimitOrder('sell', 2000, 200);

      const result = engine.addMarketOrder('buy', 150);

      assert.deepEqual(result.trades, [trade(2000, 100, 1), trade(2000, 50, 2)]);
    });
  });

  describe('casos extremos', () => {
    test('não deve gerar trades com o livro vazio', () => {
      const engine = new MatchingEngine();

      const result = engine.addMarketOrder('buy', 100);

      assert.deepEqual(result.trades, []);
    });

    test('deve executar só a liquidez disponível quando a ordem é maior que o livro', () => {
      const engine = new MatchingEngine();
      engine.addLimitOrder('sell', 2000, 150);

      const result = engine.addMarketOrder('buy', 200);

      assert.deepEqual(result.trades, [trade(2000, 150, 1)]);
    });

    test('deve descartar a quantidade não executada, sem colocá-la no livro', () => {
      const engine = new MatchingEngine();
      engine.addLimitOrder('sell', 2000, 150);

      engine.addMarketOrder('buy', 200);

      assert.deepEqual(engine.getBook(), { bids: [], offers: [] });
    });

    test('não deve consumir ordens do próprio lado', () => {
      const engine = new MatchingEngine();
      engine.addLimitOrder('buy', 1000, 100);

      engine.addMarketOrder('buy', 50);

      assert.deepEqual(engine.getBook(), { bids: [bid(1, 1000, 100)], offers: [] });
    });
  });

  describe('validação', () => {
    [0, -10, 1.5, NaN, '100'].forEach((qty) => {
      test(`deve rejeitar a quantidade inválida ${String(qty)}`, () => {
        const engine = new MatchingEngine();

        assert.throws(() => engine.addMarketOrder('buy', qty), /quantidade/i);
      });
    });

    test('deve rejeitar side inválido', () => {
      const engine = new MatchingEngine();

      assert.throws(() => engine.addMarketOrder('hold', 100), /side/i);
    });
  });
});
