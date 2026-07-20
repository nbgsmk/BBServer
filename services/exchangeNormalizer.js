// Exchange kline data normalizer
// Converts raw kline data from different sources (Binance, Kraken, etc.)
// to a standardized format for client consumption

const normalizers = {
  binance: (kline) => ({
    time: Math.floor(kline[0] / 1000),
    open: parseFloat(kline[1]),
    high: parseFloat(kline[2]),
    low: parseFloat(kline[3]),
    close: parseFloat(kline[4]),
    volume: parseFloat(kline[5])
  }),
  
  kraken: (kline) => ({
    time: kline[0],
    open: parseFloat(kline[1]),
    high: parseFloat(kline[2]),
    low: parseFloat(kline[3]),
    close: parseFloat(kline[4]),
    volume: parseFloat(kline[6])
  })
};

function normalizeKlines(rawKlines, source = 'binance') {
  if (!Array.isArray(rawKlines)) {
    throw new Error('Expected array of klines');
  }
  
  const normalizer = normalizers[source];
  if (!normalizer) {
    throw new Error(`Unknown exchange source: ${source}. Supported: ${Object.keys(normalizers).join(', ')}`);
  }
  
  return rawKlines.map(normalizer);
}

module.exports = { normalizeKlines };
