const {equal} = require("node:assert");

const calc = require('../services/indicators');


function testSMA() {
	var data, len, exp;
	data = [2, 4];		len = 2;	exp = 3;
	equal( calc.calculateSMA(data, len), exp, "sma(" + len + ") of [" + data + "] expected " + exp + " got " + calc.calculateSMA(data, len));
	data = [2, 4, 6];	len = 2;	exp = "3,5";
	equal( calc.calculateSMA(data, len), exp, "sma(" + len + ") of [" + data + "] expected " + exp + " got " + calc.calculateSMA(data, len));
	data = [2, 4, 6];	len = 3;	exp = 4;
	equal( calc.calculateSMA(data, len), exp, "sma(" + len + ") of [" + data + "] expected " + exp + " got " + calc.calculateSMA(data, len));

	console.log("all ok");
}


testSMA();
