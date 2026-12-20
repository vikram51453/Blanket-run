/**
 * ============================================================================
 * BLANKET RUN - Core Application Utilities & Data Store
 * ============================================================================
 */

window.BlanketRunApp = (function () {
  const { STORAGE_KEY, getSeedData } = window.BlanketRunMockData;

  function loadDB() {
    try {
      // One-time cleanup of legacy v1/v2 sample data keys
      ['blanket_run_demo_db_v1', 'blanket_run_platform_v2', 'blanket_run_demo_session_v1', 'blanket_run_session_v2'].forEach(k => {
        if (localStorage.getItem(k) !== null) localStorage.removeItem(k);
      });

      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const seed = getSeedData();
        localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
        return seed;
      }
      const parsed = JSON.parse(raw);
      parsed.campaigns = parsed.campaigns || [];
      parsed.centres = parsed.centres || [];
      parsed.shelters = parsed.shelters || [];
      parsed.users = parsed.users || [];
      parsed.donations = parsed.donations || [];
      parsed.requests = parsed.requests || [];
      parsed.allocations = parsed.allocations || [];
      parsed.deliveries = parsed.deliveries || [];
      parsed.inventoryLogs = parsed.inventoryLogs || [];
      parsed.activityLogs = parsed.activityLogs || [];

      // Ensure core demo accounts & linked entities exist if missing
      const seed = getSeedData();
      let seededMissing = false;
      seed.centres.forEach(sc => {
        if (!parsed.centres.some(c => c.id === sc.id)) {
          parsed.centres.push(sc);
          seededMissing = true;
        }
      });
      seed.shelters.forEach(ss => {
        if (!parsed.shelters.some(s => s.id === ss.id)) {
          parsed.shelters.push(ss);
          seededMissing = true;
        }
      });
      seed.users.forEach(su => {
        if (!parsed.users.some(u => u.email.toLowerCase() === su.email.toLowerCase())) {
          parsed.users.push(su);
          seededMissing = true;
        }
      });
      if (seededMissing) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
      }

      return parsed;
    } catch (err) {
      console.error('Failed to read application store:', err);
      return getSeedData();
    }
  }

  function saveDB(db) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  }

  function logActivity(actor, action, category = 'System') {
    const db = loadDB();
    const now = new Date();
    const formatted = now.toLocaleString('en-IN', {
      year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit'
    });
    db.activityLogs.unshift({
      id: 'ACT-' + Date.now().toString().slice(-6),
      actor,
      action,
      timestamp: formatted,
      category
    });
    saveDB(db);
  }

  function generateId(prefix) {
    return `${prefix}-${Math.floor(1000 + Math.random() * 9000)}`;
  }

  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function statusBadge(status) {
    const s = String(status || '').toLowerCase();
    let cls = 'badge-neutral';
    if ([
      'active', 'verified', 'collected', 'submitted', 'delivered',
      'fulfilled', 'completed', 'fully allocated', 'approved', 'confirmed'
    ].includes(s)) {
      cls = 'badge-success';
    } else if ([
      'pending', 'collection pending', 'pending approval', 'available',
      'ready for pickup', 'ready_for_pickup', 'awaiting centre confirmation',
      'partially allocated', 'medium', 'prepared'
    ].includes(s)) {
      cls = 'badge-warning';
    } else if ([
      'claimed', 'picked_up', 'picked up', 'in_transit', 'in transit', 'allocated'
    ].includes(s)) {
      cls = 'badge-info';
    } else if ([
      'critical', 'high', 'rejected', 'inactive', 'cancelled'
    ].includes(s)) {
      cls = 'badge-danger';
    } else if (['low'].includes(s)) {
      cls = 'badge-orange';
    }
    const label = String(status || '').replace(/_/g, ' ');
    return `<span class="badge ${cls}">${escapeHtml(label)}</span>`;
  }

  function ensureToastContainer() {
    let container = document.getElementById('toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      container.className = 'toast-container';
      document.body.appendChild(container);
    }
    return container;
  }

  function toast(title, message = '', type = 'success') {
    const container = ensureToastContainer();
    const el = document.createElement('div');
    el.className = `toast toast-${type}`;
    el.innerHTML = `
      <div class="toast-content">
        <div class="toast-title">${escapeHtml(title)}</div>
        ${message ? `<div>${escapeHtml(message)}</div>` : ''}
      </div>
      <button class="toast-close" aria-label="Close notification">&times;</button>
    `;
    el.querySelector('.toast-close').addEventListener('click', () => el.remove());
    container.appendChild(el);
    setTimeout(() => {
      if (el.parentNode) el.remove();
    }, 4000);
  }

  function openModal({ title, bodyHtml, footerHtml = '', size = '560px' }) {
    let backdrop = document.getElementById('app-modal-backdrop');
    if (!backdrop) {
      backdrop = document.createElement('div');
      backdrop.id = 'app-modal-backdrop';
      backdrop.className = 'modal-backdrop';
      backdrop.innerHTML = `
        <div class="modal-dialog" role="dialog" aria-modal="true">
          <div class="modal-header">
            <h3 class="modal-title" id="app-modal-title"></h3>
            <button class="btn btn-ghost btn-sm" id="app-modal-close" aria-label="Close modal">&times;</button>
          </div>
          <div class="modal-body" id="app-modal-body"></div>
          <div class="modal-footer" id="app-modal-footer"></div>
        </div>
      `;
      document.body.appendChild(backdrop);
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) closeModal();
      });
      backdrop.querySelector('#app-modal-close').addEventListener('click', closeModal);
    }

    backdrop.querySelector('.modal-dialog').style.maxWidth = size;
    backdrop.querySelector('#app-modal-title').textContent = title;
    backdrop.querySelector('#app-modal-body').innerHTML = bodyHtml;
    const footer = backdrop.querySelector('#app-modal-footer');
    if (footerHtml) {
      footer.innerHTML = footerHtml;
      footer.classList.remove('hidden');
    } else {
      footer.innerHTML = '';
      footer.classList.add('hidden');
    }
    requestAnimationFrame(() => backdrop.classList.add('open'));
    refreshIcons();
  }

  function closeModal() {
    const backdrop = document.getElementById('app-modal-backdrop');
    if (backdrop) backdrop.classList.remove('open');
  }

  function confirmDialog({ title, message, confirmText = 'Confirm', confirmClass = 'btn-primary', onConfirm }) {
    openModal({
      title,
      size: '440px',
      bodyHtml: `<p style="color:var(--slate-600);font-size:14.5px;line-height:1.6;">${escapeHtml(message)}</p>`,
      footerHtml: `
        <button class="btn btn-outline" id="confirm-cancel-btn">Cancel</button>
        <button class="btn ${confirmClass}" id="confirm-ok-btn">${escapeHtml(confirmText)}</button>
      `
    });
    document.getElementById('confirm-cancel-btn').addEventListener('click', closeModal);
    document.getElementById('confirm-ok-btn').addEventListener('click', () => {
      closeModal();
      if (typeof onConfirm === 'function') onConfirm();
    });
  }

  function refreshIcons() {
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons();
    }
  }

  function renderPaginatedTable({
    containerId,
    rows,
    columns,
    pageSize = 6,
    emptyTitle = 'No records found',
    emptyText = 'Records will appear here once created.',
    stateKey = containerId
  }) {
    const container = document.getElementById(containerId);
    if (!container) return;

    if (!window._tableState) window._tableState = {};
    if (!window._tableState[stateKey]) {
      window._tableState[stateKey] = { page: 1, sortKey: null, sortDir: 'asc' };
    }
    const state = window._tableState[stateKey];

    let processed = [...rows];
    if (state.sortKey) {
      processed.sort((a, b) => {
        const av = a[state.sortKey] ?? '';
        const bv = b[state.sortKey] ?? '';
        const cmp = typeof av === 'number' && typeof bv === 'number'
          ? av - bv
          : String(av).localeCompare(String(bv));
        return state.sortDir === 'asc' ? cmp : -cmp;
      });
    }

    const total = processed.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    if (state.page > totalPages) state.page = totalPages;
    const start = (state.page - 1) * pageSize;
    const slice = processed.slice(start, start + pageSize);

    if (total === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon"><i data-lucide="inbox"></i></div>
          <h4>${escapeHtml(emptyTitle)}</h4>
          <p>${escapeHtml(emptyText)}</p>
        </div>
      `;
      refreshIcons();
      return;
    }

    const thead = columns.map(col => {
      const sortAttr = col.sortKey ? `class="sortable" data-sort="${col.sortKey}"` : '';
      const indicator = state.sortKey === col.sortKey ? (state.sortDir === 'asc' ? ' ▲' : ' ▼') : '';
      return `<th ${sortAttr}>${escapeHtml(col.label)}${indicator}</th>`;
    }).join('');

    const tbody = slice.map(row => {
      const cells = columns.map(col => `<td>${col.render(row)}</td>`).join('');
      return `<tr>${cells}</tr>`;
    }).join('');

    container.innerHTML = `
      <div class="table-responsive">
        <table class="data-table">
          <thead><tr>${thead}</tr></thead>
          <tbody>${tbody}</tbody>
        </table>
      </div>
      <div class="pagination-bar">
        <span>Showing ${start + 1}–${Math.min(start + pageSize, total)} of ${total} records</span>
        <div class="pagination-controls">
          <button class="btn btn-outline btn-sm" data-page-prev ${state.page <= 1 ? 'disabled' : ''}>Prev</button>
          <span style="padding:0 6px;">Page ${state.page} / ${totalPages}</span>
          <button class="btn btn-outline btn-sm" data-page-next ${state.page >= totalPages ? 'disabled' : ''}>Next</button>
        </div>
      </div>
    `;

    container.querySelectorAll('th[data-sort]').forEach(th => {
      th.addEventListener('click', () => {
        const key = th.dataset.sort;
        if (state.sortKey === key) {
          state.sortDir = state.sortDir === 'asc' ? 'desc' : 'asc';
        } else {
          state.sortKey = key;
          state.sortDir = 'asc';
        }
        renderPaginatedTable({ containerId, rows, columns, pageSize, emptyTitle, emptyText, stateKey });
      });
    });

    const prevBtn = container.querySelector('[data-page-prev]');
    const nextBtn = container.querySelector('[data-page-next]');
    if (prevBtn) {
      prevBtn.addEventListener('click', () => {
        if (state.page > 1) {
          state.page--;
          renderPaginatedTable({ containerId, rows, columns, pageSize, emptyTitle, emptyText, stateKey });
        }
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        if (state.page < totalPages) {
          state.page++;
          renderPaginatedTable({ containerId, rows, columns, pageSize, emptyTitle, emptyText, stateKey });
        }
      });
    }
    refreshIcons();
  }

  return {
    loadDB,
    saveDB,
    logActivity,
    generateId,
    escapeHtml,
    statusBadge,
    toast,
    openModal,
    closeModal,
    confirmDialog,
    refreshIcons,
    renderPaginatedTable
  };
})();
