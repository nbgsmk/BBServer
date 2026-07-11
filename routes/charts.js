var express = require('express');
var router = express.Router();

const TOP = '/charts';

/* GET home page. */
router.get('/', function(req, res, next) {
  res.render('charts', {
	  title: 'kartografija'
  });
});

router.get('/1', function(req, res, next) {
	res.send('jedan');
});


router.get('/2', function(req, res, next) {
	res.send('dva');
});


module.exports = {
	router: router,
	TOP: TOP
};


