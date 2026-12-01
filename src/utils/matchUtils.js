const isPriceAcceptable = (side, limitPrice, bookPrice) => {
  return side === 'buy' ? bookPrice <= limitPrice : bookPrice >= limitPrice;
};

export { isPriceAcceptable };
