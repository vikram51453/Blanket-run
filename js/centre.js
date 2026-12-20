/**
 * ============================================================================
 * BLANKET RUN - Collection Centre Manager Dashboard Controller
 * ============================================================================
 */

document.addEventListener('DOMContentLoaded', () => {
  const user = window.BlanketRunAuth.requireDashboardAuth('centre');
  if (!user) return;

  const { loadDB, saveDB, logActivity, generateId, escapeHtml, statusBadge, toast, confirmDialog, renderPaginatedTable } = window.BlanketRunApp;

  let activeCentreId = user.centreId || 'CTR-SLM';

  const navItems = [
    { id: 'overview', label: 'Overview', icon: 'layout-dashboard' },
    { id: 'pending', label: 'Pending Donations', icon: 'clock' },
    { id: 'verify', label: 'Verify Donations', icon: 'check-circle-2' },
    { id: 'inventory', label: 'Inventory', icon: 'package' },
    { id: 'stock', label: 'Stock Management', icon: 'sliders-horizontal' },
    { id: 'allocations', label: 'Shelter Allocations', icon: 'git-branch' },
    { id: 'pickups', label: 'Pickup Management', icon: 'truck' },
    { id: 'history', label: 'Inventory History', icon: 'history' }
  ];

  window.BlanketRunNav.init({
    user,
    navItems,
    onSectionChange: (sec) => {
      if (sec === 'overview') {
        const db = loadDB();
        const centre = db.centres.find(c => c.id === activeCentreId) || db.centres[0];
        window.BlanketRunCharts.renderCentreChart(centre);
      }
      renderAll();
    },
    onResetDemo: () => renderAll()
  });

  function initSwitcher(db) {
    const switcher = document.getElementById('centre-switcher');
    if (switcher && switcher.options.length === 0) {
      switcher.innerHTML = db.centres.map(c => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('');
      switcher.value = activeCentreId;
      switcher.addEventListener('change', () => {
        activeCentreId = switcher.value;
        renderAll();
      });
    }
  }

  function renderAll() {
    const db = loadDB();
    initSwitcher(db);
    const centre = db.centres.find(c => c.id === activeCentreId) || db.centres[0];
    document.getElementById('banner-centre-name').textContent = centre.name;
    document.getElementById('centre-hub-label').textContent = `${centre.city} Hub`;

    const pendingDonations = db.donations.filter(d => d.centreId === centre.id && d.status === 'Pending Verification');
    const centreAllocations = db.allocations.filter(a => a.centreId === centre.id);
    const centreDeliveries = db.deliveries.filter(d => d.centreId === centre.id);
    const centreLogs = db.inventoryLogs.filter(l => l.centreId === centre.id);

    document.getElementById('centre-kpi-grid').innerHTML = `
      <div class="kpi-card">
        <div><div class="kpi-label">Available Stock</div><div class="kpi-value">${centre.availableStock}</div><div class="kpi-meta">Capacity: ${centre.capacity}</div></div>
        <div class="kpi-icon royal"><i data-lucide="package"></i></div>
      </div>
      <div class="kpi-card">
        <div><div class="kpi-label">Pending Verifications</div><div class="kpi-value">${pendingDonations.length}</div><div class="kpi-meta">Awaiting intake check</div></div>
        <div class="kpi-icon orange"><i data-lucide="clock"></i></div>
      </div>
      <div class="kpi-card">
        <div><div class="kpi-label">Allocated Stock</div><div class="kpi-value">${centre.allocatedStock}</div><div class="kpi-meta">${centreAllocations.length} shelter allocations</div></div>
        <div class="kpi-icon navy"><i data-lucide="git-branch"></i></div>
      </div>
      <div class="kpi-card">
        <div><div class="kpi-label">Volunteer Pickups</div><div class="kpi-value">${centreDeliveries.length}</div><div class="kpi-meta">Outbound tasks</div></div>
        <div class="kpi-icon success"><i data-lucide="truck"></i></div>
      </div>
    `;

    document.getElementById('centre-profile-card').innerHTML = `
      <div style="display:flex;flex-direction:column;gap:12px;font-size:14px;">
        <div><strong>Centre Name:</strong> ${escapeHtml(centre.name)}</div>
        <div><strong>Address:</strong> ${escapeHtml(centre.address)}</div>
        <div><strong>Operating Hours:</strong> ${escapeHtml(centre.hours)}</div>
        <div><strong>Manager:</strong> ${escapeHtml(centre.managerName)}</div>
        <div><strong>Phone:</strong> ${escapeHtml(centre.phone)}</div>
        <div><strong>Status:</strong> ${statusBadge(centre.status)}</div>
      </div>
    `;

    window.BlanketRunCharts.renderCentreChart(centre);

    // Pending Donations
    renderPaginatedTable({
      containerId: 'table-centre-pending',
      rows: pendingDonations,
      emptyTitle: 'No pending donations',
      emptyText: 'All incoming donations for this centre have been processed.',
      columns: [
        { label: 'ID', render: r => `<code>${escapeHtml(r.id)}</code>` },
        { label: 'Donor', render: r => `<strong>${escapeHtml(r.donorName)}</strong>` },
        { label: 'Items', render: r => `${r.quantity} × ${escapeHtml(r.itemType)}` },
        { label: 'Condition', render: r => escapeHtml(r.condition) },
        { label: 'Date', render: r => escapeHtml(r.createdAt) },
        { label: 'Status', render: r => statusBadge(r.status) }
      ]
    });

    // Verify Donations
    const allCentreDonations = db.donations.filter(d => d.centreId === centre.id);
    renderPaginatedTable({
      containerId: 'table-centre-verify',
      rows: allCentreDonations,
      columns: [
        { label: 'ID', render: r => `<code>${escapeHtml(r.id)}</code>` },
        { label: 'Donor', render: r => `<strong>${escapeHtml(r.donorName)}</strong>` },
        { label: 'Qty & Item', render: r => `${r.quantity} × ${escapeHtml(r.itemType)}` },
        { label: 'Status', render: r => statusBadge(r.status) },
        {
          label: 'Actions',
          render: r => r.status === 'Pending Verification'
            ? `<div class="flex gap-2">
                 <button class="btn btn-success btn-sm" data-approve-don="${r.id}">Approve</button>
                 <button class="btn btn-danger btn-sm" data-reject-don="${r.id}">Reject</button>
               </div>`
            : `<span class="text-muted" style="font-size:12px;">Processed</span>`
        }
      ]
    });

    document.querySelectorAll('[data-approve-don]').forEach(btn => {
      btn.addEventListener('click', () => handleVerify(btn.dataset.approveDon, true));
    });
    document.querySelectorAll('[data-reject-don]').forEach(btn => {
      btn.addEventListener('click', () => handleVerify(btn.dataset.rejectDon, false));
    });

    // Inventory detail
    const pct = Math.min(100, Math.round((centre.availableStock / centre.capacity) * 100));
    document.getElementById('centre-inventory-detail').innerHTML = `
      <div class="mb-4">
        <div class="flex justify-between mb-2"><strong>Storage Utilization</strong><span>${centre.availableStock} / ${centre.capacity} (${pct}%)</span></div>
        <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
      </div>
      <p class="text-muted" style="font-size:14px;">Allocated Stock Reserved: <strong>${centre.allocatedStock} blankets</strong>.</p>
    `;

    // Allocations
    renderPaginatedTable({
      containerId: 'table-centre-allocations',
      rows: centreAllocations,
      columns: [
        { label: 'Allocation ID', render: r => `<code>${escapeHtml(r.id)}</code>` },
        { label: 'Shelter', render: r => `<strong>${escapeHtml(r.shelterName)}</strong>` },
        { label: 'Quantity', render: r => `${r.quantity} blankets` },
        { label: 'Date', render: r => escapeHtml(r.createdAt) },
        { label: 'Status', render: r => statusBadge(r.status) }
      ]
    });

    // Pickups
    renderPaginatedTable({
      containerId: 'table-centre-pickups',
      rows: centreDeliveries,
      columns: [
        { label: 'Delivery ID', render: r => `<code>${escapeHtml(r.id)}</code>` },
        { label: 'Volunteer', render: r => `<strong>${escapeHtml(r.volunteerName)}</strong>` },
        { label: 'Destination', render: r => escapeHtml(r.shelterName) },
        { label: 'Qty', render: r => `${r.quantity} blankets` },
        { label: 'Status', render: r => statusBadge(r.status) },
        {
          label: 'Pickup Handoff',
          render: r => !r.pickupConfirmed && r.volunteerId
            ? `<button class="btn btn-primary btn-sm" data-confirm-pickup="${r.id}">Confirm Pickup</button>`
            : (r.pickupConfirmed ? `<span class="badge badge-success">Picked Up</span>` : `<span class="text-muted" style="font-size:12px;">Awaiting Volunteer</span>`)
        }
      ]
    });

    document.querySelectorAll('[data-confirm-pickup]').forEach(btn => {
      btn.addEventListener('click', () => {
        const d = loadDB();
        const del = d.deliveries.find(x => x.id === btn.dataset.confirmPickup);
        if (del) {
          del.pickupConfirmed = true;
          del.status = 'In Transit';
          del.updatedAt = new Date().toLocaleString('en-IN');
          saveDB(d);
          logActivity(`${user.name} (${centre.city} Hub)`, `Confirmed pickup of ${del.id} by ${del.volunteerName}`, 'Pickup');
          toast('Pickup Confirmed', `${del.volunteerName} is now in transit to ${del.shelterName}.`);
          renderAll();
        }
      });
    });

    // History
    renderPaginatedTable({
      containerId: 'table-centre-history',
      rows: centreLogs,
      columns: [
        { label: 'Date', render: r => escapeHtml(r.date) },
        { label: 'Type', render: r => escapeHtml(r.type) },
        { label: 'Change', render: r => `<strong>${escapeHtml(r.quantityChange)}</strong>` },
        { label: 'Reference', render: r => escapeHtml(r.reference) }
      ]
    });

    window.BlanketRunApp.refreshIcons();
  }

  function handleVerify(donId, approve) {
    confirmDialog({
      title: approve ? 'Approve & Add to Stock' : 'Reject Donation',
      message: approve
        ? 'Confirm blankets passed quality inspection and add them to hub inventory?'
        : 'Mark this donation as rejected?',
      confirmText: approve ? 'Approve Donation' : 'Reject',
      confirmClass: approve ? 'btn-success' : 'btn-danger',
      onConfirm: () => {
        const db = loadDB();
        const don = db.donations.find(d => d.id === donId);
        const ctr = db.centres.find(c => c.id === activeCentreId);
        if (!don || !ctr) return;

        if (approve) {
          don.status = 'Verified';
          don.verifiedAt = new Date().toISOString().slice(0, 10);
          ctr.availableStock += don.quantity;
          db.inventoryLogs.unshift({
            id: generateId('INV'),
            centreId: ctr.id,
            centreName: ctr.name,
            type: 'Inbound Donation',
            quantityChange: `+${don.quantity}`,
            reference: `${don.id} (${don.donorName})`,
            date: don.verifiedAt
          });
          logActivity(`${user.name} (${ctr.city} Hub)`, `Verified ${don.id} (+${don.quantity} blankets)`, 'Verification');
          toast('Donation Verified', `${don.quantity} blankets added to ${ctr.city} stock.`);
        } else {
          don.status = 'Rejected';
          logActivity(`${user.name} (${ctr.city} Hub)`, `Rejected ${don.id}`, 'Verification');
          toast('Donation Rejected', `${don.id} marked as rejected.`, 'warning');
        }
        saveDB(db);
        renderAll();
      }
    });
  }

  document.getElementById('stock-adjust-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const type = document.getElementById('adj-type').value;
    const qty = parseInt(document.getElementById('adj-qty').value, 10);
    const reason = document.getElementById('adj-reason').value.trim();
    if (!qty || qty <= 0 || !reason) return toast('Validation Error', 'Enter valid quantity and reason.', 'danger');

    const db = loadDB();
    const ctr = db.centres.find(c => c.id === activeCentreId);
    if (type === 'remove' && qty > ctr.availableStock) {
      return toast('Invalid Deduction', 'Cannot deduct more than available stock.', 'danger');
    }
    ctr.availableStock += (type === 'add' ? qty : -qty);
    db.inventoryLogs.unshift({
      id: generateId('INV'),
      centreId: ctr.id,
      centreName: ctr.name,
      type: 'Manual Adjustment',
      quantityChange: `${type === 'add' ? '+' : '-'}${qty}`,
      reference: reason,
      date: new Date().toISOString().slice(0, 10)
    });
    saveDB(db);
    logActivity(`${user.name} (${ctr.city} Hub)`, `Adjusted stock (${type === 'add' ? '+' : '-'}${qty}): ${reason}`, 'Inventory');
    e.target.reset();
    toast('Stock Updated', `${ctr.city} available stock is now ${ctr.availableStock}.`);
    renderAll();
  });

  renderAll();
});
