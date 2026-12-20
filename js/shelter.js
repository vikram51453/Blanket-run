/**
 * ============================================================================
 * BLANKET RUN - Shelter Coordinator Dashboard Controller
 * ============================================================================
 */

document.addEventListener('DOMContentLoaded', () => {
  const user = window.BlanketRunAuth.requireDashboardAuth('shelter');
  if (!user) return;

  const { loadDB, saveDB, logActivity, generateId, escapeHtml, statusBadge, toast, openModal, closeModal, renderPaginatedTable } = window.BlanketRunApp;

  const shelterId = user.shelterId || 'SHL-HOPE';

  const navItems = [
    { id: 'overview', label: 'Overview', icon: 'layout-dashboard' },
    { id: 'create', label: 'Create Request', icon: 'plus-circle' },
    { id: 'requests', label: 'My Requests', icon: 'clipboard-list' },
    { id: 'allocations-delivery', label: 'Allocations & Delivery', icon: 'truck' },
    { id: 'received', label: 'Received Donations', icon: 'package-check' },
    { id: 'profile', label: 'Profile', icon: 'user' }
  ];

  const nav = window.BlanketRunNav.init({
    user,
    navItems,
    onSectionChange: () => renderAll(),
    onUserUpdated: () => renderAll()
  });

  function renderAll() {
    const db = loadDB();
    const shelter = db.shelters.find(s => s.id === shelterId) || db.shelters[0];
    document.getElementById('banner-shelter-name').textContent = shelter ? shelter.name : 'Shelter Overview';

    const myReqs = db.requests.filter(r => r.shelterId === (shelter ? shelter.id : shelterId));
    const myAllocs = db.allocations.filter(a => a.shelterId === (shelter ? shelter.id : shelterId));
    const myDeliveries = db.deliveries.filter(d => d.shelterId === (shelter ? shelter.id : shelterId));

    const totalReq = myReqs.reduce((s, r) => s + r.quantityRequested, 0);
    const totalAlloc = myReqs.reduce((s, r) => s + (r.quantityAllocated || 0), 0);
    const totalRec = myReqs.reduce((s, r) => s + (r.quantityReceived || 0), 0);

    document.getElementById('shelter-kpi-grid').innerHTML = `
      <div class="kpi-card">
        <div><div class="kpi-label">Total Requested</div><div class="kpi-value">${totalReq}</div><div class="kpi-meta">${myReqs.length} requests</div></div>
        <div class="kpi-icon royal"><i data-lucide="clipboard-list"></i></div>
      </div>
      <div class="kpi-card">
        <div><div class="kpi-label">Allocated Stock</div><div class="kpi-value">${totalAlloc}</div><div class="kpi-meta">${myAllocs.length} allocations</div></div>
        <div class="kpi-icon orange"><i data-lucide="git-branch"></i></div>
      </div>
      <div class="kpi-card">
        <div><div class="kpi-label">Active Deliveries</div><div class="kpi-value">${myDeliveries.filter(d => d.status !== 'DELIVERED' && d.status !== 'CANCELLED').length}</div><div class="kpi-meta">In progress</div></div>
        <div class="kpi-icon navy"><i data-lucide="truck"></i></div>
      </div>
      <div class="kpi-card">
        <div><div class="kpi-label">Confirmed Received</div><div class="kpi-value">${totalRec}</div><div class="kpi-meta">Items signed off</div></div>
        <div class="kpi-icon success"><i data-lucide="package-check"></i></div>
      </div>
    `;

    document.getElementById('shelter-overview-summary').innerHTML = myReqs.length
      ? myReqs.map(r => `
        <div style="border:1px solid var(--slate-200);border-radius:10px;padding:14px;margin-bottom:10px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
          <div>
            <strong>${escapeHtml(r.id)}</strong> — ${r.quantityRequested} ${escapeHtml(r.itemType || 'Blankets')} (${escapeHtml(r.campaignName)})
            <div class="text-muted" style="font-size:13px;">Allocated: ${r.quantityAllocated || 0} • Received: ${r.quantityReceived || 0}</div>
          </div>
          <div class="flex gap-2">${statusBadge(r.urgency)} ${statusBadge(r.status)}</div>
        </div>
      `).join('')
      : '<div class="empty-state" style="padding:32px 16px;"><p style="margin:0;">No shelter requests submitted yet.</p></div>';

    const cmpSel = document.getElementById('req-campaign');
    if (cmpSel && cmpSel.options.length === 0) {
      cmpSel.innerHTML = '<option value="">Select a campaign</option>' +
        db.campaigns.filter(c => c.status === 'Active').map(c => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('');
    }

    renderPaginatedTable({
      containerId: 'table-shelter-requests',
      rows: myReqs,
      emptyTitle: 'No requests yet',
      emptyText: 'Use Create Request to submit your shelter requirements.',
      columns: [
        { label: 'Request ID', render: r => `<code>${escapeHtml(r.id)}</code>` },
        { label: 'Campaign', render: r => escapeHtml(r.campaignName) },
        { label: 'Item', render: r => escapeHtml(r.itemType || 'Blankets') },
        { label: 'Requested', render: r => `<strong>${r.quantityRequested}</strong>` },
        { label: 'Allocated', render: r => `${r.quantityAllocated || 0}` },
        { label: 'Received', render: r => `${r.quantityReceived || 0}` },
        { label: 'Urgency', render: r => statusBadge(r.urgency) },
        { label: 'Status', render: r => statusBadge(r.status) }
      ]
    });

    // Combined Allocations & Delivery
    const combinedRows = myAllocs.map(a => {
      const req = myReqs.find(r => r.id === a.requestId) || {};
      const del = myDeliveries.find(d => d.allocationId === a.id) || {};
      const remaining = Math.max(0, (req.quantityRequested || 0) - (req.quantityAllocated || 0));
      return {
        ...a,
        requestedQty: req.quantityRequested || a.quantity,
        approvedQty: req.quantityAllocated || a.quantity,
        remainingQty: remaining,
        volunteerName: del.volunteerName || a.volunteerName || 'Awaiting Volunteer',
        deliveryLocation: req.deliveryLocation || (shelter ? shelter.address : '-'),
        deliveryId: del.id || null,
        deliveryStatus: del.status || a.status || 'Awaiting Centre Confirmation',
        deliveredQty: del.status === 'DELIVERED' ? del.quantity : 0,
        receiptConfirmed: Boolean(del.receiptConfirmed)
      };
    });

    renderPaginatedTable({
      containerId: 'table-shelter-alloc-delivery',
      rows: combinedRows,
      emptyTitle: 'No allocations or deliveries yet',
      emptyText: 'Allocated stock and volunteer delivery progress will appear here.',
      columns: [
        { label: 'Request ID', render: r => `<code>${escapeHtml(r.requestId)}</code>` },
        { label: 'Quantities (Req / Alloc / Rem)', render: r => `Req: <strong>${r.requestedQty}</strong> • Alloc: ${r.quantity} • Rem: ${r.remainingQty}` },
        { label: 'Collection Centre', render: r => escapeHtml(r.centreName) },
        { label: 'Volunteer', render: r => escapeHtml(r.volunteerName) },
        { label: 'Delivery Location & Date', render: r => `<div>${escapeHtml(r.deliveryLocation)}</div><div class="text-muted" style="font-size:12px;">${escapeHtml(r.createdAt)}</div>` },
        { label: 'Delivery Status', render: r => statusBadge(r.deliveryStatus) },
        {
          label: 'Receipt Confirmation',
          render: r => {
            if (r.receiptConfirmed) {
              return `<span class="badge badge-success">Confirmed (${r.deliveredQty})</span>`;
            }
            if (r.deliveryStatus === 'DELIVERED' && r.deliveryId) {
              return `<button class="btn btn-success btn-sm" data-confirm-rec="${r.deliveryId}">Confirm Receipt</button>`;
            }
            return `<span class="text-muted" style="font-size:12px;">Pending Delivery</span>`;
          }
        }
      ]
    });

    document.querySelectorAll('[data-confirm-rec]').forEach(btn => {
      btn.addEventListener('click', () => {
        const delId = btn.dataset.confirmRec;
        const d = loadDB();
        const del = d.deliveries.find(x => x.id === delId);
        if (!del) return;
        openModal({
          title: 'Confirm Received Quantity',
          bodyHtml: `
            <p class="text-muted mb-4" style="font-size:14px;">Delivery <strong>${escapeHtml(del.id)}</strong> from ${escapeHtml(del.centreName)} (${del.quantity} items).</p>
            <div class="form-group">
              <label class="form-label" for="rec-qty-input">Quantity Received *</label>
              <input type="number" class="form-control" id="rec-qty-input" value="${del.quantity}" min="1" max="${del.quantity}" />
            </div>
          `,
          footerHtml: `<button class="btn btn-outline" id="m-cancel">Cancel</button><button class="btn btn-success" id="m-confirm">Confirm Receipt</button>`
        });
        document.getElementById('m-cancel').onclick = closeModal;
        document.getElementById('m-confirm').onclick = () => {
          const recQty = parseInt(document.getElementById('rec-qty-input').value, 10) || del.quantity;
          const db2 = loadDB();
          const del2 = db2.deliveries.find(x => x.id === delId);
          const req2 = db2.requests.find(x => x.id === del2.requestId);
          if (del2.receiptConfirmed) {
            closeModal();
            return toast('Already Confirmed', 'Receipt was already confirmed.', 'warning');
          }
          del2.receiptConfirmed = true;
          del2.receivedQuantity = recQty;
          del2.updatedAt = new Date().toLocaleString('en-IN');
          const alloc2 = db2.allocations.find(a => a.id === del2.allocationId);
          if (alloc2) alloc2.status = 'Completed';
          if (req2) {
            req2.quantityReceived = (req2.quantityReceived || 0) + recQty;
            if (req2.quantityReceived >= req2.quantityRequested) req2.status = 'Completed';
          }
          saveDB(db2);
          logActivity(`${user.name} (${shelter ? shelter.name : 'Shelter'})`, `Confirmed receipt of ${recQty} items (${del2.id})`, 'Receipt');
          closeModal();
          toast('Receipt Confirmed', `${recQty} items logged as received.`);
          renderAll();
        };
      });
    });

    const completedDeliveries = myDeliveries.filter(d => d.receiptConfirmed);
    renderPaginatedTable({
      containerId: 'table-shelter-received',
      rows: completedDeliveries,
      emptyTitle: 'No confirmed receipts yet',
      emptyText: 'Confirmed deliveries will appear here.',
      columns: [
        { label: 'Delivery ID', render: r => `<code>${escapeHtml(r.id)}</code>` },
        { label: 'Collection Centre', render: r => escapeHtml(r.centreName) },
        { label: 'Volunteer', render: r => escapeHtml(r.volunteerName || '-') },
        { label: 'Received Qty', render: r => `<strong>${r.receivedQuantity || r.quantity}</strong>` },
        { label: 'Notes', render: r => escapeHtml(r.proofNotes || 'Confirmed') }
      ]
    });

    document.getElementById('shelter-profile-body').innerHTML = shelter ? `
      <div style="display:flex;flex-direction:column;gap:12px;font-size:14px;">
        <div><strong>Shelter Name:</strong> ${escapeHtml(shelter.name)}</div>
        <div><strong>Coordinator:</strong> ${escapeHtml(user.name)}</div>
        <div><strong>City / District:</strong> ${escapeHtml(shelter.city)}</div>
        <div><strong>Address:</strong> ${escapeHtml(shelter.address)}</div>
        <div><strong>Capacity:</strong> ${shelter.capacity} residents</div>
      </div>
    ` : '<p class="text-muted">No shelter assigned.</p>';

    window.BlanketRunApp.refreshIcons();
  }

  document.getElementById('shelter-req-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const db = loadDB();
    const shelter = db.shelters.find(s => s.id === shelterId) || db.shelters[0];
    const cmpId = document.getElementById('req-campaign').value;
    const itemType = document.getElementById('req-item').value;
    const qty = parseInt(document.getElementById('req-qty').value, 10);
    const urgency = document.getElementById('req-urgency').value;
    const deliveryLocation = document.getElementById('req-location').value.trim();
    const notes = document.getElementById('req-notes').value.trim();

    if (!cmpId || !itemType || !urgency || !deliveryLocation || !qty || qty <= 0) {
      return toast('Validation Error', 'Please complete all required request fields.', 'danger');
    }
    const cmp = db.campaigns.find(c => c.id === cmpId);
    const newId = generateId('REQ');

    db.requests.unshift({
      id: newId,
      shelterId: shelter ? shelter.id : shelterId,
      shelterName: shelter ? shelter.name : 'Partner Shelter',
      city: shelter ? shelter.city : '',
      deliveryLocation,
      campaignId: cmp.id,
      campaignName: cmp.name,
      itemType,
      quantityRequested: qty,
      quantityAllocated: 0,
      quantityReceived: 0,
      urgency,
      status: 'Pending Approval',
      createdAt: new Date().toISOString().slice(0, 10),
      notes: notes || ''
    });

    saveDB(db);
    logActivity(`${user.name} (${shelter ? shelter.name : 'Shelter'})`, `Created request ${newId} for ${qty} ${itemType} (${urgency})`, 'Request');
    e.target.reset();
    toast('Request Submitted', `${newId} submitted for allocation.`);
    nav.activateSection('requests');
  });

  renderAll();
});
