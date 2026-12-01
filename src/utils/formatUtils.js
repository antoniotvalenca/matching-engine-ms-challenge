const COLUMN_WIDTH = 20;

const formatPrice = (priceInCents) => {
  return String(priceInCents / 100);
};

const formatOrder = (order) => {
  return `${order.qty} @ ${formatPrice(order.price)}`;
};

const formatBook = (book) => {
  const lines = [
    `${'Ordens de Compra'.padEnd(COLUMN_WIDTH)}| Ordens de Venda`,
    `${'-'.repeat(COLUMN_WIDTH)}|-----------------`,
  ];

  const rowCount = Math.max(book.bids.length, book.offers.length);

  for (let i = 0; i < rowCount; i++) {
    const bid = book.bids[i] ? formatOrder(book.bids[i]) : '';
    const offer = book.offers[i] ? ` ${formatOrder(book.offers[i])}` : '';

    lines.push(`${bid.padEnd(COLUMN_WIDTH)}|${offer}`);
  }

  return lines.join('\n');
};

module.exports = { formatPrice, formatBook };
