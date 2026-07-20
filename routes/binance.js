var express = require('express');
var router = express.Router();
const binanceApi = require('../services/binanceApi');
const indicators = require('../services/indicators');
const { normalizeKlines } = require('../services/exchangeNormalizer');

const TOP = '/binance';

/* Proxy Binance-style requests. Accepts paths like /binance/api/v3/klines?symbol=BTCUSDT */
// Use router.use to avoid path pattern parsing issues and handle all subpaths
router.use(async function(req, res, next) {
	try {
		// Compute path+query to forward to Binance by stripping the mount prefix (req.baseUrl)
		const pathWithQuery = (req.originalUrl || req.url).substring(req.baseUrl ? req.baseUrl.length : 0) || '/';

		// Only proxy GET requests; forward others to next middleware
		if (req.method !== 'GET') return next();

		// Call service to proxy the request
		const result = await binanceApi.proxyBinance(pathWithQuery, {
			headers: {
				'accept': req.get('accept') || 'application/json'
			}
		});

		// Check if this is a klines request; if so, normalize and calculate indicators
		let responseBody = result.body;
		if (pathWithQuery.includes('/api/v3/klines') && Array.isArray(result.body)) {
			const normalizedKlines = normalizeKlines(result.body, 'binance');
			const indicatorData = indicators.calculateIndicators(normalizedKlines, { sma: [2, 5] });
			responseBody = {
				klines: normalizedKlines,
				indicators: indicatorData
			};
		}

		// Forward relevant headers and status
		if (result && result.headers && result.headers['content-type']) {
			res.type(result.headers['content-type']);
		}

		res.status(result.status || 200).json(responseBody);
	} catch (error) {
		console.error('Binance proxy error:', error);
		res.status(500).json({success: false, error: error.message});
	}
});

module.exports = {
	router: router,
	TOP: TOP
};
