import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { isPriceAcceptable } from '../../src/utils/matchUtils.js';

describe('isPriceAcceptable', () => {
  test('compra aceita preço do livro menor ou igual ao limite', () => {
    assert.equal(isPriceAcceptable('buy', 1000, 990), true);
    assert.equal(isPriceAcceptable('buy', 1000, 1000), true);
  });

  test('compra recusa preço do livro maior que o limite', () => {
    assert.equal(isPriceAcceptable('buy', 1000, 1001), false);
  });

  test('venda aceita preço do livro maior ou igual ao limite', () => {
    assert.equal(isPriceAcceptable('sell', 1000, 1010), true);
    assert.equal(isPriceAcceptable('sell', 1000, 1000), true);
  });

  test('venda recusa preço do livro menor que o limite', () => {
    assert.equal(isPriceAcceptable('sell', 1000, 999), false);
  });
});
