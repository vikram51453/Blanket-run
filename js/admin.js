/**
 * ============================================================================
 * BLANKET RUN - Admin Dashboard Controller
 * ============================================================================
 */

document.addEventListener('DOMContentLoaded', () => {
  const user = window.BlanketRunAuth.requireDashboardAuth('admin');
  if (!user) return;

  const { loadDB, saveDB, logActivity, generateId, escapeHtml, statusBadge, toast, openModal, closeModal, confirmDialog, renderPaginatedTable } = window.BlanketRunApp;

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
    onSectionChange: () => renderAll(),
    onUserUpdated: () => renderAll()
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
    const totalStock = db.centres.reduce((s, c) => s + (c.availableStock || 0), 0);
    const pendingReqs = db.requests.filter(r => !['Completed', 'Rejected'].includes(r.status)).length;
    const activeDeliveries = db.deliveries.filter(d => ['AVAILABLE', 'CLAIMED', 'PICKED_UP', 'IN_TRANSIT'].includes(d.status)).length;
    const totalVerified = db.donations.filter(d => d.status === 'Verified').reduce((s, d) => s + Number(d.quantity || 0), 0);

    document.getElementById('admin-kpi-grid').innerHTML = `
      <div class="kpi-card">
        <div>
          <div class="kpi-label">Verified Items Donated</div>
          <div class="kpi-value">${totalVerified}</div>
          <div class="kpi-meta">${db.donations.length} total submissions</div>
        </div>
        <div class="kpi-icon royal"><i data-lucide="gift"></i></div>
      </div>
      <div class="kpi-card">
        <div>
          <div class="kpi-label">Available Hub Stock</div>
          <div class="kpi-value">${totalStock}</div>
          <div class="kpi-meta">${db.centres.filter(c => c.status === 'Active').length} active centres</div>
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
          <div class="kpi-meta">In volunteer pipeline</div>
        </div>
        <div class="kpi-icon success"><i data-lucide="truck"></i></div>
      </div>
    `;
    window.BlanketRunCharts.renderAdminOverviewCharts(db);
    window.BlanketRunApp.refreshIcons();
  }

  function renderCampaigns(db) {
    const q = (document.getElementById('search-campaigns')?.value || '').toLowerCase();
    const rows = db.campaigns.filter(c => c.name.toLowerCase().includes(q) || (c.region || '').toLowerCase().includes(q));
    renderPaginatedTable({
      containerId: 'table-campaigns',
      rows,
      columns: [
        { label: 'Campaign', sortKey: 'name', render: r => `<strong>${escapeHtml(r.name)}</strong><div class="text-muted" style="font-size:12px;">${escapeHtml(r.region || '')}</div>` },
        {
          label: 'Progress',
          render: r => {
            const verifiedQty = db.donations.filter(d => d.campaignId === r.id && d.status === 'Verified').reduce((s, d) => s + Number(d.quantity || 0), 0);
            return `${verifiedQty} / ${r.targetBlankets} items`;
          }
        },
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
        { label: 'Status', sortKey: 'status', render: r => statusBadge(r.status) },
        {
          label: 'Actions',
          render: r => r.id === user.id
            ? `<span class="text-muted" style="font-size:12px;">Current Admin</span>`
            : `<button class="btn btn-danger btn-sm" data-remove-user="${r.id}">Remove User</button>`
        }
      ]
    });

    document.querySelectorAll('[data-remove-user]').forEach(btn => {
      btn.addEventListener('click', () => {
        const targetId = btn.dataset.removeUser;
        if (targetId === user.id) {
          toast('Action Blocked', 'You cannot remove your own active administrator account.', 'danger');
          return;
        }
        const d = loadDB();
        const target = d.users.find(u => u.id === targetId);
        if (!target) return;

        const hasHistory =
          d.donations.some(x => x.donorId === targetId) ||
          d.deliveries.some(x => x.volunteerId === targetId) ||
          d.centres.some(x => x.managerId === targetId) ||
          d.shelters.some(x => x.coordinatorId === targetId);

        confirmDialog({
          title: 'Remove User',
          message: hasHistory
            ? `User "${target.name}" (${target.roleLabel}) has associated operational records. Deactivate this account to preserve history?`
            : `Permanently remove "${target.name}" (${target.roleLabel}) from the platform?`,
          confirmText: hasHistory ? 'Deactivate User' : 'Remove User',
          confirmClass: 'btn-danger',
          onConfirm: () => {
            const db2 = loadDB();
            const idx = db2.users.findIndex(u => u.id === targetId);
            if (idx === -1) return;
            if (hasHistory) {
              db2.users[idx].status = 'Inactive';
              logActivity(`${user.name} (Admin)`, `Deactivated user ${target.name} (${target.roleLabel})`, 'User');
              toast('User Deactivated', `${target.name} has been deactivated and history preserved.`);
            } else {
              db2.users.splice(idx, 1);
              logActivity(`${user.name} (Admin)`, `Removed user ${target.name} (${target.roleLabel})`, 'User');
              toast('User Removed', `${target.name} has been removed.`);
            }
            saveDB(db2);
            renderAll();
          }
        });
      });
    });
  }

  function renderCentres(db) {
    renderPaginatedTable({
      containerId: 'table-centres',
      rows: db.centres,
      columns: [
        { label: 'Centre', sortKey: 'name', render: r => `<strong>${escapeHtml(r.name)}</strong><div class="text-muted" style="font-size:12px;">${escapeHtml(r.address)}</div>` },
        { label: 'Manager', render: r => escapeHtml(r.managerName || 'Unassigned') },
        { label: 'Available / Capacity', sortKey: 'availableStock', render: r => `<strong>${r.availableStock || 0}</strong> / ${r.capacity}` },
        { label: 'Reserved', sortKey: 'reservedStock', render: r => `${r.reservedStock || 0}` },
        { label: 'Status', sortKey: 'status', render: r => statusBadge(r.status) },
        {
          label: 'Actions',
          render: r => `
            <div class="flex gap-2 flex-wrap">
              <button class="btn btn-outline btn-sm" data-view-ctr="${r.id}">View</button>
              <button class="btn btn-outline btn-sm" data-edit-ctr="${r.id}">Edit</button>
              <button class="btn btn-danger btn-sm" data-remove-ctr="${r.id}">Remove Centre</button>
            </div>
          `
        }
      ]
    });

    document.querySelectorAll('[data-view-ctr]').forEach(btn => {
      btn.addEventListener('click', () => {
        const c = loadDB().centres.find(x => x.id === btn.dataset.viewCtr);
        if (!c) return;
        openModal({
          title: c.name,
          bodyHtml: `
            <div style="display:flex;flex-direction:column;gap:10px;font-size:14px;">
              <div><strong>City / District:</strong> ${escapeHtml(c.city)}</div>
              <div><strong>Address:</strong> ${escapeHtml(c.address)}</div>
              <div><strong>Manager:</strong> ${escapeHtml(c.managerName || 'Unassigned')}</div>
              <div><strong>Hours:</strong> ${escapeHtml(c.hours || '-')}</div>
              <div><strong>Phone:</strong> ${escapeHtml(c.phone || '-')}</div>
              <div><strong>Available Stock:</strong> ${c.availableStock || 0} items</div>
              <div><strong>Reserved Stock:</strong> ${c.reservedStock || 0} items</div>
              <div><strong>Total Capacity:</strong> ${c.capacity} items</div>
              <div><strong>Status:</strong> ${statusBadge(c.status)}</div>
            </div>
          `,
          footerHtml: `<button class="btn btn-outline" id="m-close-v">Close</button>`
        });
        document.getElementById('m-close-v').onclick = closeModal;
      });
    });

    document.querySelectorAll('[data-edit-ctr]').forEach(btn => {
      btn.addEventListener('click', () => {
        const c = loadDB().centres.find(x => x.id === btn.dataset.editCtr);
        if (!c) return;
        openModal({
          title: `Edit ${c.name}`,
          bodyHtml: `
            <div class="form-group mb-3"><label class="form-label">Centre Name *</label><input class="form-control" id="e-c-name" value="${escapeHtml(c.name)}" /></div>
            <div class="form-group mb-3"><label class="form-label">City / District *</label><input class="form-control" id="e-c-city" value="${escapeHtml(c.city)}" /></div>
            <div class="form-group mb-3"><label class="form-label">Address *</label><input class="form-control" id="e-c-addr" value="${escapeHtml(c.address)}" /></div>
            <div class="form-group mb-3"><label class="form-label">Total Capacity *</label><input type="number" class="form-control" id="e-c-cap" min="1" value="${c.capacity}" /></div>
            <div class="form-group"><label class="form-label">Status</label>
              <select class="form-control" id="e-c-status">
                <option value="Active" ${c.status === 'Active' ? 'selected' : ''}>Active</option>
                <option value="Inactive" ${c.status === 'Inactive' ? 'selected' : ''}>Inactive</option>
              </select>
            </div>
          `,
          footerHtml: `<button class="btn btn-outline" id="m-cancel">Cancel</button><button class="btn btn-primary" id="m-save">Save Changes</button>`
        });
        document.getElementById('m-cancel').onclick = closeModal;
        document.getElementById('m-save').onclick = () => {
          const name = document.getElementById('e-c-name').value.trim();
          const city = document.getElementById('e-c-city').value.trim();
          const address = document.getElementById('e-c-addr').value.trim();
          const capacity = parseInt(document.getElementById('e-c-cap').value, 10);
          const status = document.getElementById('e-c-status').value;
          if (!name || !city || !capacity || capacity < (c.availableStock + c.reservedStock)) {
            return toast('Validation Error', 'Capacity must be valid and not less than current occupied stock.', 'danger');
          }
          const d = loadDB();
          const target = d.centres.find(x => x.id === c.id);
          target.name = name;
          target.city = city;
          target.address = address;
          target.capacity = capacity;
          target.status = status;
          saveDB(d);
          logActivity(`${user.name} (Admin)`, `Updated collection centre ${name}`, 'Centre');
          closeModal();
          toast('Centre Updated', `${name} details saved.`);
          renderAll();
        };
      });
    });

    document.querySelectorAll('[data-remove-ctr]').forEach(btn => {
      btn.addEventListener('click', () => {
        const ctrId = btn.dataset.removeCtr;
        const d = loadDB();
        const ctr = d.centres.find(c => c.id === ctrId);
        if (!ctr) return;

        const hasActiveOps =
          (ctr.availableStock || 0) > 0 ||
          (ctr.reservedStock || 0) > 0 ||
          d.donations.some(x => x.centreId === ctrId) ||
          d.allocations.some(x => x.centreId === ctrId) ||
          d.deliveries.some(x => x.centreId === ctrId);

        confirmDialog({
          title: 'Remove Collection Centre',
          message: hasActiveOps
            ? `"${ctr.name}" has existing inventory, donations, or allocations. Deactivate this centre safely instead of deleting to prevent orphaning operational records?`
            : `Permanently remove "${ctr.name}" from the platform?`,
          confirmText: hasActiveOps ? 'Deactivate Centre' : 'Remove Centre',
          confirmClass: 'btn-danger',
          onConfirm: () => {
            const db2 = loadDB();
            const idx = db2.centres.findIndex(c => c.id === ctrId);
            if (idx === -1) return;
            if (hasActiveOps) {
              db2.centres[idx].status = 'Inactive';
              logActivity(`${user.name} (Admin)`, `Deactivated collection centre ${ctr.name}`, 'Centre');
              toast('Centre Deactivated', `${ctr.name} marked Inactive; existing inventory & records preserved.`);
            } else {
              db2.centres.splice(idx, 1);
              logActivity(`${user.name} (Admin)`, `Removed collection centre ${ctr.name}`, 'Centre');
              toast('Centre Removed', `${ctr.name} has been removed.`);
            }
            saveDB(db2);
            renderAll();
          }
        });
      });
    });
  }

  function renderShelters(db) {
    renderPaginatedTable({
      containerId: 'table-shelters',
      rows: db.shelters,
      columns: [
        { label: 'Shelter', sortKey: 'name', render: r => `<strong>${escapeHtml(r.name)}</strong><div class="text-muted" style="font-size:12px;">${escapeHtml(r.address)}</div>` },
        { label: 'Coordinator', render: r => escapeHtml(r.coordinatorName || '-') },
        { label: 'Occupancy', render: r => `${r.occupancy || 0} / ${r.capacity} residents` },
        { label: 'City / District', sortKey: 'city', render: r => escapeHtml(r.city) },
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
      emptyTitle: 'No donations yet',
      emptyText: 'Donor submissions will appear here for verification.',
      columns: [
        { label: 'ID', sortKey: 'id', render: r => `<code>${escapeHtml(r.id)}</code>` },
        { label: 'Donor', sortKey: 'donorName', render: r => `<strong>${escapeHtml(r.donorName)}</strong>` },
        { label: 'Items', render: r => `${r.quantity} × ${escapeHtml(r.itemType)}` },
        { label: 'Collection Centre', sortKey: 'centreName', render: r => escapeHtml(r.centreName) },
        { label: 'Date', sortKey: 'createdAt', render: r => escapeHtml(r.createdAt) },
        { label: 'Status', sortKey: 'status', render: r => statusBadge(r.status) },
        {
          label: 'Actions',
          render: r => r.status === 'Submitted'
            ? `<div class="flex gap-2">
                 <button class="btn btn-success btn-sm" data-admin-verify="${r.id}">Verify</button>
                 <button class="btn btn-danger btn-sm" data-admin-reject="${r.id}">Reject</button>
               </div>`
            : `<span class="text-muted" style="font-size:12px;">Processed</span>`
        }
      ]
    });

    document.querySelectorAll('[data-admin-verify]').forEach(btn => {
      btn.addEventListener('click', () => handleAdminDonationDecision(btn.dataset.adminVerify, true));
    });
    document.querySelectorAll('[data-admin-reject]').forEach(btn => {
      btn.addEventListener('click', () => handleAdminDonationDecision(btn.dataset.adminReject, false));
    });
  }

  function handleAdminDonationDecision(donId, approve) {
    const db = loadDB();
    const don = db.donations.find(d => d.id === donId);
    if (!don || don.status !== 'Submitted') return;
    const ctr = db.centres.find(c => c.id === don.centreId);

    if (approve) {
      if (!ctr) return toast('Error', 'Associated collection centre not found.', 'danger');
      if (don.inventoryApplied) return toast('Already Processed', 'Inventory already updated for this donation.', 'warning');
      const occupied = (ctr.availableStock || 0) + (ctr.reservedStock || 0);
      if (occupied + don.quantity > ctr.capacity) {
        return toast('Capacity Exceeded', `${ctr.name} cannot accept ${don.quantity} more items (Capacity: ${ctr.capacity}).`, 'danger');
      }
      don.status = 'Verified';
      don.verifiedAt = new Date().toISOString().slice(0, 10);
      don.inventoryApplied = true;
      ctr.availableStock = (ctr.availableStock || 0) + don.quantity;
      if (String(don.itemType).toLowerCase().includes('jacket')) {
        ctr.availableJackets = (ctr.availableJackets || 0) + don.quantity;
      } else {
        ctr.availableBlankets = (ctr.availableBlankets || 0) + don.quantity;
      }
      db.inventoryLogs.unshift({
        id: generateId('INV'),
        centreId: ctr.id,
        centreName: ctr.name,
        type: 'Verified Donation',
        quantityChange: `+${don.quantity}`,
        reference: `${don.id} (${don.donorName})`,
        date: don.verifiedAt
      });
      logActivity(`${user.name} (Admin)`, `Verified ${don.id} (+${don.quantity} items to ${ctr.name})`, 'Verification');
      toast('Donation Verified', `${don.quantity} items added to ${ctr.name}.`);
    } else {
      don.status = 'Rejected';
      logActivity(`${user.name} (Admin)`, `Rejected ${don.id}`, 'Verification');
      toast('Donation Rejected', `${don.id} marked as Rejected.`, 'warning');
    }
    saveDB(db);
    renderAll();
  }

  function renderInventory(db) {
    document.getElementById('admin-inventory-cards').innerHTML = db.centres.length
      ? db.centres.map(c => {
        const pct = c.capacity ? Math.min(100, Math.round(((c.availableStock || 0) / c.capacity) * 100)) : 0;
        return `
          <div class="card">
            <div class="card-body">
              <div class="flex justify-between items-center mb-2">
                <strong>${escapeHtml(c.name)}</strong>
                <span class="badge badge-info">${c.availableStock || 0} available</span>
              </div>
              <div class="progress-track mb-2"><div class="progress-fill" style="width:${pct}%"></div></div>
              <div class="text-muted" style="font-size:12.5px;">Capacity: ${c.capacity} items • ${pct}% utilized</div>
            </div>
          </div>
        `;
      }).join('')
      : '<p class="text-muted">No collection centres configured.</p>';

    renderPaginatedTable({
      containerId: 'table-inventory-logs',
      rows: db.inventoryLogs,
      pageSize: 5,
      emptyTitle: 'No inventory movements yet',
      emptyText: 'Verified donations and allocations will log stock movements here.',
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
      (r.shelterName.toLowerCase().includes(q) || (r.city || '').toLowerCase().includes(q))
    );
    renderPaginatedTable({
      containerId: 'table-requests',
      rows,
      emptyTitle: 'No shelter requests yet',
      emptyText: 'Requests submitted by shelter coordinators will appear here.',
      columns: [
        { label: 'Request ID', render: r => `<code>${escapeHtml(r.id)}</code>` },
        { label: 'Shelter', sortKey: 'shelterName', render: r => `<strong>${escapeHtml(r.shelterName)}</strong>` },
        { label: 'Qty (Alloc/Req)', render: r => `${r.quantityAllocated || 0} / ${r.quantityRequested}` },
        { label: 'Urgency', sortKey: 'urgency', render: r => statusBadge(r.urgency) },
        { label: 'Status', sortKey: 'status', render: r => statusBadge(r.status) },
        {
          label: 'Action',
          render: r => (r.quantityAllocated || 0) < r.quantityRequested && r.status !== 'Rejected'
            ? `<button class="btn btn-royal btn-sm" data-goto-alloc="${r.id}">Allocate</button>`
            : `<span class="text-muted" style="font-size:12px;">Complete</span>`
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
    const openReqs = db.requests.filter(r => (r.quantityAllocated || 0) < r.quantityRequested && r.status !== 'Rejected');
    reqSel.innerHTML = openReqs.length
      ? '<option value="">Select a shelter request</option>' + openReqs.map(r => `<option value="${r.id}">${escapeHtml(r.shelterName)} — Needs ${r.quantityRequested - (r.quantityAllocated || 0)} more (${r.urgency})</option>`).join('')
      : '<option value="">No open shelter requests</option>';

    const activeCentres = db.centres.filter(c => c.status === 'Active');
    ctrSel.innerHTML = activeCentres.length
      ? '<option value="">Select a collection centre</option>' + activeCentres.map(c => `<option value="${c.id}">${escapeHtml(c.name)} (${c.availableStock || 0} available)</option>`).join('')
      : '<option value="">No active collection centres</option>';

    const updateHint = () => {
      const c = db.centres.find(x => x.id === ctrSel.value);
      document.getElementById('alloc-hint').textContent = c ? `${c.availableStock || 0} items available at ${c.name}.` : 'Select a collection centre to view available stock.';
    };
    ctrSel.onchange = updateHint;
    updateHint();

    renderPaginatedTable({
      containerId: 'table-allocations',
      rows: db.allocations,
      pageSize: 5,
      emptyTitle: 'No allocations yet',
      emptyText: 'Allocations created from shelter requests will appear here.',
      columns: [
        { label: 'ID', render: r => `<code>${escapeHtml(r.id)}</code>` },
        { label: 'Shelter', render: r => escapeHtml(r.shelterName) },
        { label: 'Source Centre', render: r => escapeHtml(r.centreName) },
        { label: 'Qty', render: r => `<strong>${r.quantity}</strong>` },
        { label: 'Status', render: r => statusBadge(r.status) }
      ]
    });
  }

  function renderDeliveries(db) {
    renderPaginatedTable({
      containerId: 'table-deliveries',
      rows: db.deliveries,
      emptyTitle: 'No delivery tasks yet',
      emptyText: 'Delivery tasks are generated when stock is allocated to a shelter.',
      columns: [
        { label: 'Task ID', render: r => `<code>${escapeHtml(r.id)}</code>` },
        { label: 'Route', render: r => `${escapeHtml(r.centreName)} → <strong>${escapeHtml(r.shelterName)}</strong>` },
        { label: 'Qty', render: r => `${r.quantity} items` },
        { label: 'Volunteer', render: r => escapeHtml(r.volunteerName || 'Open Opportunity') },
        { label: 'Status', render: r => statusBadge(r.status) },
        {
          label: 'Action',
          render: r => {
            if (!r.volunteerRequested && r.status === 'PENDING_DISPATCH') {
              return `<button class="btn btn-primary btn-sm" data-req-vol="${r.id}">Request Volunteer</button>`;
            }
            if (r.status === 'AVAILABLE') {
              return `<span class="badge badge-warning">Open to Volunteers</span>`;
            }
            return `<span class="text-muted" style="font-size:12px;">${escapeHtml(r.updatedAt || '')}</span>`;
          }
        }
      ]
    });

    document.querySelectorAll('[data-req-vol]').forEach(btn => {
      btn.addEventListener('click', () => {
        const delId = btn.dataset.reqVol;
        const d = loadDB();
        const del = d.deliveries.find(x => x.id === delId);
        if (!del) return;
        const eligibleCount = d.users.filter(u => u.role === 'volunteer' && u.status === 'Active').length;
        del.volunteerRequested = true;
        del.status = 'AVAILABLE';
        del.updatedAt = new Date().toLocaleString('en-IN');
        saveDB(d);
        logActivity(`${user.name} (Admin)`, `Opened volunteer request for ${del.id} (${eligibleCount} active volunteers)`, 'Delivery');
        toast('Volunteer Requested', `Delivery ${del.id} is now available for active volunteers to claim.`);
        renderAll();
      });
    });
  }

  function renderAnalytics(db) {
    const startDate = document.getElementById('analytics-start')?.value || '';
    const endDate = document.getElementById('analytics-end')?.value || '';
    const granularity = document.getElementById('analytics-granularity')?.value || 'daily';

    const inRange = (dateStr) => {
      if (!dateStr) return true;
      const d = String(dateStr).slice(0, 10);
      if (startDate && d < startDate) return false;
      if (endDate && d > endDate) return false;
      return true;
    };

    const donations = db.donations.filter(d => inRange(d.createdAt));
    const requests = db.requests.filter(r => inRange(r.createdAt));
    const deliveries = db.deliveries.filter(d => inRange(d.createdDate || d.updatedAt));

    const totalBlanketsDonated = donations.filter(d => !String(d.itemType).toLowerCase().includes('jacket')).reduce((s, d) => s + Number(d.quantity || 0), 0);
    const totalJacketsDonated = donations.filter(d => String(d.itemType).toLowerCase().includes('jacket')).reduce((s, d) => s + Number(d.quantity || 0), 0);

    const totalAvailBlankets = db.centres.reduce((s, c) => s + (c.availableBlankets || c.availableStock || 0), 0);
    const totalAvailJackets = db.centres.reduce((s, c) => s + (c.availableJackets || 0), 0);
    const totalReserved = db.centres.reduce((s, c) => s + (c.reservedStock || 0), 0);
    const totalInventory = db.centres.reduce((s, c) => s + (c.availableStock || 0) + (c.reservedStock || 0), 0);

    const groupsHtml = `
      <div class="grid-3">
        <div class="card"><div class="card-body">
          <h4 class="mb-3" style="font-size:15px;">User Metrics</h4>
          <div style="display:flex;flex-direction:column;gap:6px;font-size:13.5px;">
            <div class="flex justify-between"><span>Total Users</span><strong>${db.users.length}</strong></div>
            <div class="flex justify-between"><span>Donors</span><strong>${db.users.filter(u => u.role === 'donor').length}</strong></div>
            <div class="flex justify-between"><span>Volunteers</span><strong>${db.users.filter(u => u.role === 'volunteer').length}</strong></div>
            <div class="flex justify-between"><span>Shelter Coordinators</span><strong>${db.users.filter(u => u.role === 'shelter').length}</strong></div>
            <div class="flex justify-between"><span>Centre Managers</span><strong>${db.users.filter(u => u.role === 'centre').length}</strong></div>
            <div class="flex justify-between"><span>Active / Inactive</span><strong>${db.users.filter(u => u.status === 'Active').length} / ${db.users.filter(u => u.status !== 'Active').length}</strong></div>
          </div>
        </div></div>

        <div class="card"><div class="card-body">
          <h4 class="mb-3" style="font-size:15px;">Collection Centre Metrics</h4>
          <div style="display:flex;flex-direction:column;gap:6px;font-size:13.5px;">
            <div class="flex justify-between"><span>Total Centres</span><strong>${db.centres.length}</strong></div>
            <div class="flex justify-between"><span>Active Centres</span><strong>${db.centres.filter(c => c.status === 'Active').length}</strong></div>
            <div class="flex justify-between"><span>Inactive Centres</span><strong>${db.centres.filter(c => c.status !== 'Active').length}</strong></div>
          </div>
          <h4 class="mt-4 mb-2" style="font-size:15px;">Inventory Metrics</h4>
          <div style="display:flex;flex-direction:column;gap:6px;font-size:13.5px;">
            <div class="flex justify-between"><span>Available Blankets</span><strong>${totalAvailBlankets}</strong></div>
            <div class="flex justify-between"><span>Available Jackets</span><strong>${totalAvailJackets}</strong></div>
            <div class="flex justify-between"><span>Reserved Inventory</span><strong>${totalReserved}</strong></div>
            <div class="flex justify-between"><span>Total Across Centres</span><strong>${totalInventory}</strong></div>
          </div>
        </div></div>

        <div class="card"><div class="card-body">
          <h4 class="mb-3" style="font-size:15px;">Donation Metrics</h4>
          <div style="display:flex;flex-direction:column;gap:6px;font-size:13.5px;">
            <div class="flex justify-between"><span>Total Donations</span><strong>${donations.length}</strong></div>
            <div class="flex justify-between"><span>Submitted</span><strong>${donations.filter(d => d.status === 'Submitted').length}</strong></div>
            <div class="flex justify-between"><span>Verified</span><strong>${donations.filter(d => d.status === 'Verified').length}</strong></div>
            <div class="flex justify-between"><span>Rejected</span><strong>${donations.filter(d => d.status === 'Rejected').length}</strong></div>
            <div class="flex justify-between"><span>Blankets Donated</span><strong>${totalBlanketsDonated}</strong></div>
            <div class="flex justify-between"><span>Jackets Donated</span><strong>${totalJacketsDonated}</strong></div>
          </div>
        </div></div>

        <div class="card"><div class="card-body">
          <h4 class="mb-3" style="font-size:15px;">Shelter Request Metrics</h4>
          <div style="display:flex;flex-direction:column;gap:6px;font-size:13.5px;">
            <div class="flex justify-between"><span>Total Requests</span><strong>${requests.length}</strong></div>
            <div class="flex justify-between"><span>Pending</span><strong>${requests.filter(r => r.status === 'Pending Approval').length}</strong></div>
            <div class="flex justify-between"><span>Approved</span><strong>${requests.filter(r => r.status === 'Approved').length}</strong></div>
            <div class="flex justify-between"><span>Rejected</span><strong>${requests.filter(r => r.status === 'Rejected').length}</strong></div>
            <div class="flex justify-between"><span>Partially Allocated</span><strong>${requests.filter(r => r.status === 'Partially Allocated').length}</strong></div>
            <div class="flex justify-between"><span>Fully Allocated</span><strong>${requests.filter(r => r.status === 'Fully Allocated' || r.status === 'Allocated').length}</strong></div>
            <div class="flex justify-between"><span>Completed</span><strong>${requests.filter(r => r.status === 'Completed' || r.status === 'Fulfilled').length}</strong></div>
          </div>
        </div></div>

        <div class="card"><div class="card-body">
          <h4 class="mb-3" style="font-size:15px;">Delivery Metrics</h4>
          <div style="display:flex;flex-direction:column;gap:6px;font-size:13.5px;">
            <div class="flex justify-between"><span>Total Tasks</span><strong>${deliveries.length}</strong></div>
            <div class="flex justify-between"><span>Available</span><strong>${deliveries.filter(d => d.status === 'AVAILABLE').length}</strong></div>
            <div class="flex justify-between"><span>Claimed</span><strong>${deliveries.filter(d => d.status === 'CLAIMED').length}</strong></div>
            <div class="flex justify-between"><span>Picked Up</span><strong>${deliveries.filter(d => d.status === 'PICKED_UP').length}</strong></div>
            <div class="flex justify-between"><span>In Transit</span><strong>${deliveries.filter(d => d.status === 'IN_TRANSIT').length}</strong></div>
            <div class="flex justify-between"><span>Delivered</span><strong>${deliveries.filter(d => d.status === 'DELIVERED').length}</strong></div>
            <div class="flex justify-between"><span>Cancelled</span><strong>${deliveries.filter(d => d.status === 'CANCELLED').length}</strong></div>
          </div>
        </div></div>
      </div>
    `;
    document.getElementById('analytics-metric-groups').innerHTML = groupsHtml;

    window.BlanketRunCharts.renderAdminAnalyticsCharts({
      donations,
      centres: db.centres,
      requests,
      deliveries,
      users: db.users,
      granularity
    });
  }

  function renderLogs(db) {
    const q = (document.getElementById('search-logs')?.value || '').toLowerCase();
    const rows = db.activityLogs.filter(l => l.actor.toLowerCase().includes(q) || l.action.toLowerCase().includes(q));
    renderPaginatedTable({
      containerId: 'table-logs',
      rows,
      pageSize: 8,
      emptyTitle: 'No activity logs yet',
      emptyText: 'System and user actions will appear here.',
      columns: [
        { label: 'Time', render: r => escapeHtml(r.timestamp) },
        { label: 'Actor', render: r => `<strong>${escapeHtml(r.actor)}</strong>` },
        { label: 'Category', render: r => `<span class="badge badge-neutral">${escapeHtml(r.category)}</span>` },
        { label: 'Action', render: r => escapeHtml(r.action) }
      ]
    });
  }

  ['search-campaigns', 'search-users', 'filter-user-role', 'search-donations', 'filter-donation-status', 'search-requests', 'filter-request-status', 'search-logs', 'analytics-start', 'analytics-end', 'analytics-granularity'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('input', renderAll);
  });

  document.getElementById('analytics-reset-filters')?.addEventListener('click', () => {
    document.getElementById('analytics-start').value = '';
    document.getElementById('analytics-end').value = '';
    document.getElementById('analytics-granularity').value = 'daily';
    renderAll();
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
      toast('Invalid Allocation', 'Please select a request, collection centre, and valid quantity.', 'danger');
      return;
    }
    const needed = req.quantityRequested - (req.quantityAllocated || 0);
    if (qty > (ctr.availableStock || 0)) {
      toast('Insufficient Stock', `${ctr.name} only has ${ctr.availableStock || 0} items available.`, 'danger');
      return;
    }
    if (qty > needed) {
      toast('Exceeds Request', `Shelter only needs ${needed} more items.`, 'warning');
      return;
    }

    ctr.availableStock = (ctr.availableStock || 0) - qty;
    ctr.reservedStock = (ctr.reservedStock || 0) + qty;
    req.quantityAllocated = (req.quantityAllocated || 0) + qty;
    req.status = req.quantityAllocated >= req.quantityRequested ? 'Fully Allocated' : 'Partially Allocated';

    const allocId = generateId('ALLOC');
    const today = new Date().toISOString().slice(0, 10);
    db.allocations.unshift({
      id: allocId,
      requestId: req.id,
      shelterId: req.shelterId,
      shelterName: req.shelterName,
      centreId: ctr.id,
      centreName: ctr.name,
      itemType: req.itemType || 'Blankets',
      quantity: qty,
      pickupStatus: 'Prepared',
      handoverConfirmed: false,
      status: 'Prepared',
      createdAt: today
    });

    const shelter = db.shelters.find(s => s.id === req.shelterId);
    db.deliveries.unshift({
      id: generateId('DEL'),
      allocationId: allocId,
      requestId: req.id,
      centreId: ctr.id,
      centreName: ctr.name,
      centreAddress: ctr.address,
      centrePhone: ctr.phone,
      shelterId: req.shelterId,
      shelterName: req.shelterName,
      shelterAddress: shelter ? shelter.address : (req.deliveryLocation || ''),
      shelterPhone: shelter ? shelter.phone : '',
      quantity: qty,
      volunteerId: null,
      volunteerName: null,
      volunteerRequested: true,
      pickupConfirmed: false,
      status: 'AVAILABLE',
      proofNotes: '',
      createdDate: today,
      updatedAt: new Date().toLocaleString('en-IN')
    });

    db.inventoryLogs.unshift({
      id: generateId('INV'),
      centreId: ctr.id,
      centreName: ctr.name,
      type: 'Shelter Allocation (Reserved)',
      quantityChange: `-${qty} avail / +${qty} res`,
      reference: `${allocId} (${req.shelterName})`,
      date: today
    });

    saveDB(db);
    logActivity(`${user.name} (Admin)`, `Allocated ${qty} items from ${ctr.name} to ${req.shelterName}`, 'Allocation');
    document.getElementById('alloc-qty').value = '';
    toast('Allocation Created', `${qty} items reserved and delivery task opened for volunteers.`);
    renderAll();
  });

  // Modals: New Campaign, User, Centre, Shelter (Clean, no prefilled defaults)
  document.getElementById('btn-new-campaign')?.addEventListener('click', () => {
    openModal({
      title: 'Create New Campaign',
      bodyHtml: `
        <div class="form-group mb-3"><label class="form-label">Campaign Name *</label><input class="form-control" id="m-cmp-name" placeholder="Enter campaign name" required /></div>
        <div class="form-group mb-3"><label class="form-label">Target Items *</label><input type="number" class="form-control" id="m-cmp-target" min="1" placeholder="Enter target quantity" required /></div>
        <div class="form-group mb-3"><label class="form-label">Region *</label><input class="form-control" id="m-cmp-region" placeholder="Enter target region" required /></div>
        <div class="form-group"><label class="form-label">Description</label><textarea class="form-control" id="m-cmp-desc" rows="2" placeholder="Enter description"></textarea></div>
      `,
      footerHtml: `<button class="btn btn-outline" id="m-cancel">Cancel</button><button class="btn btn-primary" id="m-save">Create Campaign</button>`
    });
    document.getElementById('m-cancel').onclick = closeModal;
    document.getElementById('m-save').onclick = () => {
      const name = document.getElementById('m-cmp-name').value.trim();
      const target = parseInt(document.getElementById('m-cmp-target').value, 10);
      const region = document.getElementById('m-cmp-region').value.trim();
      const desc = document.getElementById('m-cmp-desc').value.trim();
      if (!name || !target || !region) return toast('Validation Error', 'Name, target, and region are required.', 'danger');
      const d = loadDB();
      d.campaigns.unshift({
        id: generateId('CMP'),
        name,
        description: desc || 'Seasonal relief campaign.',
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
    const db = loadDB();
    openModal({
      title: 'Add User',
      bodyHtml: `
        <div class="form-group mb-3"><label class="form-label">Full Name *</label><input class="form-control" id="m-u-name" placeholder="Enter full name" /></div>
        <div class="form-group mb-3"><label class="form-label">Email *</label><input type="email" class="form-control" id="m-u-email" placeholder="Enter email address" /></div>
        <div class="form-group mb-3"><label class="form-label">Role *</label>
          <select class="form-control" id="m-u-role">
            <option value="">Select a role</option>
            <option value="donor">Donor</option>
            <option value="volunteer">Volunteer</option>
            <option value="shelter">Shelter Coordinator</option>
            <option value="centre">Collection Centre Manager</option>
          </select>
        </div>
        <div class="form-group mb-3 hidden" id="m-u-ctr-wrap">
          <label class="form-label">Assign Collection Centre *</label>
          <select class="form-control" id="m-u-ctr">
            <option value="">Select a collection centre</option>
            ${db.centres.filter(c => c.status === 'Active').map(c => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('')}
          </select>
        </div>
        <div class="form-group"><label class="form-label">City / District *</label><input class="form-control" id="m-u-city" placeholder="Enter city or district" /></div>
      `,
      footerHtml: `<button class="btn btn-outline" id="m-cancel">Cancel</button><button class="btn btn-primary" id="m-save">Add User</button>`
    });
    document.getElementById('m-u-role').addEventListener('change', (e) => {
      document.getElementById('m-u-ctr-wrap').classList.toggle('hidden', e.target.value !== 'centre');
    });
    document.getElementById('m-cancel').onclick = closeModal;
    document.getElementById('m-save').onclick = () => {
      const name = document.getElementById('m-u-name').value.trim();
      const email = document.getElementById('m-u-email').value.trim();
      const role = document.getElementById('m-u-role').value;
      const city = document.getElementById('m-u-city').value.trim();
      const centreId = document.getElementById('m-u-ctr').value;
      if (!name || !email || !role || !city) return toast('Validation Error', 'All required fields must be filled.', 'danger');
      if (role === 'centre' && !centreId) return toast('Validation Error', 'Please assign a collection centre.', 'danger');
      const res = window.BlanketRunAuth.register({ name, email, password: 'password123', role, city, phone: '', centreId });
      if (!res.ok) return toast('Error', res.error, 'danger');
      closeModal();
      toast('User Added', `${name} added to platform.`);
      renderAll();
    };
  });

  document.getElementById('btn-new-centre')?.addEventListener('click', () => {
    openModal({
      title: 'Add Collection Centre',
      bodyHtml: `
        <div class="form-group mb-3"><label class="form-label">Centre Name *</label><input class="form-control" id="m-c-name" placeholder="Enter collection centre name" /></div>
        <div class="form-group mb-3"><label class="form-label">City / District *</label><input class="form-control" id="m-c-city" placeholder="Enter city or district" /></div>
        <div class="form-group mb-3"><label class="form-label">Address *</label><input class="form-control" id="m-c-addr" placeholder="Enter street address" /></div>
        <div class="form-group"><label class="form-label">Total Capacity *</label><input type="number" class="form-control" id="m-c-cap" min="1" placeholder="Enter capacity" /></div>
      `,
      footerHtml: `<button class="btn btn-outline" id="m-cancel">Cancel</button><button class="btn btn-primary" id="m-save">Save Centre</button>`
    });
    document.getElementById('m-cancel').onclick = closeModal;
    document.getElementById('m-save').onclick = () => {
      const name = document.getElementById('m-c-name').value.trim();
      const city = document.getElementById('m-c-city').value.trim();
      const address = document.getElementById('m-c-addr').value.trim();
      const capacity = parseInt(document.getElementById('m-c-cap').value, 10);
      if (!name || !city || !address || !capacity) return toast('Validation Error', 'All fields are required.', 'danger');
      const d = loadDB();
      d.centres.push({
        id: generateId('CTR'),
        name,
        city,
        address,
        phone: '',
        hours: '09:00 AM - 07:00 PM',
        managerName: 'Unassigned',
        capacity,
        availableStock: 0,
        availableBlankets: 0,
        availableJackets: 0,
        reservedStock: 0,
        status: 'Active'
      });
      saveDB(d);
      logActivity(`${user.name} (Admin)`, `Added collection centre ${name}`, 'Centre');
      closeModal();
      toast('Centre Added', `${name} created.`);
      renderAll();
    };
  });

  document.getElementById('btn-new-shelter')?.addEventListener('click', () => {
    openModal({
      title: 'Add Partner Shelter',
      bodyHtml: `
        <div class="form-group mb-3"><label class="form-label">Shelter Name *</label><input class="form-control" id="m-s-name" placeholder="Enter shelter name" /></div>
        <div class="form-group mb-3"><label class="form-label">City / District *</label><input class="form-control" id="m-s-city" placeholder="Enter city or district" /></div>
        <div class="form-group mb-3"><label class="form-label">Address *</label><input class="form-control" id="m-s-addr" placeholder="Enter delivery address" /></div>
        <div class="form-group mb-3"><label class="form-label">Coordinator *</label><input class="form-control" id="m-s-coord" placeholder="Enter coordinator name" /></div>
        <div class="form-group"><label class="form-label">Capacity *</label><input type="number" class="form-control" id="m-s-cap" min="1" placeholder="Enter resident capacity" /></div>
      `,
      footerHtml: `<button class="btn btn-outline" id="m-cancel">Cancel</button><button class="btn btn-primary" id="m-save">Save Shelter</button>`
    });
    document.getElementById('m-cancel').onclick = closeModal;
    document.getElementById('m-save').onclick = () => {
      const name = document.getElementById('m-s-name').value.trim();
      const city = document.getElementById('m-s-city').value.trim();
      const address = document.getElementById('m-s-addr').value.trim();
      const coordinatorName = document.getElementById('m-s-coord').value.trim();
      const capacity = parseInt(document.getElementById('m-s-cap').value, 10);
      if (!name || !city || !address || !coordinatorName || !capacity) return toast('Validation Error', 'All fields are required.', 'danger');
      const d = loadDB();
      d.shelters.push({ id: generateId('SHL'), name, city, address, coordinatorName, capacity, occupancy: 0, phone: '', status: 'Active' });
      saveDB(d);
      logActivity(`${user.name} (Admin)`, `Added shelter ${name}`, 'Shelter');
      closeModal();
      toast('Shelter Added', `${name} added.`);
      renderAll();
    };
  });

  renderAll();
});
