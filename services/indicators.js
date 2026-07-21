// Technical indicators service for klines data
// Uses trading-signals library for production-ready indicators
// Expects klines format: [[timestamp, open, high, low, close, volume, ...], ...]

const { SMA } = require('trading-signals');
const { EMA } = require('trading-signals');

/**
 *
 * @param closes
 * @param period
 * @returns {*|string|*[]}
 */
function calculateSMA(closes, period) {
	if (!closes || closes.length < period) return [];
	
	const smaIndicator = new SMA(period);
	const results = [];
	
	// Feed prices into the indicator one at a time
	for (const price of closes) {
		smaIndicator.update(price);
		const value = smaIndicator.getResult();
		// Only collect results once we have enough data points (value is not null)
		if (value !== null) {
			results.push(value);
		}
	}
	
	// Return format: single number if 1 result, comma-separated string if multiple
	if (results.length === 0) return [];
	if (results.length === 1) return results[0];
	return results.join(',');
}


/**
 *
 * @param closes
 * @param period
 * @returns {*|string|*[]}
 */
function calculateEMA(closes, period) {
	if (!closes || closes.length < period) return [];

	const emaIndicator = new EMA(period);
	const results = [];

	// Feed prices into the indicator one at a time
	for (const price of closes) {
		emaIndicator.update(price);
		const value = emaIndicator.getResult();
		// Only collect results once we have enough data points (value is not null)
		if (value !== null) {
			results.push(value);
		}
	}

	// Return format: single number if 1 result, comma-separated string if multiple
	if (results.length === 0) return [];
	if (results.length === 1) return results[0];
	return results.join(',');
}



function calculateIndicators(klines, options = {}) {
	if (!Array.isArray(klines) || klines.length === 0) {
		return {};
	}
	// Extract close prices (index 4 in Binance kline format)
	const closes = klines.map(kline => parseFloat(kline[4]));
	const result = {};


	// SMA for each period (default: [20, 50])
	if (options.sma && Array.isArray(options.sma)) {
		result.SMA = {};
		options.sma.forEach(period => {
			result.SMA[period] = calculateSMA(closes, period);
		});
	}

	// EMA for each period (default: [20, 50])
	if (options.ema && Array.isArray(options.ema)) {
		result.EMA = {};
		options.ema.forEach(period => {
			result.EMA[period] = calculateEMA(closes, period);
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
