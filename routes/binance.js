var express = require('express');
var router = express.Router();
const binanceApi = require('../services/binanceApi');
const indicators = require('../services/indicators');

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

		// Check if this is a klines request; if so, calculate and attach indicators
		let responseBody = result.body;
		if (pathWithQuery.includes('/api/v3/klines') && Array.isArray(result.body)) {
			var indikatori = { sma: [2, 5], ema: [3, 7] };
			const indicatorData = indicators.calculateIndicators(result.body, indikatori);

			// map indicator data to each kline by timestamp
			const structuredIndicators = {};
			if (indicatorData && typeof indicatorData === 'object') {
				// Prolazimo kroz glavne tipove: "SMA" i "EMA"
				Object.keys(indicatorData).forEach(type => {
					const periodsObj = indicatorData[type];

					if (periodsObj && typeof periodsObj === 'object') {
						// Prolazimo kroz periode unutar tog tipa (npr. "2", "5" za SMA)
						Object.keys(periodsObj).forEach(period => {
							const rawDataString = periodsObj[period];

							// Proveravamo da li je podatak string, pa ga delimo zarezom u niz
							if (typeof rawDataString === 'string' && rawDataString.length > 0) {
								const valuesArray = rawDataString.split(',');

								// Generišemo jedinstveni ključ za klijenta (npr. sma2, ema3)
								const clientKey = `${type.toLowerCase()}${period}`;

								structuredIndicators[clientKey] = valuesArray.map((value, index) => {
									const kline = result.body[index];

									// kline[0] je Binance Open Time u milisekundama. Pretvaramo u sekunde za grafikon.
									const timestampInSeconds = kline && kline[0] ? Math.floor(kline[0] / 1000) : null;

									// Pretvaramo tekstualni broj u decimalni broj (Float)
									const parsedValue = value ? parseFloat(value) : null;

									return {
										time: timestampInSeconds,
										value: !isNaN(parsedValue) ? parsedValue : null
									};
								}).filter(item => item.time !== null && item.value !== null);
							}
						});
					}
				});
			}

			console.log("Struktura indicatorData:\n\n----------\n\n", JSON.stringify(indicatorData).substring(0, 200),  "\n\n----------\n\n");
			console.log("Struktura structuredIndicators:\n\n----------\n\n", JSON.stringify(structuredIndicators).substring(0, 200),  "\n\n----------\n\n");

			responseBody = {
				klines: result.body,
				indicators: indicatorData,
				structIndicators: structuredIndicators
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
