const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const { formatPrice, formatBook } = require('../../src/utils/formatUtils');

const HEADER = 'Ordens de Compra    | Ordens de Venda';
const SEPARATOR = '--------------------|-----------------';

const order = (side, price, qty) => ({ id: 1, side, price, qty });

describe('formatPrice', () => {
  test('preço inteiro não mostra casas decimais', () => {
    assert.equal(formatPrice(1000), '10');
  });

  test('preço com uma casa decimal não mostra zero à direita', () => {
    assert.equal(formatPrice(1050), '10.5');
    assert.equal(formatPrice(1010), '10.1');
  });

  test('preço com duas casas decimais', () => {
    assert.equal(formatPrice(999), '9.99');
  });

  test('preço menor que um real', () => {
    assert.equal(formatPrice(1), '0.01');
    assert.equal(formatPrice(50), '0.5');
  });
});

describe('formatBook', () => {
  test('livro vazio mostra só o cabeçalho', () => {
    const text = formatBook({ bids: [], offers: [] });

    assert.equal(text, [HEADER, SEPARATOR].join('\n'));
  });

  test('reproduz o livro do exemplo do enunciado', () => {
    const book = {
      bids: [order('buy', 1000, 200), order('buy', 999, 100)],
      offers: [order('sell', 1050, 100)],
    };

    assert.equal(formatBook(book), [
      HEADER,
      SEPARATOR,
      '200 @ 10            | 100 @ 10.5',
      '100 @ 9.99          |',
    ].join('\n'));
  });

  test('só bids: a coluna de venda fica vazia', () => {
    const book = { bids: [order('buy', 1000, 100)], offers: [] };

    assert.equal(formatBook(book), [
      HEADER,
      SEPARATOR,
      '100 @ 10            |',
    ].join('\n'));
  });

  test('só offers: a coluna de compra fica em branco', () => {
    const book = {
      bids: [],
      offers: [order('sell', 1050, 100), order('sell', 1100, 300)],
    };

    assert.equal(formatBook(book), [
      HEADER,
      SEPARATOR,
      '                    | 100 @ 10.5',
      '                    | 300 @ 11',
    ].join('\n'));
  });

  test('mantém a ordem do livro em cada coluna', () => {
    const book = {
      bids: [order('buy', 1010, 300), order('buy', 1010, 150), order('buy', 1000, 200)],
      offers: [order('sell', 1050, 100)],
    };

    assert.equal(formatBook(book), [
      HEADER,
      SEPARATOR,
      '300 @ 10.1          | 100 @ 10.5',
      '150 @ 10.1          |',
      '200 @ 10            |',
    ].join('\n'));
  });
});
