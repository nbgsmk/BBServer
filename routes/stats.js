var express = require('express');
var router = express.Router();

const TOP = '/stats';


/* GET home page. */
router.get('/', function(req, res, next) {
  res.render('stats', {
	  title: 'statistika',

  });
});


module.exports = {
	router: router,
	TOP: TOP
};
