var express = require('express');
var router = express.Router();

var tickerFetchService = require('../services/tickerFetch');
const { fetchData, history } = tickerFetchService;

const TOP = '/fetcherServiceTest';


/* GET home page. */
router.get('/', function(req, res, next) {
  res.render('fetcherServiceTest', {
	  title: 'test the fetcherService'

  });
});

router.get('/api-fetch', async function (req, res, next) {
	try {
		// 1. Execute your function
		let history = await tickerFetchService.fetchData();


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
