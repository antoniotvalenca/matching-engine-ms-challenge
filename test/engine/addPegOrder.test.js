import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { MatchingEngine } from '../../src/engine.js';
import { bid, offer, pegBid, pegOffer, trade, ignoreError } from '../helpers.js';

const createExampleBook = () => {
  const engine = new MatchingEngine();
  engine.addLimitOrder('buy', 1000, 200);
  engine.addLimitOrder('buy', 999, 100);
  engine.addLimitOrder('sell', 1050, 100);
  return engine;
};

describe('addPegOrder', () => {
  describe('comportamento', () => {
    test('deve devolver o id e nenhum trade', () => {
      const engine = createExampleBook();

      const result = engine.addPegOrder('bid', 'buy', 150);

      assert.deepEqual(result, { id: 4, trades: [] });
    });

    test('deve entrar no preço do bid, atrás das ordens que já estavam lá', () => {
      const engine = createExampleBook();

      engine.addPegOrder('bid', 'buy', 150);

      assert.deepEqual(engine.getBook().bids, [
        bid(1, 1000, 200),
        pegBid(4, 1000, 150),
        bid(2, 999, 100),
      ]);
    });

    test('deve subir junto quando surge um bid melhor, ficando atrás dele', () => {
      const engine = createExampleBook();
      engine.addPegOrder('bid', 'buy', 150);

      engine.addLimitOrder('buy', 1010, 300);

      assert.deepEqual(engine.getBook().bids, [
        bid(5, 1010, 300),
        pegBid(4, 1010, 150),
        bid(1, 1000, 200),
        bid(2, 999, 100),
      ]);
    });

    test('deve descer quando o bid de referência é cancelado', () => {
      const engine = createExampleBook();
      engine.addPegOrder('bid', 'buy', 150);
      engine.addLimitOrder('buy', 1010, 300);

      engine.cancelOrder(5);

      assert.deepEqual(engine.getBook().bids, [
        bid(1, 1000, 200),
        pegBid(4, 1000, 150),
        bid(2, 999, 100),
      ]);
    });

    test('deve descer quando o bid de referência é consumido', () => {
      const engine = createExampleBook();
      engine.addPegOrder('bid', 'buy', 150);
      engine.addLimitOrder('buy', 1010, 300);

      engine.addMarketOrder('sell', 300);

      assert.deepEqual(engine.getBook().bids, [
        bid(1, 1000, 200),
        pegBid(4, 1000, 150),
        bid(2, 999, 100),
      ]);
    });

    test('deve acompanhar quando o bid de referência é alterado', () => {
      const engine = createExampleBook();
      engine.addPegOrder('bid', 'buy', 150);

      engine.updateOrder(1, 1020, 200);

      assert.deepEqual(engine.getBook().bids, [
        bid(1, 1020, 200),
        pegBid(4, 1020, 150),
        bid(2, 999, 100),
      ]);
    });

    test('deve entrar uma peg offer no preço do melhor offer', () => {
      const engine = createExampleBook();
      engine.addLimitOrder('sell', 1100, 50);

      engine.addPegOrder('offer', 'sell', 80);

      assert.deepEqual(engine.getBook().offers, [
        offer(3, 1050, 100),
        pegOffer(5, 1050, 80),
        offer(4, 1100, 50),
      ]);
    });

    test('deve mover a peg offer quando surge um offer melhor', () => {
      const engine = createExampleBook();
      engine.addPegOrder('offer', 'sell', 80);

      engine.addLimitOrder('sell', 1040, 100);

      assert.deepEqual(engine.getBook().offers, [
        offer(5, 1040, 100),
        pegOffer(4, 1040, 80),
        offer(3, 1050, 100),
      ]);
    });

    test('deve poder ser executada por uma market, ao preço dela', () => {
      const engine = new MatchingEngine();
      engine.addLimitOrder('buy', 1000, 100);
      engine.addPegOrder('bid', 'buy', 50);

      const result = engine.addMarketOrder('sell', 150);

      assert.deepEqual(result.trades, [trade(1000, 100, 1), trade(1000, 50, 2)]);
    });

    test('deve poder ser cancelada pelo id', () => {
      const engine = new MatchingEngine();
      engine.addLimitOrder('buy', 1000, 100);
      engine.addPegOrder('bid', 'buy', 50);

      engine.cancelOrder(2);

      assert.deepEqual(engine.getBook().bids, [bid(1, 1000, 100)]);
    });
  });

  describe('casos extremos', () => {
    test('deve ignorar outras pegs ao procurar a referência', () => {
      const engine = new MatchingEngine();
      engine.addLimitOrder('buy', 1000, 100);
      engine.addPegOrder('bid', 'buy', 50);
      engine.addPegOrder('bid', 'buy', 60);
      engine.cancelOrder(1);

      engine.addLimitOrder('buy', 900, 100);

      assert.deepEqual(engine.getBook().bids, [
        bid(4, 900, 100),
        pegBid(2, 900, 50),
        pegBid(3, 900, 60),
      ]);
    });

    test('deve manter o último preço quando a referência some', () => {
      const engine = new MatchingEngine();
      engine.addLimitOrder('buy', 1000, 100);
      engine.addPegOrder('bid', 'buy', 50);

      engine.cancelOrder(1);

      assert.deepEqual(engine.getBook().bids, [pegBid(2, 1000, 50)]);
    });
  });

  describe('validação', () => {
    test('deve rejeitar peg bid sem bid no livro', () => {
      const engine = new MatchingEngine();
      engine.addLimitOrder('sell', 1050, 100);

      assert.throws(() => engine.addPegOrder('bid', 'buy', 150), /referência/i);
    });

    test('deve rejeitar peg offer sem offer no livro', () => {
      const engine = new MatchingEngine();

      assert.throws(() => engine.addPegOrder('offer', 'sell', 150), /referência/i);
    });

    test('não deve consumir id quando a peg é rejeitada', () => {
      const engine = new MatchingEngine();
      engine.addLimitOrder('sell', 1050, 100);
      ignoreError(() => engine.addPegOrder('bid', 'buy', 150));

      const result = engine.addLimitOrder('buy', 1000, 100);

      assert.equal(result.id, 2);
    });

    test('deve rejeitar a combinação peg bid sell', () => {
      const engine = createExampleBook();

      assert.throws(() => engine.addPegOrder('bid', 'sell', 100), /peg inválida/i);
    });

    test('deve rejeitar a combinação peg offer buy', () => {
      const engine = createExampleBook();

      assert.throws(() => engine.addPegOrder('offer', 'buy', 100), /peg inválida/i);
    });

    test('deve rejeitar referência inválida', () => {
      const engine = createExampleBook();

      assert.throws(() => engine.addPegOrder('mid', 'buy', 100), /peg inválida/i);
    });

    test('deve rejeitar quantidade inválida', () => {
      const engine = createExampleBook();

      assert.throws(() => engine.addPegOrder('bid', 'buy', 0), /quantidade/i);
    });
  });
});
