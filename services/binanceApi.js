// Binance API proxy service
// Performs HTTP requests to Binance, handles JSON parsing and timeouts
// Returns {status, headers, body} for router response forwarding

const https = require('https');
const http = require('http');
const { URL } = require('url');

const BINANCE_BASE = 'https://api.binance.com';

async function proxyBinance(pathWithQuery, opts = {}) {
	if (!pathWithQuery) pathWithQuery = '/';
	if (!pathWithQuery.startsWith('/')) pathWithQuery = '/' + pathWithQuery;

	const url = new URL(BINANCE_BASE + pathWithQuery);
	const lib = url.protocol === 'https:' ? https : http;

	const headers = Object.assign({
		'User-Agent': 'BBServer-Binance-Proxy/1.0',
		'Accept': 'application/json'
	}, opts.headers || {});

	const requestOptions = {
		method: opts.method || 'GET',
		headers,
		timeout: opts.timeout || 10000
	};

	return new Promise((resolve, reject) => {
		const req = lib.request(url, requestOptions, (res) => {
			const chunks = [];
			res.on('data', (c) => chunks.push(c));
			res.on('end', () => {
				const bodyStr = Buffer.concat(chunks).toString();
				let body = bodyStr;
				const contentType = res.headers['content-type'] || '';
				if (contentType.includes('application/json')) {
					try {
						body = JSON.parse(bodyStr);
					} catch (e) {
						// leave as string if parse fails
					}
				}

				resolve({ status: res.statusCode, headers: res.headers, body });
			});
		});

		req.on('timeout', () => {
			req.destroy(new Error('Request timed out'));
		});
		req.on('error', (err) => reject(err));
		req.end();
	});
}

module.exports = { proxyBinance };
