var createError = require('http-errors');
var express = require('express');
var path = require('path');
var cookieParser = require('cookie-parser');

// ****************** TREBALO PA NIJE TREBALO **************** //
// var fileURLToPath = require('url').fileURLToPath;
// var dirname = require('path').dirname;
// const srcDir = dirname(__dirname);

// console.log(__filename);
// console.log(__dirname);
// ****************** TREBALO PA NIJE TREBALO **************** //

var logger = require('morgan');

var binanceRouter = require('./routes/binance');
var chartsRouter = require('./routes/charts');
var indexRouter = require('./routes/index');
var statsRouter = require('./routes/stats');
var tickerFetchTestRouter = require('./routes/tickerFetchTest');
var usersRouter = require('./routes/users');

var tickerFetchService = require('./services/tickerFetch');


///////
// index.1 enable to fetch folder contents without html
const serveIndex = require('serve-index');
const publicPath = path.join(__dirname, '/public/historical-data');
///////

var app = express();

// ****************** TREBALO PA NIJE TREBALO **************** //
// Set CSP header to allow inline styles (required for lightweight-charts)
// app.use((req, res, next) => {
// 	res.setHeader('Content-Security-Policy', "default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self'");
// 	next();
// });
// ****************** TREBALO PA NIJE TREBALO **************** //


// Start ticker price fetching service
tickerFetchService.start();


// view engine setup
app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'ejs');

app.use(logger('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));

app.use('/', indexRouter);
app.use(binanceRouter.TOP, binanceRouter.router);
app.use(chartsRouter.TOP, chartsRouter.router);
app.use(tickerFetchTestRouter.TOP, tickerFetchTestRouter.router);
app.use(statsRouter.TOP, statsRouter.router);
app.use(usersRouter.TOP, usersRouter.router);


////////////////
// index.2
// serves the actual files
app.use('/public/historical-data', express.static(publicPath));
// displays the clickable directory listing structure
app.use('/public/historical-data', serveIndex(publicPath, { icons: true }));
////////////////



// catch 404 and forward to error handler
app.use(function(req, res, next) {
  next(createError(404));
});

// error handler
app.use(function(err, req, res, next) {
  // set locals, only providing error in development
  res.locals.message = err.message;
  res.locals.error = req.app.get('env') === 'development' ? err : {};

  // render the error page
  res.status(err.status || 500);
  res.render('error');
});

module.exports = app;
