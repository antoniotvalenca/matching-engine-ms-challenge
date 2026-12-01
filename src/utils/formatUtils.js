const BID_COLUMN_WIDTH = 20;
const OFFER_COLUMN_WIDTH = 17;

const formatPrice = (priceInCents) => {
  return String(priceInCents / 100);
};

const formatBookEntry = (order) => {
  return `${order.qty} @ ${formatPrice(order.price)}`;
};

const formatBook = (book) => {
  const lines = [
    `${'Ordens de Compra'.padEnd(BID_COLUMN_WIDTH)}| Ordens de Venda`,
    `${'-'.repeat(BID_COLUMN_WIDTH)}|${'-'.repeat(OFFER_COLUMN_WIDTH)}`,
  ];

  const rowCount = Math.max(book.bids.length, book.offers.length);

  for (let i = 0; i < rowCount; i++) {
    const bid = book.bids[i] ? formatBookEntry(book.bids[i]) : '';
    const offer = book.offers[i] ? ` ${formatBookEntry(book.offers[i])}` : '';

    lines.push(`${bid.padEnd(BID_COLUMN_WIDTH)}|${offer}`);
  }

  return lines.join('\n');
};

const formatTrades = (trades) => {
  const tradesByPrice = [];

  trades.forEach((trade) => {
    const lastGroup = tradesByPrice[tradesByPrice.length - 1];
    const isSamePriceAsLastGroup = lastGroup && lastGroup.price === trade.price;

    if (isSamePriceAsLastGroup) {
      lastGroup.qty += trade.qty;
    } else {
      tradesByPrice.push({ price: trade.price, qty: trade.qty });
    }
  });

  return tradesByPrice.map((group) => {
    return `Trade, price: ${formatPrice(group.price)}, qty: ${group.qty}`;
  });
};

const formatOrderSummary = (order) => {
  return `${order.side} ${order.qty} @ ${formatPrice(order.price)} ${order.id}`;
};

export { formatPrice, formatBook, formatTrades, formatOrderSummary };
