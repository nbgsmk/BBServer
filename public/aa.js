// Wait for both DOM and library to be ready
document.addEventListener('DOMContentLoaded', () => {
	// Small delay to ensure library is loaded
	setTimeout(() => {
		try {
			const LW = window.LightweightCharts;
			if (!LW) {
				console.error('LightweightCharts library not loaded');
				return;
			}

			const container = document.getElementById('tv_chart');
			if (!container) {
				console.error('Chart container not found');
				return;
			}

			// Create chart
			const chart = LW.createChart(container, {
				layout: { background: { color: '#131722' }, textColor: '#DDD' },
				timeScale: { timeVisible: true, secondsVisible: false }
			});

			// Add line series
			const lineSeries = chart.addSeries(LW.LineSeries, {
				color: '#2962FF',
				lineWidth: 2
			});

			// Set data
			lineSeries.setData([
				{ time: '2019-04-11', value: 80.01 },
				{ time: '2019-04-12', value: 96.63 },
				{ time: '2019-04-13', value: 76.64 },
				{ time: '2019-04-14', value: 81.89 },
				{ time: '2019-04-15', value: 74.43 },
				{ time: '2019-04-16', value: 80.01 },
				{ time: '2019-04-17', value: 96.63 },
				{ time: '2019-04-18', value: 76.64 },
				{ time: '2019-04-19', value: 81.89 },
				{ time: '2019-04-20', value: 78.43 }
			]);

			// Fit content
			chart.timeScale().fitContent();

			console.log('Chart rendered successfully');

		} catch (error) {
			console.error('Chart initialization error:', error);
		}
	}, 100);
});

