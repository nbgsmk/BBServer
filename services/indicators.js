// Technical indicators service for klines data
// Extensible structure for adding SMA, EMA, RSI, MACD, etc.
// Expects klines format: [[timestamp, open, high, low, close, volume, ...], ...]

function calculateSMA(closes, period) {
	if (!closes || closes.length < period) return [];
	
	const sma = [];
	for (let i = period - 1; i < closes.length; i++) {
		let sum = 0;
		for (let j = 0; j < period; j++) {
			sum += closes[i - j];
		}
		sma.push(sum / period);
	}
	return sma;
}

function calculateIndicators(klines, options = {}) {
	if (!Array.isArray(klines) || klines.length === 0) {
		return {};
	}

	// Extract close prices (index 4 in Binance kline format)
	const closes = klines.map(kline => parseFloat(kline[4]));

	const result = {};

	// Calculate SMA for requested periods (default: [20, 50])
	if (options.sma && Array.isArray(options.sma)) {
		result.SMA = {};
		options.sma.forEach(period => {
			result.SMA[period] = calculateSMA(closes, period);
		});
	}

	// TODO: Add EMA, RSI, MACD, Bollinger Bands, etc. here
	// result.EMA = { 12: [...], 26: [...] }
	// result.RSI = { 14: [...] }
	// result.MACD = { 12_26: [...] }
	
	return result;
}

module.exports = {
	calculateIndicators,
	calculateSMA
};
