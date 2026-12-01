import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { MatchingEngine } from '../src/engine.js';
import { handleCommand } from '../src/commandHandler.js';

describe('handleCommand', () => {
  describe('limit', () => {
    test('deve informar a ordem criada com o id', () => {
      const engine = new MatchingEngine();

      const lines = handleCommand(engine, { type: 'limit', side: 'buy', price: 1000, qty: 100 });

      assert.deepEqual(lines, ['Order created: buy 100 @ 10 1']);
    });

    test('deve informar a ordem criada e os trades quando cruza o livro', () => {
      const engine = new MatchingEngine();
      engine.addLimitOrder('sell', 2000, 100);
      engine.addLimitOrder('sell', 2000, 100);

      const lines = handleCommand(engine, { type: 'limit', side: 'buy', price: 2000, qty: 150 });

      assert.deepEqual(lines, ['Order created: buy 150 @ 20 3', 'Trade, price: 20, qty: 150']);
    });
  });

  describe('market', () => {
    test('deve mostrar só os trades, somados por preço', () => {
      const engine = new MatchingEngine();
      engine.addLimitOrder('sell', 2000, 100);
      engine.addLimitOrder('sell', 2000, 200);

      const lines = handleCommand(engine, { type: 'market', side: 'buy', qty: 150 });

      assert.deepEqual(lines, ['Trade, price: 20, qty: 150']);
    });

    test('não deve mostrar nada quando não há execução', () => {
      const engine = new MatchingEngine();

      const lines = handleCommand(engine, { type: 'market', side: 'buy', qty: 150 });

      assert.deepEqual(lines, []);
    });
  });

  describe('peg', () => {
    test('deve informar a ordem criada com o preço atual da referência', () => {
      const engine = new MatchingEngine();
      engine.addLimitOrder('buy', 1000, 200);

      const lines = handleCommand(engine, { type: 'peg', reference: 'bid', side: 'buy', qty: 150 });

      assert.deepEqual(lines, ['Order created: buy 150 @ 10 2']);
    });
  });

  describe('cancel', () => {
    test('deve informar o cancelamento', () => {
      const engine = new MatchingEngine();
      engine.addLimitOrder('buy', 1000, 100);

      const lines = handleCommand(engine, { type: 'cancel', id: 1 });

      assert.deepEqual(lines, ['Order cancelled']);
    });
  });

  describe('update', () => {
    test('deve informar a ordem alterada', () => {
      const engine = new MatchingEngine();
      engine.addLimitOrder('buy', 1000, 200);

      const lines = handleCommand(engine, { type: 'update', id: 1, price: 998, qty: 200 });

      assert.deepEqual(lines, ['Order updated: buy 200 @ 9.98 1']);
    });

    test('deve informar a ordem alterada e os trades quando cruza o livro', () => {
      const engine = new MatchingEngine();
      engine.addLimitOrder('buy', 1000, 200);
      engine.addLimitOrder('sell', 1050, 100);

      const lines = handleCommand(engine, { type: 'update', id: 1, price: 1050, qty: 200 });

      assert.deepEqual(lines, ['Order updated: buy 200 @ 10.5 1', 'Trade, price: 10.5, qty: 100']);
    });
  });

  describe('print', () => {
    test('deve mostrar o livro formatado', () => {
      const engine = new MatchingEngine();
      engine.addLimitOrder('buy', 1000, 200);

      const lines = handleCommand(engine, { type: 'print' });

      assert.deepEqual(lines, [
        'Ordens de Compra    | Ordens de Venda\n'
        + '--------------------|-----------------\n'
        + '200 @ 10            |',
      ]);
    });
  });

  describe('empty', () => {
    test('não deve mostrar nada para uma linha em branco', () => {
      const engine = new MatchingEngine();

      const lines = handleCommand(engine, { type: 'empty' });

      assert.deepEqual(lines, []);
    });
  });

  describe('validação', () => {
    test('deve propagar o erro da engine', () => {
      const engine = new MatchingEngine();

      assert.throws(() => handleCommand(engine, { type: 'cancel', id: 99 }), /não encontrada/i);
    });
  });
});
