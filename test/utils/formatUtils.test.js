import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  formatPrice,
  formatBook,
  formatTrades,
  formatOrderSummary,
} from '../../src/utils/formatUtils.js';
import { bid, offer, trade } from '../helpers.js';

const HEADER = 'Ordens de Compra    | Ordens de Venda';
const SEPARATOR = '--------------------|-----------------';

describe('formatPrice', () => {
  [
    [1000, '10'],
    [1050, '10.5'],
    [1010, '10.1'],
    [999, '9.99'],
    [50, '0.5'],
    [1, '0.01'],
  ].forEach(([priceInCents, expected]) => {
    test(`deve formatar ${priceInCents} centavos como ${expected}`, () => {
      assert.equal(formatPrice(priceInCents), expected);
    });
  });
});

describe('formatTrades', () => {
  test('não deve gerar linhas quando não há trades', () => {
    const lines = formatTrades([]);

    assert.deepEqual(lines, []);
  });

  test('deve gerar uma linha no formato do enunciado', () => {
    const lines = formatTrades([trade(2000, 100, 1)]);

    assert.deepEqual(lines, ['Trade, price: 20, qty: 100']);
  });

  test('deve somar execuções consecutivas no mesmo preço numa linha só', () => {
    const lines = formatTrades([trade(2000, 100, 1), trade(2000, 50, 2)]);

    assert.deepEqual(lines, ['Trade, price: 20, qty: 150']);
  });

  test('deve gerar uma linha por preço quando os preços são diferentes', () => {
    const lines = formatTrades([trade(2000, 100, 1), trade(2000, 200, 2), trade(2100, 20, 3)]);

    assert.deepEqual(lines, ['Trade, price: 20, qty: 300', 'Trade, price: 21, qty: 20']);
  });
});

describe('formatOrderSummary', () => {
  test('deve mostrar side, quantidade, preço e id', () => {
    const text = formatOrderSummary(bid(1, 1050, 100));

    assert.equal(text, 'buy 100 @ 10.5 1');
  });
});

describe('formatBook', () => {
  test('deve mostrar só o cabeçalho quando o livro está vazio', () => {
    const book = { bids: [], offers: [] };

    const text = formatBook(book);

    assert.equal(text, [HEADER, SEPARATOR].join('\n'));
  });

  test('deve reproduzir o livro do exemplo do enunciado', () => {
    const book = {
      bids: [bid(1, 1000, 200), bid(2, 999, 100)],
      offers: [offer(3, 1050, 100)],
    };

    const text = formatBook(book);

    assert.equal(text, [
      HEADER,
      SEPARATOR,
      '200 @ 10            | 100 @ 10.5',
      '100 @ 9.99          |',
    ].join('\n'));
  });

  test('deve deixar a coluna de venda vazia quando só há bids', () => {
    const book = { bids: [bid(1, 1000, 100)], offers: [] };

    const text = formatBook(book);

    assert.equal(text, [HEADER, SEPARATOR, '100 @ 10            |'].join('\n'));
  });

  test('deve deixar a coluna de compra em branco quando só há offers', () => {
    const book = { bids: [], offers: [offer(1, 1050, 100), offer(2, 1100, 300)] };

    const text = formatBook(book);

    assert.equal(text, [
      HEADER,
      SEPARATOR,
      '                    | 100 @ 10.5',
      '                    | 300 @ 11',
    ].join('\n'));
  });

  test('deve manter a ordem do livro em cada coluna', () => {
    const book = {
      bids: [bid(1, 1010, 300), bid(2, 1010, 150), bid(3, 1000, 200)],
      offers: [offer(4, 1050, 100)],
    };

    const text = formatBook(book);

    assert.equal(text, [
      HEADER,
      SEPARATOR,
      '300 @ 10.1          | 100 @ 10.5',
      '150 @ 10.1          |',
      '200 @ 10            |',
    ].join('\n'));
  });
});
