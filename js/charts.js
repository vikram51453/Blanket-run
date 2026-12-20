/**
 * ============================================================================
 * BLANKET RUN - Chart.js Visualization Helpers (Data-Driven + Empty States)
 * ============================================================================
 */

window.BlanketRunCharts = (function () {
  const instances = {};

  function destroyChart(canvasId) {
    if (instances[canvasId]) {
      instances[canvasId].destroy();
      delete instances[canvasId];
    }
  }

  function showChartEmpty(canvasId, message) {
    destroyChart(canvasId);
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const parent = canvas.parentElement;
    canvas.classList.add('hidden');
    let emptyEl = parent.querySelector('.chart-empty-state');
    if (!emptyEl) {
      emptyEl = document.createElement('div');
      emptyEl.className = 'chart-empty-state empty-state';
      emptyEl.style.padding = '36px 16px';
      parent.appendChild(emptyEl);
    }
    emptyEl.innerHTML = `<p style="margin:0;font-size:13.5px;">${window.BlanketRunApp.escapeHtml(message)}</p>`;
  }

  function createOrReplace(canvasId, config) {
    const canvas = document.getElementById(canvasId);
    if (!canvas || typeof window.Chart === 'undefined') return null;
    const parent = canvas.parentElement;
    const emptyEl = parent.querySelector('.chart-empty-state');
    if (emptyEl) emptyEl.remove();
    canvas.classList.remove('hidden');
    destroyChart(canvasId);
    instances[canvasId] = new window.Chart(canvas.getContext('2d'), config);
    return instances[canvasId];
  }

  function renderAdminOverviewCharts(db) {
    if (!db.centres.length) {
      showChartEmpty('admin-centre-stock-chart', 'No collection centres available.');
    } else {
      createOrReplace('admin-centre-stock-chart', {
        type: 'bar',
        data: {
          labels: db.centres.map(c => c.name),
          datasets: [
            {
              label: 'Available Stock',
              data: db.centres.map(c => c.availableStock || 0),
              backgroundColor: '#2563eb',
              borderRadius: 6
            },
            {
              label: 'Reserved Stock',
              data: db.centres.map(c => c.reservedStock || 0),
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
    }

    if (!db.donations.length && !db.deliveries.length) {
      showChartEmpty('admin-flow-trend-chart', 'No donation or delivery activity recorded yet.');
    } else {
      const grouped = {};
      db.donations.forEach(d => {
        const dt = d.createdAt || 'Unknown';
        if (!grouped[dt]) grouped[dt] = { donated: 0, delivered: 0 };
        grouped[dt].donated += Number(d.quantity || 0);
      });
      db.deliveries.filter(d => d.status === 'DELIVERED').forEach(d => {
        const dt = (d.updatedAt || '').slice(0, 10) || 'Unknown';
        if (!grouped[dt]) grouped[dt] = { donated: 0, delivered: 0 };
        grouped[dt].delivered += Number(d.quantity || 0);
      });
      const labels = Object.keys(grouped).sort();
      createOrReplace('admin-flow-trend-chart', {
        type: 'line',
        data: {
          labels,
          datasets: [
            {
              label: 'Items Donated',
              data: labels.map(l => grouped[l].donated),
              borderColor: '#2563eb',
              backgroundColor: 'rgba(37, 99, 235, 0.12)',
              fill: true,
              tension: 0.3
            },
            {
              label: 'Items Delivered',
              data: labels.map(l => grouped[l].delivered),
              borderColor: '#059669',
              backgroundColor: 'rgba(5, 150, 105, 0.1)',
              fill: true,
              tension: 0.3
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
  }

  function renderAdminAnalyticsCharts({ donations, centres, requests, deliveries, users, granularity }) {
    // 1. Donation Trends
    if (!donations.length) {
      showChartEmpty('chart-donation-trends', 'No donations recorded for the selected range.');
    } else {
      const buckets = {};
      donations.forEach(d => {
        const dateStr = d.createdAt || new Date().toISOString().slice(0, 10);
        let key = dateStr;
        if (granularity === 'monthly') {
          key = dateStr.slice(0, 7);
        } else if (granularity === 'weekly') {
          const dt = new Date(dateStr);
          const firstDay = new Date(dt.getFullYear(), 0, 1);
          const weekNum = Math.ceil((((dt - firstDay) / 86400000) + firstDay.getDay() + 1) / 7);
          key = `${dt.getFullYear()}-W${String(weekNum).padStart(2, '0')}`;
        }
        buckets[key] = (buckets[key] || 0) + Number(d.quantity || 0);
      });
      const labels = Object.keys(buckets).sort();
      createOrReplace('chart-donation-trends', {
        type: 'line',
        data: {
          labels,
          datasets: [{
            label: `Items Donated (${granularity})`,
            data: labels.map(l => buckets[l]),
            borderColor: '#2563eb',
            backgroundColor: 'rgba(37, 99, 235, 0.12)',
            fill: true,
            tension: 0.3
          }]
        },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } }, scales: { y: { beginAtZero: true } } }
      });
    }

    // 2. Donation Verification
    if (!donations.length) {
      showChartEmpty('chart-donation-verification', 'No donations to analyze.');
    } else {
      const counts = {
        Submitted: donations.filter(d => d.status === 'Submitted').length,
        Verified: donations.filter(d => d.status === 'Verified').length,
        Rejected: donations.filter(d => d.status === 'Rejected').length
      };
      createOrReplace('chart-donation-verification', {
        type: 'doughnut',
        data: {
          labels: ['Submitted', 'Verified', 'Rejected'],
          datasets: [{
            data: [counts.Submitted, counts.Verified, counts.Rejected],
            backgroundColor: ['#f59e0b', '#059669', '#dc2626'],
            borderWidth: 0
          }]
        },
        options: { responsive: true, maintainAspectRatio: false, cutout: '62%', plugins: { legend: { position: 'bottom' } } }
      });
    }

    // 3. Inventory Distribution
    const totalInv = centres.reduce((s, c) => s + (c.availableStock || 0), 0);
    if (!centres.length || totalInv === 0) {
      showChartEmpty('chart-inventory-dist', 'No available inventory across collection centres.');
    } else {
      createOrReplace('chart-inventory-dist', {
        type: 'bar',
        data: {
          labels: centres.map(c => c.name),
          datasets: [{
            label: 'Available Inventory',
            data: centres.map(c => c.availableStock || 0),
            backgroundColor: '#2563eb',
            borderRadius: 6
          }]
        },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } }, scales: { y: { beginAtZero: true } } }
      });
    }

    // 4. Shelter Request Analysis
    if (!requests.length) {
      showChartEmpty('chart-shelter-requests', 'No shelter requests recorded.');
    } else {
      const reqCounts = {
        Pending: requests.filter(r => r.status === 'Pending Approval' || r.status === 'Pending').length,
        Approved: requests.filter(r => r.status === 'Approved').length,
        Rejected: requests.filter(r => r.status === 'Rejected').length,
        Allocated: requests.filter(r => ['Allocated', 'Partially Allocated', 'Fully Allocated'].includes(r.status)).length,
        Completed: requests.filter(r => r.status === 'Completed' || r.status === 'Fulfilled').length
      };
      createOrReplace('chart-shelter-requests', {
        type: 'bar',
        data: {
          labels: Object.keys(reqCounts),
          datasets: [{
            label: 'Requests',
            data: Object.values(reqCounts),
            backgroundColor: ['#f59e0b', '#3b82f6', '#dc2626', '#f97316', '#059669'],
            borderRadius: 6
          }]
        },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } }, scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } } }
      });
    }

    // 5. Delivery Performance
    if (!deliveries.length) {
      showChartEmpty('chart-delivery-perf', 'No delivery tasks recorded.');
    } else {
      const delCounts = {
        Available: deliveries.filter(d => d.status === 'AVAILABLE').length,
        Claimed: deliveries.filter(d => d.status === 'CLAIMED').length,
        'Picked Up': deliveries.filter(d => d.status === 'PICKED_UP').length,
        'In Transit': deliveries.filter(d => d.status === 'IN_TRANSIT').length,
        Delivered: deliveries.filter(d => d.status === 'DELIVERED').length
      };
      createOrReplace('chart-delivery-perf', {
        type: 'bar',
        data: {
          labels: Object.keys(delCounts),
          datasets: [{
            label: 'Delivery Tasks',
            data: Object.values(delCounts),
            backgroundColor: ['#f59e0b', '#3b82f6', '#6366f1', '#f97316', '#059669'],
            borderRadius: 6
          }]
        },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } }, scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } } }
      });
    }

    // 6. Volunteer Activity
    const activeVolunteers = users.filter(u => u.role === 'volunteer' && u.status === 'Active');
    const busyVolIds = new Set(deliveries.filter(d => ['CLAIMED', 'PICKED_UP', 'IN_TRANSIT'].includes(d.status) && d.volunteerId).map(d => d.volunteerId));
    const availableVols = activeVolunteers.filter(v => !busyVolIds.has(v.id)).length;
    const activeTasks = deliveries.filter(d => ['CLAIMED', 'PICKED_UP', 'IN_TRANSIT'].includes(d.status)).length;
    const completedDeliveries = deliveries.filter(d => d.status === 'DELIVERED').length;

    if (!activeVolunteers.length && !deliveries.length) {
      showChartEmpty('chart-volunteer-activity', 'No volunteer activity recorded.');
    } else {
      createOrReplace('chart-volunteer-activity', {
        type: 'bar',
        data: {
          labels: ['Active Volunteers', 'Available Volunteers', 'Active Tasks', 'Completed Deliveries'],
          datasets: [{
            label: 'Count',
            data: [activeVolunteers.length, availableVols, activeTasks, completedDeliveries],
            backgroundColor: ['#0a192f', '#2563eb', '#f97316', '#059669'],
            borderRadius: 6
          }]
        },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } }, scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } } }
      });
    }
  }

  function renderCentreChart(centre) {
    if (!centre) return;
    const remaining = Math.max(0, (centre.capacity || 0) - (centre.availableStock || 0) - (centre.reservedStock || 0));
    createOrReplace('centre-stock-chart', {
      type: 'doughnut',
      data: {
        labels: ['Available Stock', 'Reserved Stock', 'Remaining Capacity'],
        datasets: [{
          data: [centre.availableStock || 0, centre.reservedStock || 0, remaining],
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
    if (!donations.length) {
      showChartEmpty('donor-impact-chart', 'No donations submitted yet.');
      return;
    }
    const byStatus = {
      Pending: 0,
      Submitted: 0,
      Rejected: 0
    };
    donations.forEach(d => {
      if (d.status === 'Verified') byStatus.Submitted += Number(d.quantity || 0);
      else if (d.status === 'Rejected') byStatus.Rejected += Number(d.quantity || 0);
      else byStatus.Pending += Number(d.quantity || 0);
    });

    createOrReplace('donor-impact-chart', {
      type: 'doughnut',
      data: {
        labels: ['Pending', 'Submitted', 'Rejected'],
        datasets: [{
          data: [byStatus.Pending, byStatus.Submitted, byStatus.Rejected],
          backgroundColor: ['#f59e0b', '#059669', '#dc2626'],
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
    renderAdminOverviewCharts,
    renderAdminAnalyticsCharts,
    renderCentreChart,
    renderDonorChart
  };
})();
