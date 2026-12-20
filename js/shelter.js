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
    { id: 'allocations', label: 'Allocation Details', icon: 'git-branch' },
    { id: 'tracking', label: 'Delivery Tracking', icon: 'truck' },
    { id: 'received', label: 'Received Donations', icon: 'package-check' },
    { id: 'profile', label: 'Profile', icon: 'user' }
  ];

  const nav = window.BlanketRunNav.init({
    user,
    navItems,
    onSectionChange: () => renderAll(),
    onResetDemo: () => renderAll()
  });

  document.getElementById('quick-req-btn')?.addEventListener('click', () => nav.activateSection('create'));

  function renderAll() {
    const db = loadDB();
    const shelter = db.shelters.find(s => s.id === shelterId) || db.shelters[0];
    document.getElementById('banner-shelter-name').textContent = shelter.name;

    const myReqs = db.requests.filter(r => r.shelterId === shelter.id);
    const myAllocs = db.allocations.filter(a => a.shelterId === shelter.id);
    const myDeliveries = db.deliveries.filter(d => d.shelterId === shelter.id);

    const totalReq = myReqs.reduce((s, r) => s + r.quantityRequested, 0);
    const totalAlloc = myReqs.reduce((s, r) => s + r.quantityAllocated, 0);
    const totalRec = myReqs.reduce((s, r) => s + r.quantityReceived, 0);

    document.getElementById('shelter-kpi-grid').innerHTML = `
      <div class="kpi-card">
        <div><div class="kpi-label">Total Requested</div><div class="kpi-value">${totalReq}</div><div class="kpi-meta">${myReqs.length} requests</div></div>
        <div class="kpi-icon royal"><i data-lucide="clipboard-list"></i></div>
      </div>
      <div class="kpi-card">
        <div><div class="kpi-label">Allocated Stock</div><div class="kpi-value">${totalAlloc}</div><div class="kpi-meta">${myAllocs.length} hub allocations</div></div>
        <div class="kpi-icon orange"><i data-lucide="git-branch"></i></div>
      </div>
      <div class="kpi-card">
        <div><div class="kpi-label">Incoming Deliveries</div><div class="kpi-value">${myDeliveries.filter(d => d.status !== 'Completed').length}</div><div class="kpi-meta">In transit or awaiting pickup</div></div>
        <div class="kpi-icon navy"><i data-lucide="truck"></i></div>
      </div>
      <div class="kpi-card">
        <div><div class="kpi-label">Confirmed Received</div><div class="kpi-value">${totalRec}</div><div class="kpi-meta">Blankets signed off</div></div>
        <div class="kpi-icon success"><i data-lucide="package-check"></i></div>
      </div>
    `;

    document.getElementById('shelter-overview-summary').innerHTML = myReqs.map(r => `
      <div style="border:1px solid var(--slate-200);border-radius:10px;padding:14px;margin-bottom:10px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
        <div>
          <strong>${escapeHtml(r.id)}</strong> — ${r.quantityRequested} blankets (${escapeHtml(r.campaignName)})
          <div class="text-muted" style="font-size:13px;">Allocated: ${r.quantityAllocated} • Received: ${r.quantityReceived}</div>
        </div>
        <div class="flex gap-2">${statusBadge(r.urgency)} ${statusBadge(r.status)}</div>
      </div>
    `).join('') || '<p class="text-muted">No active requests.</p>';

    const cmpSel = document.getElementById('req-campaign');
    if (cmpSel) {
      cmpSel.innerHTML = db.campaigns.filter(c => c.status === 'Active').map(c => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('');
    }

    renderPaginatedTable({
      containerId: 'table-shelter-requests',
      rows: myReqs,
      columns: [
        { label: 'ID', render: r => `<code>${escapeHtml(r.id)}</code>` },
        { label: 'Campaign', render: r => escapeHtml(r.campaignName) },
        { label: 'Requested', render: r => `<strong>${r.quantityRequested}</strong>` },
        { label: 'Allocated', render: r => `${r.quantityAllocated}` },
        { label: 'Received', render: r => `${r.quantityReceived}` },
        { label: 'Urgency', render: r => statusBadge(r.urgency) },
        { label: 'Status', render: r => statusBadge(r.status) }
      ]
    });

    renderPaginatedTable({
      containerId: 'table-shelter-allocations',
      rows: myAllocs,
      columns: [
        { label: 'Allocation ID', render: r => `<code>${escapeHtml(r.id)}</code>` },
        { label: 'Source Hub', render: r => `<strong>${escapeHtml(r.centreName)}</strong>` },
        { label: 'Quantity', render: r => `${r.quantity} blankets` },
        { label: 'Date', render: r => escapeHtml(r.createdAt) },
        { label: 'Status', render: r => statusBadge(r.status) }
      ]
    });

    renderPaginatedTable({
      containerId: 'table-shelter-tracking',
      rows: myDeliveries,
      columns: [
        { label: 'Delivery ID', render: r => `<code>${escapeHtml(r.id)}</code>` },
        { label: 'From Hub', render: r => escapeHtml(r.centreName) },
        { label: 'Volunteer', render: r => `<strong>${escapeHtml(r.volunteerName)}</strong>` },
        { label: 'Qty', render: r => `${r.quantity} blankets` },
        { label: 'Status', render: r => statusBadge(r.status) },
        {
          label: 'Receipt',
          render: r => r.status === 'In Transit' || r.status === 'Delivered'
            ? `<button class="btn btn-success btn-sm" data-confirm-rec="${r.id}">Confirm Receipt</button>`
            : `<span class="text-muted" style="font-size:12px;">${escapeHtml(r.status)}</span>`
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
          title: 'Confirm Received Blankets',
          bodyHtml: `
            <p class="text-muted mb-4" style="font-size:14px;">Delivery <strong>${escapeHtml(del.id)}</strong> from ${escapeHtml(del.centreName)} (${del.quantity} blankets).</p>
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
          del2.status = 'Completed';
          del2.proofNotes = `Confirmed received (${recQty} blankets) by ${user.name}.`;
          del2.updatedAt = new Date().toLocaleString('en-IN');
          if (req2) {
            req2.quantityReceived += recQty;
            if (req2.quantityReceived >= req2.quantityRequested) req2.status = 'Fulfilled';
          }
          saveDB(db2);
          logActivity(`${user.name} (${shelter.name})`, `Confirmed receipt of ${recQty} blankets (${del2.id})`, 'Receipt');
          closeModal();
          toast('Receipt Confirmed', `${recQty} blankets logged as received.`);
          renderAll();
        };
      });
    });

    const completedDeliveries = myDeliveries.filter(d => d.status === 'Completed');
    renderPaginatedTable({
      containerId: 'table-shelter-received',
      rows: completedDeliveries,
      emptyTitle: 'No completed receipts yet',
      emptyText: 'Once a volunteer delivery arrives and you confirm receipt, it will appear here.',
      columns: [
        { label: 'Delivery ID', render: r => `<code>${escapeHtml(r.id)}</code>` },
        { label: 'From Hub', render: r => escapeHtml(r.centreName) },
        { label: 'Volunteer', render: r => escapeHtml(r.volunteerName) },
        { label: 'Quantity', render: r => `<strong>${r.quantity}</strong>` },
        { label: 'Notes', render: r => escapeHtml(r.proofNotes || 'Confirmed') }
      ]
    });

    document.getElementById('shelter-profile-body').innerHTML = `
      <div style="display:flex;flex-direction:column;gap:12px;font-size:14px;">
        <div><strong>Shelter Name:</strong> ${escapeHtml(shelter.name)}</div>
        <div><strong>Coordinator:</strong> ${escapeHtml(user.name)}</div>
        <div><strong>City:</strong> ${escapeHtml(shelter.city)}</div>
        <div><strong>Address:</strong> ${escapeHtml(shelter.address)}</div>
        <div><strong>Occupancy:</strong> ${shelter.occupancy} / ${shelter.capacity} residents</div>
      </div>
    `;

    window.BlanketRunApp.refreshIcons();
  }

  document.getElementById('shelter-req-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const db = loadDB();
    const shelter = db.shelters.find(s => s.id === shelterId) || db.shelters[0];
    const cmpId = document.getElementById('req-campaign').value;
    const qty = parseInt(document.getElementById('req-qty').value, 10);
    const urgency = document.getElementById('req-urgency').value;
    const notes = document.getElementById('req-notes').value.trim();

    if (!qty || qty <= 0) return toast('Invalid Quantity', 'Enter at least 1 blanket.', 'danger');
    const cmp = db.campaigns.find(c => c.id === cmpId);
    const newId = generateId('REQ');

    db.requests.unshift({
      id: newId,
      shelterId: shelter.id,
      shelterName: shelter.name,
      city: shelter.city,
      campaignId: cmp.id,
      campaignName: cmp.name,
      quantityRequested: qty,
      quantityAllocated: 0,
      quantityReceived: 0,
      urgency,
      status: 'Pending Approval',
      createdAt: new Date().toISOString().slice(0, 10),
      notes: notes || 'Submitted via Shelter Portal (Demo).'
    });

    saveDB(db);
    logActivity(`${user.name} (${shelter.name})`, `Created request ${newId} for ${qty} blankets (${urgency})`, 'Request');
    e.target.reset();
    toast('Request Submitted', `${newId} sent for Admin allocation.`);
    nav.activateSection('requests');
  });

  renderAll();
});
