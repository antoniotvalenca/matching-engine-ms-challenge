import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { MatchingEngine } from '../../src/engine.js';
import { bid, offer, trade, ignoreError } from '../helpers.js';

describe('updateOrder', () => {
  describe('comportamento', () => {
    test('deve recolocar a ordem na faixa de preço certa (exemplo do enunciado)', () => {
      const engine = new MatchingEngine();
      engine.addLimitOrder('buy', 1000, 200);
      engine.addLimitOrder('buy', 999, 100);
      engine.addLimitOrder('sell', 1050, 100);

      engine.updateOrder(1, 998, 200);

      assert.deepEqual(engine.getBook(), {
        bids: [bid(2, 999, 100), bid(1, 998, 200)],
        offers: [offer(3, 1050, 100)],
      });
    });

    test('deve manter o mesmo id', () => {
      const engine = new MatchingEngine();
      engine.addLimitOrder('buy', 1000, 100);

      const result = engine.updateOrder(1, 990, 100);

      assert.deepEqual(result, { id: 1, trades: [] });
    });

    test('deve mudar preço e quantidade ao mesmo tempo', () => {
      const engine = new MatchingEngine();
      engine.addLimitOrder('buy', 1000, 100);
      engine.addLimitOrder('buy', 990, 100);

      engine.updateOrder(2, 1010, 50);

      assert.deepEqual(engine.getBook().bids, [bid(2, 1010, 50), bid(1, 1000, 100)]);
    });

    test('deve continuar podendo ser cancelada pelo mesmo id', () => {
      const engine = new MatchingEngine();
      engine.addLimitOrder('buy', 1000, 100);
      engine.updateOrder(1, 990, 50);

      engine.cancelOrder(1);

      assert.deepEqual(engine.getBook(), { bids: [], offers: [] });
    });
  });

  describe('prioridade', () => {
    test('deve perder a prioridade ao mudar para uma faixa de preço ocupada', () => {
      const engine = new MatchingEngine();
      engine.addLimitOrder('sell', 2100, 100);
      engine.addLimitOrder('sell', 2000, 100);
      engine.addLimitOrder('sell', 2000, 100);

      engine.updateOrder(1, 2000, 100);

      assert.deepEqual(engine.getBook().offers, [
        offer(2, 2000, 100),
        offer(3, 2000, 100),
        offer(1, 2000, 100),
      ]);
    });

    test('deve perder a prioridade ao diminuir a quantidade', () => {
      const engine = new MatchingEngine();
      engine.addLimitOrder('buy', 1000, 100);
      engine.addLimitOrder('buy', 1000, 200);

      engine.updateOrder(1, 1000, 80);

      assert.deepEqual(engine.getBook().bids, [bid(2, 1000, 200), bid(1, 1000, 80)]);
    });

    test('deve perder a prioridade ao aumentar a quantidade', () => {
      const engine = new MatchingEngine();
      engine.addLimitOrder('buy', 1000, 100);
      engine.addLimitOrder('buy', 1000, 200);

      engine.updateOrder(1, 1000, 300);

      assert.deepEqual(engine.getBook().bids, [bid(2, 1000, 200), bid(1, 1000, 300)]);
    });

    test('deve perder a prioridade mesmo sem mudar os valores', () => {
      const engine = new MatchingEngine();
      engine.addLimitOrder('buy', 1000, 100);
      engine.addLimitOrder('buy', 1000, 200);

      engine.updateOrder(1, 1000, 100);

      assert.deepEqual(engine.getBook().bids, [bid(2, 1000, 200), bid(1, 1000, 100)]);
    });
  });

  describe('cruzamento', () => {
    test('deve executar quando o novo preço cruza o livro', () => {
      const engine = new MatchingEngine();
      engine.addLimitOrder('buy', 1000, 200);
      engine.addLimitOrder('sell', 1050, 100);

      const result = engine.updateOrder(1, 1050, 200);

      assert.deepEqual(result, { id: 1, trades: [trade(1050, 100, 2)] });
    });

    test('deve deixar o restante no livro com o mesmo id', () => {
      const engine = new MatchingEngine();
      engine.addLimitOrder('buy', 1000, 200);
      engine.addLimitOrder('sell', 1050, 100);

      engine.updateOrder(1, 1050, 200);

      assert.deepEqual(engine.getBook(), { bids: [bid(1, 1050, 100)], offers: [] });
    });

    test('deve sair do livro quando o novo preço cruza por completo', () => {
      const engine = new MatchingEngine();
      engine.addLimitOrder('sell', 2000, 100);
      engine.addLimitOrder('buy', 1500, 300);

      engine.updateOrder(1, 1500, 100);

      assert.deepEqual(engine.getBook(), { bids: [bid(2, 1500, 200)], offers: [] });
    });
  });

  describe('validação', () => {
    test('deve rejeitar id inexistente', () => {
      const engine = new MatchingEngine();

      assert.throws(() => engine.updateOrder(99, 1000, 100), /não encontrada/i);
    });

    test('deve rejeitar preço inválido', () => {
      const engine = new MatchingEngine();
      engine.addLimitOrder('buy', 1000, 100);

      assert.throws(() => engine.updateOrder(1, 0, 100), /preço/i);
    });

    test('deve rejeitar quantidade inválida', () => {
      const engine = new MatchingEngine();
      engine.addLimitOrder('buy', 1000, 100);

      assert.throws(() => engine.updateOrder(1, 1000, -5), /quantidade/i);
    });

    test('não deve alterar o livro quando a alteração é rejeitada', () => {
      const engine = new MatchingEngine();
      engine.addLimitOrder('buy', 1000, 100);

      ignoreError(() => engine.updateOrder(1, 0, 100));

      assert.deepEqual(engine.getBook(), { bids: [bid(1, 1000, 100)], offers: [] });
    });

    test('deve rejeitar a alteração de uma peg', () => {
      const engine = new MatchingEngine();
      engine.addLimitOrder('buy', 1000, 100);
      engine.addPegOrder('bid', 'buy', 50);

      assert.throws(() => engine.updateOrder(2, 1000, 80), /peg/i);
    });
  });
});
