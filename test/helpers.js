const bid = (id, price, qty) => ({ id, side: 'buy', price, qty });

const offer = (id, price, qty) => ({ id, side: 'sell', price, qty });

const pegBid = (id, price, qty) => ({ id, side: 'buy', price, qty, peg: 'bid' });

const pegOffer = (id, price, qty) => ({ id, side: 'sell', price, qty, peg: 'offer' });

const trade = (price, qty, orderId) => ({ price, qty, orderId });

const ignoreError = (action) => {
  try {
    action();
  } catch {
    return;
  }
};

export { bid, offer, pegBid, pegOffer, trade, ignoreError };
