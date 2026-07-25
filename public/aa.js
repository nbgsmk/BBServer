// Client-only: fetch Binance klines directly and update chart on zoom/pan (no caching)
document.addEventListener('DOMContentLoaded', () => {
  const LW = window.LightweightCharts;
  if (!LW) { console.error('LightweightCharts not loaded'); return; }

  const container = document.getElementById('tv_chart');
  if (!container) { console.error('Chart container not found'); return; }

  const chart = LW.createChart(container, {
    layout: {
		background: { color: '#131722' },
		textColor: '#DDD'
	},
	grid: {
		vertLines: { color: '#1e4331'},
		horzLines: { color: '#1e4331' },
	},
    timeScale: {
		timeVisible: true,
		secondsVisible: false
	}
  });

  const candleSeries = chart.addSeries(LW.CandlestickSeries);
  const emaSeries = chart.addSeries(LW.LineSeries, {color: '#2962FF', // Blue line
    lineWidth: 1,
    priceLineVisible: false,
    lastValueVisible: true,
  });
  const symbolEl = document.getElementById('symbol');
  const intervalEl = document.getElementById('interval');

  const intervalMsMap = {
    '1m': 60_000, '3m': 180_000, '5m': 300_000, '15m': 900_000,
    '30m': 1_800_000, '1h': 3_600_000, '2h': 7_200_000, '4h': 14_400_000,
    '6h': 21_600_000, '8h': 28_800_000, '12h': 43_200_000, '1d': 86_400_000
  };

  function calculateSMA(candles, period = 20) {
    const smaData = [];
    for (let i = 0; i < candles.length; i++) {
      if (i < period - 1) {
        // Not enough historical candles to compute SMA yet
        continue;
      }
      let sum = 0;
      for (let j = 0; j < period; j++) {
        sum += candles[i - j].close;
      }
      smaData.push({
        time: candles[i].time,
        value: sum / period
      });
    }
    return smaData;
  }


  async function fetchKlines(symbol, interval, startMs, endMs) {
    const limit = 1000;
    let allKlines = [];
	let allIndicators = [];
    let fetchStart = startMs;
    while (fetchStart < endMs) {
      const url = new URL('/binance/api/v3/klines', window.location.origin);
      url.searchParams.set('symbol', symbol);
      url.searchParams.set('interval', interval);
      url.searchParams.set('limit', String(limit));
      url.searchParams.set('startTime', String(fetchStart));
      url.searchParams.set('endTime', String(endMs));
      const res = await fetch(url.toString());
      if (!res.ok) throw new Error(`Binance proxy ${res.status}`);
      const response = await res.json();
      
      // Handle wrapped response format: {klines, indicators} from proxy, or raw array from direct Binance
      const data = response.klines || response;
	  const indic = response.indicators || response;
      
      if (!data || data.length === 0) break;
		allKlines = allKlines.concat(data);
		allIndicators = allIndicators.concat(indic);
      if (data.length < limit) break;
      const lastOpen = data[data.length - 1][0];
      const step = intervalMsMap[interval] || (data[data.length - 1][6] - data[0][0]);
      fetchStart = lastOpen + (step || 1);
      if (allKlines.length > 50000) break;
    }
    // return allKlines.map(k => ({
    //   time: Math.floor(k[0] / 1000),
    //   open: parseFloat(k[1]),
    //   high: parseFloat(k[2]),
    //   low: parseFloat(k[3]),
    //   close: parseFloat(k[4]),
    //   volume: parseFloat(k[5])
    // }));

	return {
		klines: allKlines.map(k => ({
		  time: Math.floor(k[0] / 1000),
		  open: parseFloat(k[1]),
		  high: parseFloat(k[2]),
		  low: parseFloat(k[3]),
		  close: parseFloat(k[4]),
		  volume: parseFloat(k[5])
		})),
		indicators: allIndicators

	}
  }

  function debounce(fn, wait=250) {
    let t;
    return (...args) => {
      clearTimeout(t);
      t = setTimeout(() => fn(...args), wait);
    };
  }

  // Prevent stale fetches from overwriting newer data and merge fetched candles into existing series
  let visibleReqId = 0;
  let lastData = [];
  let initialDataLoaded = false; // suppress visible-range fetches until initial load completes

  // Now capture symbol & interval at call time to avoid reading stale DOM values inside async fetch
  const onVisibleChange = debounce(async (range, symbol, interval) => {
    if (!range) return;
    if (!initialDataLoaded) {
      // ignore the initial flurry of visible-range events until loadRecent finishes
      console.log('visible-range event ignored until initial load completes');
      return;
    }

    const fromSec = typeof range.from === 'number' ? range.from : Date.parse(range.from)/1000;
    const toSec = typeof range.to === 'number' ? range.to : Date.parse(range.to)/1000;
    const startMs = Math.floor(fromSec * 1000);
    const endMs = Math.ceil(toSec * 1000);
    symbol = symbol || (symbolEl ? symbolEl.value : 'BTCUSDT');
    interval = interval || (intervalEl ? intervalEl.value : '1m');

    // Pad the requested range so zooming out loads extra candles on both sides
    const intervalMs = intervalMsMap[interval] || 60_000;
    const visibleMs = Math.max(1, endMs - startMs);
    const visibleCandles = Math.ceil(visibleMs / intervalMs);
    const padCandles = Math.min(2000, Math.max(50, Math.ceil(visibleCandles * 0.5))); // pad 50% of visible candles, between 50 and 2000
    const padMs = padCandles * intervalMs;
    const startMsPadded = Math.max(0, startMs - padMs);
    const endMsPadded = endMs + padMs;

    const reqId = ++visibleReqId;
    console.log('fetch klines start', { reqId, symbol, interval, start: new Date(startMsPadded).toISOString(), end: new Date(endMsPadded).toISOString(), padCandles });

    try {
      const fetched = await fetchKlines(symbol, interval, startMsPadded, endMsPadded);

      if (reqId !== visibleReqId) {
        console.log('stale fetch result ignored', reqId);
        return;
      }

      if (fetched && fetched.klines.length) {
        // Merge by time: existing lastData + new candles (new overrides old)
        const map = new Map();
        // for (const d of lastData) map.set(d.time, d);
		  for (let i = 0; i < lastData.length; i++) {
			  const d = lastData[i];
			  map.set(d.time, d);
		  }
        for (const d of fetched.klines) map.set(d.time, d);
        const merged = Array.from(map.values()).sort((a, b) => a.time - b.time);
        lastData = merged;
        candleSeries.setData(merged);
        emaSeries.setData(calculateSMA(merged, 20));
        console.log('fetch klines applied', { reqId, count: fetched.klines.length, total: merged.length });
      } else {
        console.log('No candles for visible range — keeping existing series data', { reqId });
      }
    } catch (err) {
      console.error('Kline fetch error:', err);
    }
  }, 350);

  let lastVisibleKey = null;

  function handleVisibleRange(range) {
    if (!range) return;
    const key = `${String(range.from)}|${String(range.to)}`;
    if (key === lastVisibleKey) return; // avoid duplicate work
    lastVisibleKey = key;
    const symbol = symbolEl ? symbolEl.value : 'BTCUSDT';
    const interval = intervalEl ? intervalEl.value : '1m';
    console.log('visibleRange changed', range, { symbol, interval });
    onVisibleChange(range, symbol, interval);
  }

  // Subscribe to time-range changes (explicit time objects)
  chart.timeScale().subscribeVisibleTimeRangeChange((visibleRange) => {
    console.log('subscribeVisibleTimeRangeChange fired');
    handleVisibleRange(visibleRange);
  });

  // Subscribe to logical-range changes (fires on pan/zoom in some versions)
  if (typeof chart.timeScale().subscribeVisibleLogicalRangeChange === 'function') {
    chart.timeScale().subscribeVisibleLogicalRangeChange(() => {
      console.log('subscribeVisibleLogicalRangeChange fired');
      const vr = chart.timeScale().getVisibleRange();
      handleVisibleRange(vr);
    });
  }

  // Polling fallback: check visible range periodically in case events are not emitted
  setInterval(() => {
    try {
      const vr = chart.timeScale().getVisibleRange();
      handleVisibleRange(vr);
    } catch (e) {
      // ignore
    }
  }, 1000);

  async function loadRecent() {
    const symbol = symbolEl ? symbolEl.value : 'BTCUSDT';
    const interval = intervalEl ? intervalEl.value : '1m';
    const now = Date.now();
    const intervalMs = intervalMsMap[interval] || 60_000;
    const candlesWanted = 200;
    const startMs = now - intervalMs * candlesWanted;
    try {
      const fetched = await fetchKlines(symbol, interval, startMs, now);
      lastData = fetched || [];					// default to empty array [] if any errors
      candleSeries.setData(lastData.klines);
      chart.timeScale().fitContent();
      // mark initial data loaded so visible-range handlers can run
      initialDataLoaded = true;
    } catch (err) {
      console.error('Initial fetch error:', err);
    }
  }

  if (symbolEl) symbolEl.addEventListener('change', loadRecent);
  if (intervalEl) intervalEl.addEventListener('change', loadRecent);

  loadRecent();
});
