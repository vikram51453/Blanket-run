/**
 * ============================================================================
 * BLANKET RUN - Donor Dashboard Controller
 * ----------------------------------------------------------------------------
 * Donor-facing donation statuses are strictly: Pending, Submitted, Rejected.
 * ============================================================================
 */

document.addEventListener('DOMContentLoaded', () => {
  const user = window.BlanketRunAuth.requireDashboardAuth('donor');
  if (!user) return;

  const { loadDB, saveDB, logActivity, generateId, escapeHtml, statusBadge, toast, renderPaginatedTable } = window.BlanketRunApp;

  const navItems = [
    { id: 'overview', label: 'Overview', icon: 'layout-dashboard' },
    { id: 'campaigns', label: 'Campaigns', icon: 'megaphone' },
    { id: 'donate', label: 'Donate Items', icon: 'gift' },
    { id: 'my-donations', label: 'My Donations', icon: 'history' },
    { id: 'profile', label: 'Profile', icon: 'user' }
  ];

  let preselectedCampaignId = null;

  const nav = window.BlanketRunNav.init({
    user,
    navItems,
    onSectionChange: (sec) => {
      if (sec !== 'donate' && sec !== 'campaigns') {
        // Reset preselection only when leaving donate flow if desired, or keep clean
      }
      renderAll();
    },
    onUserUpdated: () => renderAll()
  });

  function applySelectedCampaignUI(db) {
    const banner = document.getElementById('selected-campaign-banner');
    const nameEl = document.getElementById('selected-campaign-name');
    const groupEl = document.getElementById('don-campaign-group');
    const cmpSel = document.getElementById('don-campaign');
    if (!banner || !groupEl || !cmpSel) return;

    if (preselectedCampaignId) {
      const cmp = db.campaigns.find(c => c.id === preselectedCampaignId);
      if (cmp) {
        cmpSel.value = cmp.id;
        nameEl.textContent = cmp.name;
        banner.classList.remove('hidden');
        groupEl.classList.add('hidden');
        return;
      }
    }
    banner.classList.add('hidden');
    groupEl.classList.remove('hidden');
  }

  document.getElementById('change-campaign-btn')?.addEventListener('click', () => {
    preselectedCampaignId = null;
    applySelectedCampaignUI(loadDB());
  });

  function mapDonorStatus(internalStatus) {
    if (internalStatus === 'Verified') return 'Submitted';
    if (internalStatus === 'Rejected') return 'Rejected';
    return 'Pending';
  }

  document.getElementById('donor-goto-donate-btn')?.addEventListener('click', () => nav.activateSection('donate'));

  function renderAll() {
    const db = loadDB();
    const myDonations = db.donations.filter(d => d.donorId === user.id);

    const pendingCount = myDonations.filter(d => mapDonorStatus(d.status) === 'Pending').length;
    const submittedCount = myDonations.filter(d => mapDonorStatus(d.status) === 'Submitted').length;
    const rejectedCount = myDonations.filter(d => mapDonorStatus(d.status) === 'Rejected').length;

    document.getElementById('donor-kpi-grid').innerHTML = `
      <div class="kpi-card">
        <div><div class="kpi-label">Total Donations</div><div class="kpi-value">${myDonations.length}</div><div class="kpi-meta">${myDonations.reduce((s, d) => s + Number(d.quantity || 0), 0)} total items</div></div>
        <div class="kpi-icon royal"><i data-lucide="gift"></i></div>
      </div>
      <div class="kpi-card">
        <div><div class="kpi-label">Pending</div><div class="kpi-value">${pendingCount}</div><div class="kpi-meta">Awaiting collection</div></div>
        <div class="kpi-icon orange"><i data-lucide="clock"></i></div>
      </div>
      <div class="kpi-card">
        <div><div class="kpi-label">Submitted</div><div class="kpi-value">${submittedCount}</div><div class="kpi-meta">Approved &amp; collected</div></div>
        <div class="kpi-icon success"><i data-lucide="check-circle-2"></i></div>
      </div>
      <div class="kpi-card">
        <div><div class="kpi-label">Rejected</div><div class="kpi-value">${rejectedCount}</div><div class="kpi-meta">Declined at intake</div></div>
        <div class="kpi-icon navy"><i data-lucide="x-circle"></i></div>
      </div>
    `;

    window.BlanketRunCharts.renderDonorChart(myDonations);

    document.getElementById('donor-recent-list').innerHTML = myDonations.slice(0, 4).map(d => `
      <div style="padding:12px 0;border-bottom:1px solid var(--slate-100);display:flex;justify-content:space-between;align-items:center;gap:10px;">
        <div>
          <strong>${d.quantity} × ${escapeHtml(d.itemType)}</strong>
          <div class="text-muted" style="font-size:12.5px;">${escapeHtml(d.centreName)} • ${escapeHtml(d.createdAt)}</div>
        </div>
        ${statusBadge(mapDonorStatus(d.status))}
      </div>
    `).join('') || '<div class="empty-state" style="padding:28px 12px;"><p style="margin:0;">No donations created yet.</p></div>';

    // Campaigns grid with Donate Now navigation
    document.getElementById('donor-campaigns-grid').innerHTML = db.campaigns.length
      ? db.campaigns.map(c => {
        const collected = db.donations.filter(d => d.campaignId === c.id && d.status === 'Verified').reduce((s, d) => s + Number(d.quantity || 0), 0);
        const pct = Math.min(100, Math.round((collected / c.targetBlankets) * 100));
        return `
          <div class="card">
            <div class="card-body">
              <div class="flex justify-between items-center mb-3">
                <h3 style="font-size:18px;">${escapeHtml(c.name)}</h3>
                ${statusBadge(c.status)}
              </div>
              <p class="text-muted mb-4" style="font-size:14px;">${escapeHtml(c.description)}</p>
              <div class="flex justify-between mb-2" style="font-size:13px;font-weight:600;">
                <span>${collected} / ${c.targetBlankets} items</span>
                <span>${pct}%</span>
              </div>
              <div class="progress-track mb-4"><div class="progress-fill" style="width:${pct}%"></div></div>
              ${c.status === 'Active' ? `<button class="btn btn-primary btn-sm" data-donate-cmp="${c.id}">Donate Now</button>` : ''}
            </div>
          </div>
        `;
      }).join('')
      : '<p class="text-muted">No active campaigns available.</p>';

    document.querySelectorAll('[data-donate-cmp]').forEach(btn => {
      btn.addEventListener('click', () => {
        preselectedCampaignId = btn.dataset.donateCmp;
        nav.activateSection('donate');
        applySelectedCampaignUI(loadDB());
      });
    });

    // Populate donate form selects with clean placeholders
    const cmpSel = document.getElementById('don-campaign');
    const ctrSel = document.getElementById('don-centre');
    if (cmpSel && cmpSel.options.length === 0) {
      cmpSel.innerHTML = '<option value="">Select a campaign</option>' +
        db.campaigns.filter(c => c.status === 'Active').map(c => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('');
    }
    if (ctrSel && ctrSel.options.length === 0) {
      ctrSel.innerHTML = '<option value="">Select a collection centre</option>' +
        db.centres.filter(c => c.status === 'Active').map(c => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('');
    }
    applySelectedCampaignUI(db);

    // My Donations & History table
    const q = (document.getElementById('donor-search')?.value || '').toLowerCase();
    const stFilter = document.getElementById('donor-status-filter')?.value || '';
    const filtered = myDonations.filter(d => {
      const donorSt = mapDonorStatus(d.status);
      const matchesStatus = !stFilter || donorSt === stFilter;
      const matchesQuery = d.itemType.toLowerCase().includes(q) || d.centreName.toLowerCase().includes(q) || d.id.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });

    renderPaginatedTable({
      containerId: 'table-donor-donations',
      rows: filtered,
      emptyTitle: 'No donations found',
      emptyText: 'Use Donate Items to submit your first contribution.',
      columns: [
        { label: 'ID', render: r => `<code>${escapeHtml(r.id)}</code>` },
        { label: 'Campaign', render: r => escapeHtml(r.campaignName) },
        { label: 'Item & Qty', render: r => `<strong>${r.quantity} × ${escapeHtml(r.itemType)}</strong>` },
        { label: 'Condition', render: r => escapeHtml(r.condition) },
        { label: 'Collection Centre', render: r => escapeHtml(r.centreName) },
        { label: 'Date', render: r => escapeHtml(r.createdAt) },
        { label: 'Status', render: r => statusBadge(mapDonorStatus(r.status)) }
      ]
    });

    // Profile
    document.getElementById('donor-profile-body').innerHTML = `
      <div style="display:flex;flex-direction:column;gap:12px;font-size:14px;">
        <div><strong>Name:</strong> ${escapeHtml(user.name)}</div>
        <div><strong>Email:</strong> ${escapeHtml(user.email)}</div>
        <div><strong>Account Type:</strong> ${escapeHtml(user.roleLabel)}</div>
        <div><strong>City / District:</strong> ${escapeHtml(user.city || '-')}</div>
        <div><strong>Phone:</strong> ${escapeHtml(user.phone || '-')}</div>
      </div>
    `;

    window.BlanketRunApp.refreshIcons();
  }

  document.getElementById('donor-search')?.addEventListener('input', renderAll);
  document.getElementById('donor-status-filter')?.addEventListener('change', renderAll);

  document.getElementById('donor-submit-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const db = loadDB();
    const cmpId = document.getElementById('don-campaign').value;
    const itemType = document.getElementById('don-item').value;
    const quantity = parseInt(document.getElementById('don-qty').value, 10);
    const condition = document.getElementById('don-condition').value;
    const centreId = document.getElementById('don-centre').value;
    const notes = document.getElementById('don-notes').value.trim();

    if (!cmpId || !itemType || !condition || !centreId || !quantity || quantity <= 0) {
      toast('Validation Error', 'Please complete all required donation fields.', 'danger');
      return;
    }

    const cmp = db.campaigns.find(c => c.id === cmpId);
    const ctr = db.centres.find(c => c.id === centreId);
    if (!cmp || !ctr) return;

    const newId = generateId('DON');
    db.donations.unshift({
      id: newId,
      donorId: user.id,
      donorName: user.name,
      campaignId: cmp.id,
      campaignName: cmp.name,
      itemType,
      quantity,
      condition,
      centreId: ctr.id,
      centreName: ctr.name,
      status: 'Submitted', // Internal intake status -> Donor sees "Pending"
      inventoryApplied: false,
      createdAt: new Date().toISOString().slice(0, 10),
      verifiedAt: null,
      notes: notes || ''
    });

    saveDB(db);
    logActivity(`${user.name} (Donor)`, `Created donation ${newId} (${quantity} ${itemType}) for ${ctr.name}`, 'Donation');
    e.target.reset();
    preselectedCampaignId = null;
    applySelectedCampaignUI(db);
    toast('Donation Created', `${newId} is now Pending collection at ${ctr.name}.`);
    nav.activateSection('my-donations');
  });

  renderAll();
});
