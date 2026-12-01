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

module.exports = { validateSide, validatePrice, validateQty };
