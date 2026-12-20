/**
 * ============================================================================
 * BLANKET RUN - Admin Dashboard Controller
 * ============================================================================
 */

document.addEventListener('DOMContentLoaded', () => {
  const user = window.BlanketRunAuth.requireDashboardAuth('admin');
  if (!user) return;

  const { loadDB, saveDB, logActivity, generateId, escapeHtml, statusBadge, toast, openModal, closeModal, renderPaginatedTable } = window.BlanketRunApp;

  const navItems = [
    { id: 'overview', label: 'Overview', icon: 'layout-dashboard' },
    { id: 'campaigns', label: 'Campaigns', icon: 'megaphone' },
    { id: 'users', label: 'Users', icon: 'users' },
    { id: 'centres', label: 'Collection Centres', icon: 'building-2' },
    { id: 'shelters', label: 'Shelters', icon: 'home' },
    { id: 'donations', label: 'Donations', icon: 'gift' },
    { id: 'inventory', label: 'Inventory', icon: 'package' },
    { id: 'requests', label: 'Shelter Requests', icon: 'clipboard-list' },
    { id: 'allocation', label: 'Smart Allocation', icon: 'git-branch' },
    { id: 'deliveries', label: 'Deliveries', icon: 'truck' },
    { id: 'analytics', label: 'Analytics', icon: 'bar-chart-3' },
    { id: 'logs', label: 'Activity Logs', icon: 'scroll-text' }
  ];

  const nav = window.BlanketRunNav.init({
    user,
    navItems,
    onSectionChange: (sec) => {
      if (sec === 'overview') window.BlanketRunCharts.renderAdminCharts(loadDB());
      renderAll();
    },
    onResetDemo: () => renderAll()
  });

  function renderAll() {
    const db = loadDB();
    renderOverview(db);
    renderCampaigns(db);
    renderUsers(db);
    renderCentres(db);
    renderShelters(db);
    renderDonations(db);
    renderInventory(db);
    renderRequests(db);
    renderAllocationSection(db);
    renderDeliveries(db);
    renderAnalytics(db);
    renderLogs(db);
  }

  function renderOverview(db) {
    const totalStock = db.centres.reduce((s, c) => s + c.availableStock, 0);
    const pendingReqs = db.requests.filter(r => r.status !== 'Fulfilled').length;
    const activeDeliveries = db.deliveries.filter(d => d.status !== 'Completed').length;
    const totalDonated = db.donations.reduce((s, d) => s + d.quantity, 0);

    document.getElementById('admin-kpi-grid').innerHTML = `
      <div class="kpi-card">
        <div>
          <div class="kpi-label">Demo Blankets Logged</div>
          <div class="kpi-value">${totalDonated}</div>
          <div class="kpi-meta">${db.donations.length} donation records</div>
        </div>
        <div class="kpi-icon royal"><i data-lucide="gift"></i></div>
      </div>
      <div class="kpi-card">
        <div>
          <div class="kpi-label">Available Hub Stock</div>
          <div class="kpi-value">${totalStock}</div>
          <div class="kpi-meta">Across ${db.centres.length} regional centres</div>
        </div>
        <div class="kpi-icon orange"><i data-lucide="package"></i></div>
      </div>
      <div class="kpi-card">
        <div>
          <div class="kpi-label">Open Shelter Requests</div>
          <div class="kpi-value">${pendingReqs}</div>
          <div class="kpi-meta">Awaiting allocation or delivery</div>
        </div>
        <div class="kpi-icon navy"><i data-lucide="clipboard-list"></i></div>
      </div>
      <div class="kpi-card">
        <div>
          <div class="kpi-label">Active Deliveries</div>
          <div class="kpi-value">${activeDeliveries}</div>
          <div class="kpi-meta">Tracked by volunteers</div>
        </div>
        <div class="kpi-icon success"><i data-lucide="truck"></i></div>
      </div>
    `;
    window.BlanketRunCharts.renderAdminCharts(db);
    window.BlanketRunApp.refreshIcons();
  }

  function renderCampaigns(db) {
    const q = (document.getElementById('search-campaigns')?.value || '').toLowerCase();
    const rows = db.campaigns.filter(c => c.name.toLowerCase().includes(q) || c.region.toLowerCase().includes(q));
    renderPaginatedTable({
      containerId: 'table-campaigns',
      rows,
      columns: [
        { label: 'Campaign', sortKey: 'name', render: r => `<strong>${escapeHtml(r.name)}</strong><div class="text-muted" style="font-size:12px;">${escapeHtml(r.region)}</div>` },
        { label: 'Progress', render: r => `${r.collectedBlankets} / ${r.targetBlankets} blankets` },
        { label: 'Dates', render: r => `${escapeHtml(r.startDate)} → ${escapeHtml(r.endDate)}` },
        { label: 'Status', sortKey: 'status', render: r => statusBadge(r.status) },
        {
          label: 'Action',
          render: r => `<button class="btn btn-outline btn-sm" data-toggle-cmp="${r.id}">${r.status === 'Active' ? 'Pause' : 'Activate'}</button>`
        }
      ]
    });
    document.querySelectorAll('[data-toggle-cmp]').forEach(btn => {
      btn.addEventListener('click', () => {
        const d = loadDB();
        const cmp = d.campaigns.find(c => c.id === btn.dataset.toggleCmp);
        if (cmp) {
          cmp.status = cmp.status === 'Active' ? 'Paused' : 'Active';
          saveDB(d);
          toast('Campaign Updated', `${cmp.name} is now ${cmp.status}.`);
          renderAll();
        }
      });
    });
  }

  function renderUsers(db) {
    const q = (document.getElementById('search-users')?.value || '').toLowerCase();
    const roleFilter = document.getElementById('filter-user-role')?.value || '';
    const rows = db.users.filter(u =>
      (!roleFilter || u.role === roleFilter) &&
      (u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q))
    );
    renderPaginatedTable({
      containerId: 'table-users',
      rows,
      columns: [
        { label: 'Name', sortKey: 'name', render: r => `<strong>${escapeHtml(r.name)}</strong>` },
        { label: 'Email', sortKey: 'email', render: r => escapeHtml(r.email) },
        { label: 'Role', sortKey: 'roleLabel', render: r => `<span class="badge badge-info">${escapeHtml(r.roleLabel)}</span>` },
        { label: 'City', sortKey: 'city', render: r => escapeHtml(r.city || '-') },
        { label: 'Status', render: r => statusBadge(r.status) }
      ]
    });
  }

  function renderCentres(db) {
    renderPaginatedTable({
      containerId: 'table-centres',
      rows: db.centres,
      columns: [
        { label: 'Centre', sortKey: 'name', render: r => `<strong>${escapeHtml(r.name)}</strong><div class="text-muted" style="font-size:12px;">${escapeHtml(r.address)}</div>` },
        { label: 'Manager', render: r => escapeHtml(r.managerName) },
        { label: 'Available', sortKey: 'availableStock', render: r => `<strong>${r.availableStock}</strong> / ${r.capacity}` },
        { label: 'Allocated', sortKey: 'allocatedStock', render: r => `${r.allocatedStock}` },
        { label: 'Status', render: r => statusBadge(r.status) }
      ]
    });
  }

  function renderShelters(db) {
    renderPaginatedTable({
      containerId: 'table-shelters',
      rows: db.shelters,
      columns: [
        { label: 'Shelter', sortKey: 'name', render: r => `<strong>${escapeHtml(r.name)}</strong><div class="text-muted" style="font-size:12px;">${escapeHtml(r.address)}</div>` },
        { label: 'Coordinator', render: r => escapeHtml(r.coordinatorName) },
        { label: 'Occupancy', render: r => `${r.occupancy} / ${r.capacity} residents` },
        { label: 'City', sortKey: 'city', render: r => escapeHtml(r.city) },
        { label: 'Status', render: r => statusBadge(r.status) }
      ]
    });
  }

  function renderDonations(db) {
    const q = (document.getElementById('search-donations')?.value || '').toLowerCase();
    const st = document.getElementById('filter-donation-status')?.value || '';
    const rows = db.donations.filter(d =>
      (!st || d.status === st) &&
      (d.donorName.toLowerCase().includes(q) || d.itemType.toLowerCase().includes(q) || d.centreName.toLowerCase().includes(q))
    );
    renderPaginatedTable({
      containerId: 'table-donations',
      rows,
      columns: [
        { label: 'ID', sortKey: 'id', render: r => `<code>${escapeHtml(r.id)}</code>` },
        { label: 'Donor', sortKey: 'donorName', render: r => `<strong>${escapeHtml(r.donorName)}</strong>` },
        { label: 'Items', render: r => `${r.quantity} × ${escapeHtml(r.itemType)}` },
        { label: 'Centre', sortKey: 'centreName', render: r => escapeHtml(r.centreName) },
        { label: 'Date', sortKey: 'createdAt', render: r => escapeHtml(r.createdAt) },
        { label: 'Status', sortKey: 'status', render: r => statusBadge(r.status) }
      ]
    });
  }

  function renderInventory(db) {
    document.getElementById('admin-inventory-cards').innerHTML = db.centres.map(c => {
      const pct = Math.min(100, Math.round((c.availableStock / c.capacity) * 100));
      return `
        <div class="card">
          <div class="card-body">
            <div class="flex justify-between items-center mb-2">
              <strong>${escapeHtml(c.city)} Hub</strong>
              <span class="badge badge-info">${c.availableStock} avail</span>
            </div>
            <div class="progress-track mb-2"><div class="progress-fill" style="width:${pct}%"></div></div>
            <div class="text-muted" style="font-size:12.5px;">Allocated: ${c.allocatedStock} • Capacity: ${c.capacity}</div>
          </div>
        </div>
      `;
    }).join('');

    renderPaginatedTable({
      containerId: 'table-inventory-logs',
      rows: db.inventoryLogs,
      pageSize: 5,
      columns: [
        { label: 'Date', sortKey: 'date', render: r => escapeHtml(r.date) },
        { label: 'Centre', render: r => escapeHtml(r.centreName) },
        { label: 'Type', render: r => escapeHtml(r.type) },
        { label: 'Change', render: r => `<strong>${escapeHtml(r.quantityChange)}</strong>` },
        { label: 'Reference', render: r => escapeHtml(r.reference) }
      ]
    });
  }

  function renderRequests(db) {
    const q = (document.getElementById('search-requests')?.value || '').toLowerCase();
    const st = document.getElementById('filter-request-status')?.value || '';
    const rows = db.requests.filter(r =>
      (!st || r.status === st) &&
      (r.shelterName.toLowerCase().includes(q) || r.city.toLowerCase().includes(q))
    );
    renderPaginatedTable({
      containerId: 'table-requests',
      rows,
      columns: [
        { label: 'Request ID', render: r => `<code>${escapeHtml(r.id)}</code>` },
        { label: 'Shelter', sortKey: 'shelterName', render: r => `<strong>${escapeHtml(r.shelterName)}</strong> (${escapeHtml(r.city)})` },
        { label: 'Qty (Alloc/Req)', render: r => `${r.quantityAllocated} / ${r.quantityRequested}` },
        { label: 'Urgency', sortKey: 'urgency', render: r => statusBadge(r.urgency) },
        { label: 'Status', sortKey: 'status', render: r => statusBadge(r.status) },
        {
          label: 'Action',
          render: r => r.quantityAllocated < r.quantityRequested
            ? `<button class="btn btn-royal btn-sm" data-goto-alloc="${r.id}">Allocate</button>`
            : `<span class="text-muted" style="font-size:12px;">Fully Allocated</span>`
        }
      ]
    });
    document.querySelectorAll('[data-goto-alloc]').forEach(btn => {
      btn.addEventListener('click', () => {
        nav.activateSection('allocation');
        const sel = document.getElementById('alloc-request');
        if (sel) sel.value = btn.dataset.gotoAlloc;
      });
    });
  }

  function renderAllocationSection(db) {
    const reqSel = document.getElementById('alloc-request');
    const ctrSel = document.getElementById('alloc-centre');
    const openReqs = db.requests.filter(r => r.quantityAllocated < r.quantityRequested);
    reqSel.innerHTML = openReqs.length
      ? openReqs.map(r => `<option value="${r.id}">${escapeHtml(r.shelterName)} — Needs ${r.quantityRequested - r.quantityAllocated} more (${r.urgency})</option>`).join('')
      : '<option value="">All shelter requests are fully allocated</option>';

    ctrSel.innerHTML = db.centres.map(c => `<option value="${c.id}">${escapeHtml(c.name)} (${c.availableStock} available)</option>`).join('');

    const updateHint = () => {
      const c = db.centres.find(x => x.id === ctrSel.value);
      document.getElementById('alloc-hint').textContent = c ? `${c.availableStock} blankets available at ${c.city} hub.` : '';
    };
    ctrSel.onchange = updateHint;
    updateHint();

    renderPaginatedTable({
      containerId: 'table-allocations',
      rows: db.allocations,
      pageSize: 5,
      columns: [
        { label: 'ID', render: r => `<code>${escapeHtml(r.id)}</code>` },
        { label: 'Shelter', render: r => escapeHtml(r.shelterName) },
        { label: 'From Centre', render: r => escapeHtml(r.centreName) },
        { label: 'Qty', render: r => `<strong>${r.quantity}</strong>` },
        { label: 'Status', render: r => statusBadge(r.status) }
      ]
    });
  }

  function renderDeliveries(db) {
    const volunteers = db.users.filter(u => u.role === 'volunteer');
    renderPaginatedTable({
      containerId: 'table-deliveries',
      rows: db.deliveries,
      columns: [
        { label: 'Delivery ID', render: r => `<code>${escapeHtml(r.id)}</code>` },
        { label: 'Route', render: r => `${escapeHtml(r.centreName)} → <strong>${escapeHtml(r.shelterName)}</strong>` },
        { label: 'Qty', render: r => `${r.quantity} blankets` },
        { label: 'Volunteer', render: r => escapeHtml(r.volunteerName) },
        { label: 'Status', render: r => statusBadge(r.status) },
        {
          label: 'Assign',
          render: r => r.status === 'Available'
            ? `<button class="btn btn-outline btn-sm" data-assign-del="${r.id}">Assign Volunteer</button>`
            : `<span class="text-muted" style="font-size:12px;">${escapeHtml(r.updatedAt)}</span>`
        }
      ]
    });

    document.querySelectorAll('[data-assign-del]').forEach(btn => {
      btn.addEventListener('click', () => {
        const delId = btn.dataset.assignDel;
        openModal({
          title: 'Assign Volunteer to Delivery',
          bodyHtml: `
            <div class="form-group">
              <label class="form-label" for="assign-vol-select">Select Volunteer</label>
              <select class="form-control" id="assign-vol-select">
                ${volunteers.map(v => `<option value="${v.id}">${escapeHtml(v.name)} (${escapeHtml(v.city)})</option>`).join('')}
              </select>
            </div>
          `,
          footerHtml: `
            <button class="btn btn-outline" id="cancel-assign">Cancel</button>
            <button class="btn btn-primary" id="save-assign">Assign</button>
          `
        });
        document.getElementById('cancel-assign').onclick = closeModal;
        document.getElementById('save-assign').onclick = () => {
          const d = loadDB();
          const del = d.deliveries.find(x => x.id === delId);
          const vol = d.users.find(u => u.id === document.getElementById('assign-vol-select').value);
          if (del && vol) {
            del.volunteerId = vol.id;
            del.volunteerName = vol.name;
            del.status = 'Ready for Pickup';
            saveDB(d);
            logActivity(`${user.name} (Admin)`, `Assigned ${vol.name} to ${del.id}`, 'Delivery');
            closeModal();
            toast('Volunteer Assigned', `${vol.name} assigned to ${del.id}.`);
            renderAll();
          }
        };
      });
    });
  }

  function renderAnalytics(db) {
    const fulfilled = db.requests.filter(r => r.status === 'Fulfilled').length;
    const verified = db.donations.filter(d => d.status === 'Verified' || d.status === 'Delivered to Shelter').length;
    const totalAlloc = db.allocations.reduce((s, a) => s + a.quantity, 0);
    document.getElementById('analytics-highlights').innerHTML = `
      <div class="kpi-card"><div><div class="kpi-label">Verified Donations</div><div class="kpi-value">${verified}</div></div></div>
      <div class="kpi-card"><div><div class="kpi-label">Total Allocated Units</div><div class="kpi-value">${totalAlloc}</div></div></div>
      <div class="kpi-card"><div><div class="kpi-label">Fulfilled Requests</div><div class="kpi-value">${fulfilled}</div></div></div>
    `;
  }

  function renderLogs(db) {
    const q = (document.getElementById('search-logs')?.value || '').toLowerCase();
    const rows = db.activityLogs.filter(l => l.actor.toLowerCase().includes(q) || l.action.toLowerCase().includes(q));
    renderPaginatedTable({
      containerId: 'table-logs',
      rows,
      pageSize: 8,
      columns: [
        { label: 'Time', render: r => escapeHtml(r.timestamp) },
        { label: 'Actor', render: r => `<strong>${escapeHtml(r.actor)}</strong>` },
        { label: 'Category', render: r => `<span class="badge badge-neutral">${escapeHtml(r.category)}</span>` },
        { label: 'Action', render: r => escapeHtml(r.action) }
      ]
    });
  }

  // Form & Filter Listeners
  ['search-campaigns', 'search-users', 'filter-user-role', 'search-donations', 'filter-donation-status', 'search-requests', 'filter-request-status', 'search-logs'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('input', renderAll);
  });

  document.getElementById('smart-alloc-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const db = loadDB();
    const reqId = document.getElementById('alloc-request').value;
    const ctrId = document.getElementById('alloc-centre').value;
    const qty = parseInt(document.getElementById('alloc-qty').value, 10);

    const req = db.requests.find(r => r.id === reqId);
    const ctr = db.centres.find(c => c.id === ctrId);
    if (!req || !ctr || !qty || qty <= 0) {
      toast('Invalid Allocation', 'Please select a valid request, centre, and quantity.', 'danger');
      return;
    }
    const needed = req.quantityRequested - req.quantityAllocated;
    if (qty > ctr.availableStock) {
      toast('Insufficient Stock', `${ctr.city} only has ${ctr.availableStock} blankets available.`, 'danger');
      return;
    }
    if (qty > needed) {
      toast('Exceeds Request', `Shelter only needs ${needed} more blankets.`, 'warning');
      return;
    }

    ctr.availableStock -= qty;
    ctr.allocatedStock += qty;
    req.quantityAllocated += qty;
    if (req.quantityAllocated >= req.quantityRequested) req.status = 'Allocated';

    const allocId = generateId('ALLOC');
    db.allocations.unshift({
      id: allocId,
      requestId: req.id,
      shelterId: req.shelterId,
      shelterName: req.shelterName,
      centreId: ctr.id,
      centreName: ctr.name,
      quantity: qty,
      status: 'Ready for Pickup',
      createdAt: new Date().toISOString().slice(0, 10)
    });

    const shelter = db.shelters.find(s => s.id === req.shelterId);
    db.deliveries.unshift({
      id: generateId('DEL'),
      allocationId: allocId,
      requestId: req.id,
      centreId: ctr.id,
      centreName: ctr.name,
      shelterId: req.shelterId,
      shelterName: req.shelterName,
      shelterAddress: shelter ? shelter.address : req.city,
      quantity: qty,
      volunteerId: null,
      volunteerName: 'Unassigned',
      pickupConfirmed: false,
      status: 'Available',
      proofNotes: '',
      updatedAt: new Date().toLocaleString('en-IN')
    });

    db.inventoryLogs.unshift({
      id: generateId('INV'),
      centreId: ctr.id,
      centreName: ctr.name,
      type: 'Shelter Allocation',
      quantityChange: `-${qty}`,
      reference: `${allocId} (${req.shelterName})`,
      date: new Date().toISOString().slice(0, 10)
    });

    saveDB(db);
    logActivity(`${user.name} (Admin)`, `Allocated ${qty} blankets from ${ctr.city} to ${req.shelterName}`, 'Allocation');
    document.getElementById('alloc-qty').value = '';
    toast('Allocation Created', `${qty} blankets allocated from ${ctr.city} to ${req.shelterName}.`);
    renderAll();
  });

  // Modal Triggers: New Campaign, User, Centre, Shelter
  document.getElementById('btn-new-campaign')?.addEventListener('click', () => {
    openModal({
      title: 'Create New Campaign',
      bodyHtml: `
        <form id="modal-cmp-form">
          <div class="form-group mb-3"><label class="form-label">Campaign Name *</label><input class="form-control" id="m-cmp-name" required /></div>
          <div class="form-group mb-3"><label class="form-label">Target Blankets *</label><input type="number" class="form-control" id="m-cmp-target" min="50" value="1000" required /></div>
          <div class="form-group mb-3"><label class="form-label">Region *</label><input class="form-control" id="m-cmp-region" value="Salem, Erode & Coimbatore" required /></div>
          <div class="form-group"><label class="form-label">Description</label><textarea class="form-control" id="m-cmp-desc" rows="2"></textarea></div>
        </form>
      `,
      footerHtml: `<button class="btn btn-outline" id="m-cancel">Cancel</button><button class="btn btn-primary" id="m-save">Create Campaign</button>`
    });
    document.getElementById('m-cancel').onclick = closeModal;
    document.getElementById('m-save').onclick = () => {
      const name = document.getElementById('m-cmp-name').value.trim();
      const target = parseInt(document.getElementById('m-cmp-target').value, 10);
      const region = document.getElementById('m-cmp-region').value.trim();
      const desc = document.getElementById('m-cmp-desc').value.trim();
      if (!name || !target) return toast('Validation Error', 'Name and target are required.', 'danger');
      const d = loadDB();
      d.campaigns.unshift({
        id: generateId('CMP'),
        name,
        description: desc || 'Seasonal blanket relief campaign.',
        targetBlankets: target,
        collectedBlankets: 0,
        distributedBlankets: 0,
        startDate: new Date().toISOString().slice(0, 10),
        endDate: '2027-03-31',
        status: 'Active',
        region
      });
      saveDB(d);
      logActivity(`${user.name} (Admin)`, `Created campaign ${name}`, 'Campaign');
      closeModal();
      toast('Campaign Created', `${name} is now active.`);
      renderAll();
    };
  });

  document.getElementById('btn-new-user')?.addEventListener('click', () => {
    openModal({
      title: 'Add Demo User',
      bodyHtml: `
        <div class="form-group mb-3"><label class="form-label">Full Name *</label><input class="form-control" id="m-u-name" /></div>
        <div class="form-group mb-3"><label class="form-label">Email *</label><input type="email" class="form-control" id="m-u-email" /></div>
        <div class="form-group mb-3"><label class="form-label">Role</label>
          <select class="form-control" id="m-u-role">
            <option value="donor">Donor</option><option value="volunteer">Volunteer</option><option value="shelter">Shelter Coordinator</option><option value="centre">Collection Centre Manager</option>
          </select>
        </div>
        <div class="form-group"><label class="form-label">City</label><input class="form-control" id="m-u-city" value="Salem" /></div>
      `,
      footerHtml: `<button class="btn btn-outline" id="m-cancel">Cancel</button><button class="btn btn-primary" id="m-save">Add User</button>`
    });
    document.getElementById('m-cancel').onclick = closeModal;
    document.getElementById('m-save').onclick = () => {
      const name = document.getElementById('m-u-name').value.trim();
      const email = document.getElementById('m-u-email').value.trim();
      const role = document.getElementById('m-u-role').value;
      const city = document.getElementById('m-u-city').value.trim();
      if (!name || !email) return toast('Validation Error', 'Name and email are required.', 'danger');
      window.BlanketRunAuth.register({ name, email, password: 'demo', role, city, phone: '' });
      closeModal();
      toast('User Added', `${name} added to demo directory.`);
      renderAll();
    };
  });

  document.getElementById('btn-new-centre')?.addEventListener('click', () => {
    openModal({
      title: 'Add Collection Centre',
      bodyHtml: `
        <div class="form-group mb-3"><label class="form-label">Centre Name *</label><input class="form-control" id="m-c-name" placeholder="e.g. Madurai Collection Centre" /></div>
        <div class="form-group mb-3"><label class="form-label">City *</label><input class="form-control" id="m-c-city" placeholder="Madurai" /></div>
        <div class="form-group mb-3"><label class="form-label">Address *</label><input class="form-control" id="m-c-addr" /></div>
        <div class="form-group"><label class="form-label">Capacity</label><input type="number" class="form-control" id="m-c-cap" value="1000" /></div>
      `,
      footerHtml: `<button class="btn btn-outline" id="m-cancel">Cancel</button><button class="btn btn-primary" id="m-save">Save Centre</button>`
    });
    document.getElementById('m-cancel').onclick = closeModal;
    document.getElementById('m-save').onclick = () => {
      const name = document.getElementById('m-c-name').value.trim();
      const city = document.getElementById('m-c-city').value.trim();
      const address = document.getElementById('m-c-addr').value.trim();
      const capacity = parseInt(document.getElementById('m-c-cap').value, 10) || 1000;
      if (!name || !city) return toast('Validation Error', 'Name and city are required.', 'danger');
      const d = loadDB();
      d.centres.push({ id: generateId('CTR'), name, city, address: address || city, phone: '+91 98000 00000', hours: '09:00 AM - 07:00 PM', managerName: 'Unassigned', capacity, availableStock: 0, allocatedStock: 0, status: 'Operational' });
      saveDB(d);
      closeModal();
      toast('Centre Added', `${name} created.`);
      renderAll();
    };
  });

  document.getElementById('btn-new-shelter')?.addEventListener('click', () => {
    openModal({
      title: 'Add Partner Shelter',
      bodyHtml: `
        <div class="form-group mb-3"><label class="form-label">Shelter Name *</label><input class="form-control" id="m-s-name" /></div>
        <div class="form-group mb-3"><label class="form-label">City *</label><input class="form-control" id="m-s-city" value="Salem" /></div>
        <div class="form-group mb-3"><label class="form-label">Coordinator *</label><input class="form-control" id="m-s-coord" /></div>
        <div class="form-group"><label class="form-label">Capacity</label><input type="number" class="form-control" id="m-s-cap" value="100" /></div>
      `,
      footerHtml: `<button class="btn btn-outline" id="m-cancel">Cancel</button><button class="btn btn-primary" id="m-save">Save Shelter</button>`
    });
    document.getElementById('m-cancel').onclick = closeModal;
    document.getElementById('m-save').onclick = () => {
      const name = document.getElementById('m-s-name').value.trim();
      const city = document.getElementById('m-s-city').value.trim();
      const coordinatorName = document.getElementById('m-s-coord').value.trim() || 'Coordinator';
      const capacity = parseInt(document.getElementById('m-s-cap').value, 10) || 100;
      if (!name || !city) return toast('Validation Error', 'Shelter name and city are required.', 'danger');
      const d = loadDB();
      d.shelters.push({ id: generateId('SHL'), name, city, address: city, coordinatorName, capacity, occupancy: Math.round(capacity * 0.7), phone: '+91 98000 00000', status: 'Active' });
      saveDB(d);
      closeModal();
      toast('Shelter Added', `${name} added.`);
      renderAll();
    };
  });

  renderAll();
});
