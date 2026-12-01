import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { isPriceAcceptable } from '../../src/utils/matchUtils.js';

describe('isPriceAcceptable', () => {
  test('deve aceitar, para uma compra, preço do livro menor que o limite', () => {
    assert.equal(isPriceAcceptable('buy', 1000, 990), true);
  });

  test('deve aceitar, para uma compra, preço do livro igual ao limite', () => {
    assert.equal(isPriceAcceptable('buy', 1000, 1000), true);
  });

  test('deve recusar, para uma compra, preço do livro maior que o limite', () => {
    assert.equal(isPriceAcceptable('buy', 1000, 1001), false);
  });

  test('deve aceitar, para uma venda, preço do livro maior que o limite', () => {
    assert.equal(isPriceAcceptable('sell', 1000, 1010), true);
  });

  test('deve aceitar, para uma venda, preço do livro igual ao limite', () => {
    assert.equal(isPriceAcceptable('sell', 1000, 1000), true);
  });

  test('deve recusar, para uma venda, preço do livro menor que o limite', () => {
    assert.equal(isPriceAcceptable('sell', 1000, 999), false);
  });
});
