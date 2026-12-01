import { formatBook, formatTrades, formatOrderSummary } from './utils/formatUtils.js';

const handleLimit = (engine, { side, price, qty }) => {
  const { id, trades } = engine.addLimitOrder(side, price, qty);
  const createdOrder = { id, side, price, qty };

  return [`Order created: ${formatOrderSummary(createdOrder)}`, ...formatTrades(trades)];
};

const handleMarket = (engine, { side, qty }) => {
  const { trades } = engine.addMarketOrder(side, qty);

  return formatTrades(trades);
};

const handlePeg = (engine, { reference, side, qty }) => {
  const { id } = engine.addPegOrder(reference, side, qty);
  const pegOrder = engine.findOrderById(id);

  return [`Order created: ${formatOrderSummary(pegOrder)}`];
};

const handleCancel = (engine, { id }) => {
  engine.cancelOrder(id);

  return ['Order cancelled'];
};

const handleUpdate = (engine, { id, price, qty }) => {
  const existingOrder = engine.findOrderById(id);
  const { trades } = engine.updateOrder(id, price, qty);
  const updatedOrder = { id, side: existingOrder.side, price, qty };

  return [`Order updated: ${formatOrderSummary(updatedOrder)}`, ...formatTrades(trades)];
};

const handlePrint = (engine) => {
  return [formatBook(engine.getBook())];
};

const handleCommand = (engine, command) => {
  switch (command.type) {
    case 'limit':
      return handleLimit(engine, command);
    case 'market':
      return handleMarket(engine, command);
    case 'peg':
      return handlePeg(engine, command);
    case 'cancel':
      return handleCancel(engine, command);
    case 'update':
      return handleUpdate(engine, command);
    case 'print':
      return handlePrint(engine);
    default:
      return [];
  }
};

export { handleCommand };
