/**
 * ============================================================================
 * BLANKET RUN - Chart.js Visualization Helpers
 * ============================================================================
 */

window.BlanketRunCharts = (function () {
  const instances = {};

  function createOrReplace(canvasId, config) {
    const canvas = document.getElementById(canvasId);
    if (!canvas || typeof window.Chart === 'undefined') return null;
    if (instances[canvasId]) {
      instances[canvasId].destroy();
    }
    instances[canvasId] = new window.Chart(canvas.getContext('2d'), config);
    return instances[canvasId];
  }

  function renderAdminCharts(db) {
    createOrReplace('admin-centre-stock-chart', {
      type: 'bar',
      data: {
        labels: db.centres.map(c => c.city),
        datasets: [
          {
            label: 'Available Stock',
            data: db.centres.map(c => c.availableStock),
            backgroundColor: '#2563eb',
            borderRadius: 6
          },
          {
            label: 'Allocated Stock',
            data: db.centres.map(c => c.allocatedStock),
            backgroundColor: '#f97316',
            borderRadius: 6
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { position: 'bottom' } },
        scales: { y: { beginAtZero: true } }
      }
    });

    createOrReplace('admin-flow-trend-chart', {
      type: 'line',
      data: {
        labels: ['Week 1', 'Week 2', 'Week 3', 'Week 4', 'Week 5', 'Week 6'],
        datasets: [
          {
            label: 'Blankets Donated',
            data: [180, 240, 310, 420, 560, 710],
            borderColor: '#2563eb',
            backgroundColor: 'rgba(37, 99, 235, 0.12)',
            fill: true,
            tension: 0.35
          },
          {
            label: 'Blankets Delivered',
            data: [110, 175, 250, 340, 470, 595],
            borderColor: '#f97316',
            backgroundColor: 'rgba(249, 115, 22, 0.1)',
            fill: true,
            tension: 0.35
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { position: 'bottom' } },
        scales: { y: { beginAtZero: true } }
      }
    });
  }

  function renderCentreChart(centre) {
    createOrReplace('centre-stock-chart', {
      type: 'doughnut',
      data: {
        labels: ['Available Stock', 'Allocated Stock', 'Remaining Capacity'],
        datasets: [{
          data: [
            centre.availableStock,
            centre.allocatedStock,
            Math.max(0, centre.capacity - centre.availableStock - centre.allocatedStock)
          ],
          backgroundColor: ['#2563eb', '#f97316', '#e2e8f0'],
          borderWidth: 0
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '68%',
        plugins: { legend: { position: 'bottom' } }
      }
    });
  }

  function renderDonorChart(donations) {
    const byStatus = {
      'Pending Verification': 0,
      'Verified': 0,
      'Delivered to Shelter': 0
    };
    donations.forEach(d => {
      if (byStatus[d.status] !== undefined) byStatus[d.status] += d.quantity;
      else byStatus['Verified'] += d.quantity;
    });

    createOrReplace('donor-impact-chart', {
      type: 'doughnut',
      data: {
        labels: Object.keys(byStatus),
        datasets: [{
          data: Object.values(byStatus),
          backgroundColor: ['#f59e0b', '#2563eb', '#059669'],
          borderWidth: 0
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '65%',
        plugins: { legend: { position: 'bottom' } }
      }
    });
  }

  return {
    renderAdminCharts,
    renderCentreChart,
    renderDonorChart
  };
})();
