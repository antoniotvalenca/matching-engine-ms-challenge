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

class MatchingEngine {
  constructor() {
    this.bids = [];
    this.asks = [];
    this.nextId = 1;
  }

  addLimitOrder(side, price, qty) {
    validateSide(side);
    validatePrice(price);
    validateQty(qty);

    const order = { id: this.nextId++, side, price, qty };
    this.insertIntoBook(order);

    return { id: order.id, trades: [] };
  }

  getBook() {
    return {
      bids: this.bids.map((order) => ({ ...order })),
      asks: this.asks.map((order) => ({ ...order })),
    };
  }

  insertIntoBook(order) {
    const book = order.side === 'buy' ? this.bids : this.asks;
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
