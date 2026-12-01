import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { MatchingEngine } from '../../src/engine.js';
import { bid, offer, trade, ignoreError } from '../helpers.js';

describe('addLimitOrder', () => {
  describe('comportamento', () => {
    test('deve devolver o id e nenhum trade quando não cruza o livro', () => {
      const engine = new MatchingEngine();

      const result = engine.addLimitOrder('buy', 1000, 100);

      assert.deepEqual(result, { id: 1, trades: [] });
    });

    test('deve colocar uma compra nos bids', () => {
      const engine = new MatchingEngine();

      engine.addLimitOrder('buy', 1000, 100);

      assert.deepEqual(engine.getBook(), { bids: [bid(1, 1000, 100)], offers: [] });
    });

    test('deve colocar uma venda nas offers', () => {
      const engine = new MatchingEngine();

      engine.addLimitOrder('sell', 2000, 50);

      assert.deepEqual(engine.getBook(), { bids: [], offers: [offer(1, 2000, 50)] });
    });

    test('deve gerar ids em sequência, independente do lado', () => {
      const engine = new MatchingEngine();

      const ids = [
        engine.addLimitOrder('buy', 1000, 1).id,
        engine.addLimitOrder('sell', 2000, 1).id,
        engine.addLimitOrder('buy', 900, 1).id,
      ];

      assert.deepEqual(ids, [1, 2, 3]);
    });
  });

  describe('prioridade', () => {
    test('deve ordenar os bids do maior preço para o menor', () => {
      const engine = new MatchingEngine();

      engine.addLimitOrder('buy', 999, 100);
      engine.addLimitOrder('buy', 1010, 100);
      engine.addLimitOrder('buy', 1000, 100);

      assert.deepEqual(engine.getBook().bids, [
        bid(2, 1010, 100),
        bid(3, 1000, 100),
        bid(1, 999, 100),
      ]);
    });

    test('deve ordenar as offers do menor preço para o maior', () => {
      const engine = new MatchingEngine();

      engine.addLimitOrder('sell', 1100, 100);
      engine.addLimitOrder('sell', 1050, 100);
      engine.addLimitOrder('sell', 1200, 100);

      assert.deepEqual(engine.getBook().offers, [
        offer(2, 1050, 100),
        offer(1, 1100, 100),
        offer(3, 1200, 100),
      ]);
    });

    test('deve respeitar a ordem de chegada entre ordens do mesmo preço', () => {
      const engine = new MatchingEngine();

      engine.addLimitOrder('sell', 2000, 100);
      engine.addLimitOrder('sell', 1900, 50);
      engine.addLimitOrder('sell', 2000, 200);

      assert.deepEqual(engine.getBook().offers, [
        offer(2, 1900, 50),
        offer(1, 2000, 100),
        offer(3, 2000, 200),
      ]);
    });

    test('deve consumir ordens do mesmo preço na ordem de chegada ao cruzar', () => {
      const engine = new MatchingEngine();
      engine.addLimitOrder('sell', 2000, 100);
      engine.addLimitOrder('sell', 2000, 100);

      const result = engine.addLimitOrder('buy', 2000, 150);

      assert.deepEqual(result.trades, [trade(2000, 100, 1), trade(2000, 50, 2)]);
    });
  });

  describe('cruzamento', () => {
    test('deve executar uma compra acima do melhor offer ao preço do offer', () => {
      const engine = new MatchingEngine();
      engine.addLimitOrder('sell', 2000, 100);

      const result = engine.addLimitOrder('buy', 2500, 100);

      assert.deepEqual(result.trades, [trade(2000, 100, 1)]);
    });

    test('deve executar uma compra no mesmo preço do offer', () => {
      const engine = new MatchingEngine();
      engine.addLimitOrder('sell', 2000, 100);

      const result = engine.addLimitOrder('buy', 2000, 100);

      assert.deepEqual(result.trades, [trade(2000, 100, 1)]);
    });

    test('não deve executar uma compra abaixo do offer', () => {
      const engine = new MatchingEngine();
      engine.addLimitOrder('sell', 2000, 100);

      engine.addLimitOrder('buy', 1999, 100);

      assert.deepEqual(engine.getBook(), {
        bids: [bid(2, 1999, 100)],
        offers: [offer(1, 2000, 100)],
      });
    });

    test('deve deixar o restante no livro ao preço-limite após execução parcial', () => {
      const engine = new MatchingEngine();
      engine.addLimitOrder('sell', 2000, 100);

      engine.addLimitOrder('buy', 2200, 250);

      assert.deepEqual(engine.getBook(), { bids: [bid(2, 2200, 150)], offers: [] });
    });

    test('deve atravessar vários preços até o preço-limite', () => {
      const engine = new MatchingEngine();
      engine.addLimitOrder('sell', 2000, 100);
      engine.addLimitOrder('sell', 2100, 100);
      engine.addLimitOrder('sell', 2200, 100);

      const result = engine.addLimitOrder('buy', 2100, 300);

      assert.deepEqual(result.trades, [trade(2000, 100, 1), trade(2100, 100, 2)]);
    });

    test('não deve tocar em ordens além do preço-limite', () => {
      const engine = new MatchingEngine();
      engine.addLimitOrder('sell', 2000, 100);
      engine.addLimitOrder('sell', 2100, 100);
      engine.addLimitOrder('sell', 2200, 100);

      engine.addLimitOrder('buy', 2100, 300);

      assert.deepEqual(engine.getBook(), {
        bids: [bid(4, 2100, 100)],
        offers: [offer(3, 2200, 100)],
      });
    });

    test('deve receber id mesmo quando executada por completo', () => {
      const engine = new MatchingEngine();
      engine.addLimitOrder('sell', 2000, 300);

      const result = engine.addLimitOrder('buy', 2000, 100);

      assert.equal(result.id, 2);
    });

    test('não deve entrar no livro quando executada por completo', () => {
      const engine = new MatchingEngine();
      engine.addLimitOrder('sell', 2000, 300);

      engine.addLimitOrder('buy', 2000, 100);

      assert.deepEqual(engine.getBook(), { bids: [], offers: [offer(1, 2000, 200)] });
    });

    test('deve executar uma venda abaixo do melhor bid ao preço do bid', () => {
      const engine = new MatchingEngine();
      engine.addLimitOrder('buy', 1000, 100);

      const result = engine.addLimitOrder('sell', 900, 100);

      assert.deepEqual(result.trades, [trade(1000, 100, 1)]);
    });

    test('não deve executar uma venda acima do bid', () => {
      const engine = new MatchingEngine();
      engine.addLimitOrder('buy', 1000, 100);

      engine.addLimitOrder('sell', 1001, 100);

      assert.deepEqual(engine.getBook(), {
        bids: [bid(1, 1000, 100)],
        offers: [offer(2, 1001, 100)],
      });
    });

    test('deve atravessar vários bids até o preço-limite de uma venda', () => {
      const engine = new MatchingEngine();
      engine.addLimitOrder('buy', 1000, 100);
      engine.addLimitOrder('buy', 990, 100);
      engine.addLimitOrder('buy', 980, 100);

      engine.addLimitOrder('sell', 990, 250);

      assert.deepEqual(engine.getBook(), {
        bids: [bid(3, 980, 100)],
        offers: [offer(4, 990, 50)],
      });
    });
  });

  describe('validação', () => {
    [0, -10, 1.5, NaN, '100'].forEach((qty) => {
      test(`deve rejeitar a quantidade inválida ${String(qty)}`, () => {
        const engine = new MatchingEngine();

        assert.throws(() => engine.addLimitOrder('buy', 1000, qty), /quantidade/i);
      });
    });

    [0, -100, 10.5, NaN, '1000'].forEach((price) => {
      test(`deve rejeitar o preço inválido ${String(price)}`, () => {
        const engine = new MatchingEngine();

        assert.throws(() => engine.addLimitOrder('buy', price, 100), /preço/i);
      });
    });

    test('deve rejeitar side inválido', () => {
      const engine = new MatchingEngine();

      assert.throws(() => engine.addLimitOrder('hold', 1000, 100), /side/i);
    });

    test('não deve consumir id quando a ordem é rejeitada', () => {
      const engine = new MatchingEngine();
      ignoreError(() => engine.addLimitOrder('buy', 1000, 0));

      const result = engine.addLimitOrder('buy', 1000, 100);

      assert.equal(result.id, 1);
    });

    test('não deve alterar o livro quando a ordem é rejeitada', () => {
      const engine = new MatchingEngine();

      ignoreError(() => engine.addLimitOrder('buy', 1000, 0));

      assert.deepEqual(engine.getBook(), { bids: [], offers: [] });
    });
  });
});
