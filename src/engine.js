const validateSide = (side) => {
  if (side !== 'buy' && side !== 'sell') {
    throw new Error(`Side inválido: ${side}`);
  }
};

const validatePrice = (price) => {
  if (!Number.isInteger(price) || price <= 0) {
    throw new Error(`Preço inválido: ${price}`);
  }
};

const validateQty = (qty) => {
  if (!Number.isInteger(qty) || qty <= 0) {
    throw new Error(`Quantidade inválida: ${qty}`);
  }
};

const isPriceAcceptable = (side, limitPrice, bookPrice) => {
  return side === 'buy' ? bookPrice <= limitPrice : bookPrice >= limitPrice;
};

class MatchingEngine {
  constructor() {
    this.bids = [];
    this.offers = [];
    this.nextId = 1;
  }

  addLimitOrder(side, price, qty) {
    validateSide(side);
    validatePrice(price);
    validateQty(qty);

    const id = this.nextId++;
    const { trades, remainingQty } = this.matchOrder(side, qty, price);

    if (remainingQty > 0) {
      this.insertIntoBook({ id, side, price, qty: remainingQty });
    }

    return { id, trades };
  }

  addMarketOrder(side, qty) {
    validateSide(side);
    validateQty(qty);

    const { trades } = this.matchOrder(side, qty, null);
    return { trades };
  }

  matchOrder(side, qty, limitPrice) {
    const oppositeBook = side === 'buy' ? this.offers : this.bids;
    const isMarketOrder = limitPrice === null;
    const trades = [];
    let remainingQty = qty;

    while (remainingQty > 0 && oppositeBook.length > 0) {
      const bestOrder = oppositeBook[0];

      if (!isMarketOrder && !isPriceAcceptable(side, limitPrice, bestOrder.price)) {
        break;
      }

      const tradeQty = Math.min(remainingQty, bestOrder.qty);

      trades.push({ price: bestOrder.price, qty: tradeQty, orderId: bestOrder.id });
      remainingQty -= tradeQty;
      bestOrder.qty -= tradeQty;

      if (bestOrder.qty === 0) {
        oppositeBook.shift();
      }
    }

    return { trades, remainingQty };
  }

  getBook() {
    return {
      bids: this.bids.map((order) => ({ ...order })),
      offers: this.offers.map((order) => ({ ...order })),
    };
  }

  insertIntoBook(order) {
    const book = order.side === 'buy' ? this.bids : this.offers;
    const isWorse = order.side === 'buy'
      ? (other) => other.price < order.price
      : (other) => other.price > order.price;

    const index = book.findIndex(isWorse);
    if (index === -1) {
      book.push(order);
    } else {
      book.splice(index, 0, order);
    }
  }
}

module.exports = { MatchingEngine };
