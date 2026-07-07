var express = require('express');
var router = express.Router();

/* GET home page. */
router.get('/', function(req, res, next) {
  res.render('index', {
	  title: 'BBServer',
	  r1: 'charts',
	  r2: 'fetcherServiceTest',
	  r3: 'stats',
  });
});

module.exports = router;
