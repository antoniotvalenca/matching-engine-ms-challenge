const PRICE_PATTERN = /^\d+(\.\d{1,2})?$/;
const INTEGER_PATTERN = /^\d+$/;

const validateUsage = (isValid, usage) => {
  if (!isValid) {
    throw new Error(`Uso: ${usage}`);
  }
};

const parsePrice = (text) => {
  if (!PRICE_PATTERN.test(text)) {
    throw new Error(`Preço inválido: ${text}`);
  }

  const [reais, centavos = ''] = text.split('.');
  return Number(reais) * 100 + Number(centavos.padEnd(2, '0'));
};

const parseQty = (text) => {
  if (!INTEGER_PATTERN.test(text)) {
    throw new Error(`Quantidade inválida: ${text}`);
  }

  return Number(text);
};

const parseId = (text) => {
  if (!INTEGER_PATTERN.test(text)) {
    throw new Error(`Id inválido: ${text}`);
  }

  return Number(text);
};

const parseLimit = (args) => {
  validateUsage(args.length === 3, 'limit <buy|sell> <preço> <quantidade>');

  const [side, price, qty] = args;
  return { type: 'limit', side, price: parsePrice(price), qty: parseQty(qty) };
};

const parseMarket = (args) => {
  validateUsage(args.length === 2, 'market <buy|sell> <quantidade>');

  const [side, qty] = args;
  return { type: 'market', side, qty: parseQty(qty) };
};

const parsePeg = (args) => {
  validateUsage(args.length === 3, 'peg <bid|offer> <buy|sell> <quantidade>');

  const [reference, side, qty] = args;
  return { type: 'peg', reference, side, qty: parseQty(qty) };
};

const parseCancel = (args) => {
  validateUsage(args.length === 2 && args[0] === 'order', 'cancel order <id>');

  return { type: 'cancel', id: parseId(args[1]) };
};

const parseUpdate = (args) => {
  validateUsage(args.length === 4 && args[0] === 'order', 'update order <id> <preço> <quantidade>');

  const [, id, price, qty] = args;
  return { type: 'update', id: parseId(id), price: parsePrice(price), qty: parseQty(qty) };
};

const parsePrint = (args) => {
  validateUsage(args.length === 1 && args[0] === 'book', 'print book');

  return { type: 'print' };
};

const parseExit = (args) => {
  validateUsage(args.length === 0, 'exit');

  return { type: 'exit' };
};

const parseCommand = (line) => {
  const words = line.trim().toLowerCase().split(/\s+/);
  const [command, ...args] = words;

  switch (command) {
    case '':
      return { type: 'empty' };
    case 'limit':
      return parseLimit(args);
    case 'market':
      return parseMarket(args);
    case 'peg':
      return parsePeg(args);
    case 'cancel':
      return parseCancel(args);
    case 'update':
      return parseUpdate(args);
    case 'print':
      return parsePrint(args);
    case 'exit':
      return parseExit(args);
    default:
      throw new Error(`Comando desconhecido: ${command}`);
  }
};

export { parseCommand };
