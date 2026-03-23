function palette() {
  const styles = getComputedStyle(document.documentElement);
  return [
    styles.getPropertyValue('--chart-1').trim() || '#0f766e',
    styles.getPropertyValue('--chart-2').trim() || '#c2410c',
    styles.getPropertyValue('--chart-3').trim() || '#2563eb',
    styles.getPropertyValue('--chart-4').trim() || '#ca8a04',
    styles.getPropertyValue('--chart-5').trim() || '#9333ea',
    styles.getPropertyValue('--chart-6').trim() || '#0f172a'
  ];
}

export class ChartManager {
  constructor({ barCanvas, pieCanvas, doughnutCanvas }) {
    this.barCanvas = barCanvas;
    this.pieCanvas = pieCanvas;
    this.doughnutCanvas = doughnutCanvas;
    this.barChart = null;
    this.pieChart = null;
    this.doughnutChart = null;
  }

  destroy() {
    this.barChart?.destroy();
    this.pieChart?.destroy();
    this.doughnutChart?.destroy();
  }

  update({ populationTitle, areaTitle, budgetTitle, populationData, areaData, budgetData }) {
    if (!window.Chart) {
      [this.barCanvas, this.pieCanvas, this.doughnutCanvas].forEach((canvas) => {
        if (canvas?.parentElement) {
          canvas.parentElement.innerHTML = `
            <div class="empty-state compact">
              <h3>Chart library unavailable</h3>
              <p>Chart.js did not load, so this panel is running in fallback mode.</p>
            </div>
          `;
        }
      });
      return;
    }

    const colors = palette();
    const sharedOptions = {
      responsive: true,
      maintainAspectRatio: false,
      animation: {
        duration: 900,
        easing: 'easeOutQuart'
      },
      plugins: {
        legend: {
          labels: {
            color: getComputedStyle(document.body).getPropertyValue('--text-main').trim()
          }
        }
      }
    };

    this.barChart?.destroy();
    this.barChart = new window.Chart(this.barCanvas, {
      type: 'bar',
      data: {
        labels: populationData.labels,
        datasets: [
          {
            label: 'Population',
            data: populationData.values,
            borderRadius: 14,
            backgroundColor: colors[0]
          }
        ]
      },
      options: {
        ...sharedOptions,
        plugins: {
          ...sharedOptions.plugins,
          title: {
            display: true,
            color: getComputedStyle(document.body).getPropertyValue('--text-main').trim(),
            text: populationTitle
          }
        },
        scales: {
          x: {
            ticks: { color: getComputedStyle(document.body).getPropertyValue('--text-soft').trim() },
            grid: { display: false }
          },
          y: {
            ticks: { color: getComputedStyle(document.body).getPropertyValue('--text-soft').trim() },
            grid: { color: 'rgba(120, 138, 161, 0.16)' }
          }
        }
      }
    });

    this.pieChart?.destroy();
    this.pieChart = new window.Chart(this.pieCanvas, {
      type: 'pie',
      data: {
        labels: areaData.labels,
        datasets: [
          {
            data: areaData.values,
            backgroundColor: colors
          }
        ]
      },
      options: {
        ...sharedOptions,
        plugins: {
          ...sharedOptions.plugins,
          title: {
            display: true,
            color: getComputedStyle(document.body).getPropertyValue('--text-main').trim(),
            text: areaTitle
          }
        }
      }
    });

    this.doughnutChart?.destroy();
    this.doughnutChart = new window.Chart(this.doughnutCanvas, {
      type: 'doughnut',
      data: {
        labels: ['Transport budget', 'Employee budget'],
        datasets: [
          {
            data: [budgetData.transport, budgetData.employee],
            backgroundColor: [colors[1], colors[2]]
          }
        ]
      },
      options: {
        ...sharedOptions,
        plugins: {
          ...sharedOptions.plugins,
          title: {
            display: true,
            color: getComputedStyle(document.body).getPropertyValue('--text-main').trim(),
            text: budgetTitle
          }
        }
      }
    });
  }
}
