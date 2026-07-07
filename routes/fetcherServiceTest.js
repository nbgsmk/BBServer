var express = require('express');
var router = express.Router();

/* GET home page. */
router.get('/', function(req, res, next) {
  res.render('fetcherServiceTest', {
	  title: 'test the fetcherService'

  });
});

module.exports = router;
