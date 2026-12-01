import {
  validateSide,
  validatePrice,
  validateQty,
  validatePegReference,
} from './utils/validateUtils.js';
import { isPriceAcceptable } from './utils/matchUtils.js';

class MatchingEngine {
  constructor() {
    this.bids = [];
    this.offers = [];
    this.nextId = 1;
  }

  // ===== Market orders =====

  addMarketOrder(side, qty) {
    validateSide(side);
    validateQty(qty);

    const { trades } = this.matchOrder(side, qty, null);

    this.repricePegOrders();
    return { trades };
  }

  // ===== Limit orders =====

  addLimitOrder(side, price, qty) {
    validateSide(side);
    validatePrice(price);
    validateQty(qty);

    const id = this.nextId++;
    const result = this.placeLimitOrder(id, side, price, qty);

    this.repricePegOrders();
    return result;
  }

  placeLimitOrder(id, side, price, qty) {
    const { trades, remainingQty } = this.matchOrder(side, qty, price);

    if (remainingQty > 0) {
      this.insertIntoBook({ id, side, price, qty: remainingQty });
    }

    return { id, trades };
  }

  // ===== Peg orders =====

  addPegOrder(reference, side, qty) {
    validatePegReference(reference, side);
    validateQty(qty);

    const price = this.findPegReferencePrice(side);

    if (price === null) {
      throw new Error(`Não há referência (${reference}) para a peg seguir`);
    }

    const id = this.nextId++;
    this.insertIntoBook({ id, side, price, qty, peg: reference });

    return { id, trades: [] };
  }

  findPegReferencePrice(side) {
    const book = side === 'buy' ? this.bids : this.offers;
    const bestLimitOrder = book.find((order) => !order.peg);

    if (!bestLimitOrder) {
      return null;
    }

    return bestLimitOrder.price;
  }

  repricePegOrders() {
    const allOrders = [...this.bids, ...this.offers];
    const pegOrders = allOrders.filter((order) => order.peg);

    pegOrders.forEach((pegOrder) => {
      const referencePrice = this.findPegReferencePrice(pegOrder.side);
      const hasReference = referencePrice !== null;
      const priceChanged = referencePrice !== pegOrder.price;

      if (hasReference && priceChanged) {
        this.removeOrderFromBook(pegOrder);
        this.insertIntoBook({ ...pegOrder, price: referencePrice });
      }
    });
  }

  // ===== Alteração e cancelamento =====

  updateOrder(id, price, qty) {
    validatePrice(price);
    validateQty(qty);

    const order = this.findOrderById(id);

    if (!order) {
      throw new Error(`Ordem não encontrada: ${id}`);
    }

    if (order.peg) {
      throw new Error(`Ordens peg não podem ser alteradas: ${id}`);
    }

    this.removeOrderFromBook(order);
    const result = this.placeLimitOrder(id, order.side, price, qty);

    this.repricePegOrders();
    return result;
  }

  cancelOrder(id) {
    const order = this.findOrderById(id);

    if (!order) {
      throw new Error(`Ordem não encontrada: ${id}`);
    }

    this.removeOrderFromBook(order);

    this.repricePegOrders();
    return order;
  }

  // ===== Matching =====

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

  // ===== Livro de ofertas =====

  getBook() {
    return {
      bids: this.bids.map((order) => ({ ...order })),
      offers: this.offers.map((order) => ({ ...order })),
    };
  }

  findOrderById(id) {
    const allOrders = [...this.bids, ...this.offers];
    return allOrders.find((order) => order.id === id);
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

  removeOrderFromBook(order) {
    if (order.side === 'buy') {
      this.bids = this.bids.filter((bid) => bid.id !== order.id);
    } else {
      this.offers = this.offers.filter((offer) => offer.id !== order.id);
    }
  }
}

export { MatchingEngine };
