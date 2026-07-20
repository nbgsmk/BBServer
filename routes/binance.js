var express = require('express');
const tickerFetchService = require("../services/tickerFetch");
var router = express.Router();

const TOP = '/binance';


/* GET home page. */
router.get('/', async function(req, res, next) {
	try {
		const base = 'https://api.binance.com/api/v3/';
		const endpoint = base + req.url;
		// 1. Execute your function
		let kli = await binanceApi.fetch();


		// 2. Respond to the frontend with the newly updated history
		res.json({
			success: true,
			message: "Data fetched and stored successfully",
			latestData: history
		});
	} catch (error) {
		res.status(500).json({success: false, error: error.message});
	}
});


module.exports = {
	router: router,
	TOP: TOP
};
