import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { parseCommand } from '../src/parser.js';

describe('parseCommand', () => {
  describe('comandos', () => {
    test('deve interpretar uma limit order', () => {
      const command = parseCommand('limit buy 10.5 100');

      assert.deepEqual(command, { type: 'limit', side: 'buy', price: 1050, qty: 100 });
    });

    test('deve interpretar uma market order', () => {
      const command = parseCommand('market sell 200');

      assert.deepEqual(command, { type: 'market', side: 'sell', qty: 200 });
    });

    test('deve interpretar uma peg order', () => {
      const command = parseCommand('peg bid buy 150');

      assert.deepEqual(command, { type: 'peg', reference: 'bid', side: 'buy', qty: 150 });
    });

    test('deve interpretar um cancelamento', () => {
      const command = parseCommand('cancel order 1');

      assert.deepEqual(command, { type: 'cancel', id: 1 });
    });

    test('deve interpretar uma alteração', () => {
      const command = parseCommand('update order 1 9.98 200');

      assert.deepEqual(command, { type: 'update', id: 1, price: 998, qty: 200 });
    });

    test('deve interpretar a visualização do livro', () => {
      const command = parseCommand('print book');

      assert.deepEqual(command, { type: 'print' });
    });

    test('deve interpretar a saída do programa', () => {
      const command = parseCommand('exit');

      assert.deepEqual(command, { type: 'exit' });
    });

    test('deve devolver um comando vazio para uma linha em branco', () => {
      const command = parseCommand('   ');

      assert.deepEqual(command, { type: 'empty' });
    });
  });

  describe('formato do preço', () => {
    [
      ['10', 1000],
      ['10.5', 1050],
      ['10.50', 1050],
      ['9.99', 999],
      ['0.01', 1],
    ].forEach(([priceText, expectedCents]) => {
      test(`deve converter ${priceText} para ${expectedCents} centavos`, () => {
        const command = parseCommand(`limit buy ${priceText} 100`);

        assert.equal(command.price, expectedCents);
      });
    });
  });

  describe('tolerância na digitação', () => {
    test('deve aceitar espaços extras', () => {
      const command = parseCommand('  limit   buy  10   100  ');

      assert.deepEqual(command, { type: 'limit', side: 'buy', price: 1000, qty: 100 });
    });

    test('deve aceitar letras maiúsculas', () => {
      const command = parseCommand('LIMIT Buy 10 100');

      assert.deepEqual(command, { type: 'limit', side: 'buy', price: 1000, qty: 100 });
    });
  });

  describe('validação', () => {
    test('deve rejeitar comando desconhecido', () => {
      assert.throws(() => parseCommand('buy 10 100'), /comando desconhecido/i);
    });

    [
      'limit buy 10',
      'limit buy 10 100 5',
      'market buy',
      'peg bid 150',
      'cancel 1',
      'cancel order',
      'update order 1 10',
      'print',
      'print orders',
      'exit now',
    ].forEach((line) => {
      test(`deve rejeitar "${line}" mostrando o uso correto`, () => {
        assert.throws(() => parseCommand(line), /uso:/i);
      });
    });

    ['10.555', 'abc', '-5', '10.', '.5', '1e3'].forEach((priceText) => {
      test(`deve rejeitar o preço ${priceText}`, () => {
        assert.throws(() => parseCommand(`limit buy ${priceText} 100`), /preço inválido/i);
      });
    });

    ['1.5', 'abc', '-10'].forEach((qtyText) => {
      test(`deve rejeitar a quantidade ${qtyText}`, () => {
        assert.throws(() => parseCommand(`market buy ${qtyText}`), /quantidade inválida/i);
      });
    });

    ['abc', '1.5', '-1'].forEach((idText) => {
      test(`deve rejeitar o id ${idText}`, () => {
        assert.throws(() => parseCommand(`cancel order ${idText}`), /id inválido/i);
      });
    });
  });
});
