const { validateSide, validatePrice, validateQty } = require('./utils/validateUtils');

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
    return this.placeLimitOrder(id, side, price, qty);
  }

  modifyOrder(id, price, qty) {
    validatePrice(price);
    validateQty(qty);

    const order = this.findOrderById(id);

    if (!order) {
      throw new Error(`Ordem não encontrada: ${id}`);
    }

    this.removeOrderFromBook(order);
    return this.placeLimitOrder(id, order.side, price, qty);
  }

  placeLimitOrder(id, side, price, qty) {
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

  cancelOrder(id) {
    const order = this.findOrderById(id);

    if (!order) {
      throw new Error(`Ordem não encontrada: ${id}`);
    }

    this.removeOrderFromBook(order);
    return order;
  }

  findOrderById(id) {
    const allOrders = [...this.bids, ...this.offers];
    return allOrders.find((order) => order.id === id);
  }

  removeOrderFromBook(order) {
    if (order.side === 'buy') {
      this.bids = this.bids.filter((bid) => bid.id !== order.id);
    } else {
      this.offers = this.offers.filter((offer) => offer.id !== order.id);
    }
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
