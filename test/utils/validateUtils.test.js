import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  validateSide,
  validatePrice,
  validateQty,
  validatePegReference,
} from '../../src/utils/validateUtils.js';

describe('validateSide', () => {
  ['buy', 'sell'].forEach((side) => {
    test(`deve aceitar ${side}`, () => {
      assert.doesNotThrow(() => validateSide(side));
    });
  });

  ['hold', 'BUY', '', undefined].forEach((side) => {
    test(`deve rejeitar ${String(side)}`, () => {
      assert.throws(() => validateSide(side), /side inválido/i);
    });
  });
});

describe('validatePrice', () => {
  [1, 1000, 999999].forEach((price) => {
    test(`deve aceitar ${price}`, () => {
      assert.doesNotThrow(() => validatePrice(price));
    });
  });

  [0, -100, 10.5, NaN, '1000'].forEach((price) => {
    test(`deve rejeitar ${String(price)}`, () => {
      assert.throws(() => validatePrice(price), /preço inválido/i);
    });
  });
});

describe('validateQty', () => {
  [1, 100].forEach((qty) => {
    test(`deve aceitar ${qty}`, () => {
      assert.doesNotThrow(() => validateQty(qty));
    });
  });

  [0, -10, 1.5, NaN, '100'].forEach((qty) => {
    test(`deve rejeitar ${String(qty)}`, () => {
      assert.throws(() => validateQty(qty), /quantidade inválida/i);
    });
  });
});

describe('validatePegReference', () => {
  test('deve aceitar peg bid buy', () => {
    assert.doesNotThrow(() => validatePegReference('bid', 'buy'));
  });

  test('deve aceitar peg offer sell', () => {
    assert.doesNotThrow(() => validatePegReference('offer', 'sell'));
  });

  [['bid', 'sell'], ['offer', 'buy'], ['mid', 'buy'], ['bid', 'hold']].forEach(([reference, side]) => {
    test(`deve rejeitar peg ${reference} ${side}`, () => {
      assert.throws(() => validatePegReference(reference, side), /peg inválida/i);
    });
  });
});
