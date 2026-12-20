/**
 * ============================================================================
 * BLANKET RUN - Donor Dashboard Controller
 * ============================================================================
 */

document.addEventListener('DOMContentLoaded', () => {
  const user = window.BlanketRunAuth.requireDashboardAuth('donor');
  if (!user) return;

  const { loadDB, saveDB, logActivity, generateId, escapeHtml, statusBadge, toast, renderPaginatedTable } = window.BlanketRunApp;

  const navItems = [
    { id: 'overview', label: 'Overview', icon: 'layout-dashboard' },
    { id: 'campaigns', label: 'Active Campaigns', icon: 'megaphone' },
    { id: 'donate', label: 'Donate Items', icon: 'gift' },
    { id: 'my-donations', label: 'My Donations', icon: 'list' },
    { id: 'tracking', label: 'Donation Tracking', icon: 'map-pin' },
    { id: 'history', label: 'Donation History', icon: 'history' },
    { id: 'profile', label: 'Profile', icon: 'user' }
  ];

  const nav = window.BlanketRunNav.init({
    user,
    navItems,
    onSectionChange: (sec) => {
      if (sec === 'overview') {
        const db = loadDB();
        const mine = db.donations.filter(d => d.donorId === user.id || d.donorName === user.name);
        window.BlanketRunCharts.renderDonorChart(mine);
      }
      renderAll();
    },
    onResetDemo: () => renderAll()
  });

  document.getElementById('quick-donate-btn')?.addEventListener('click', () => nav.activateSection('donate'));

  function renderAll() {
    const db = loadDB();
    const myDonations = db.donations.filter(d => d.donorId === user.id || d.donorName === user.name);
    const totalBlankets = myDonations.reduce((s, d) => s + d.quantity, 0);
    const verifiedCount = myDonations.filter(d => d.status === 'Verified' || d.status === 'Delivered to Shelter').reduce((s, d) => s + d.quantity, 0);
    const pendingCount = myDonations.filter(d => d.status === 'Pending Verification').length;

    document.getElementById('donor-kpi-grid').innerHTML = `
      <div class="kpi-card">
        <div><div class="kpi-label">Total Blankets Pledged</div><div class="kpi-value">${totalBlankets}</div><div class="kpi-meta">${myDonations.length} pledges</div></div>
        <div class="kpi-icon royal"><i data-lucide="gift"></i></div>
      </div>
      <div class="kpi-card">
        <div><div class="kpi-label">Verified &amp; Delivered</div><div class="kpi-value">${verifiedCount}</div><div class="kpi-meta">Blankets confirmed</div></div>
        <div class="kpi-icon success"><i data-lucide="check-circle-2"></i></div>
      </div>
      <div class="kpi-card">
        <div><div class="kpi-label">Pending Inspection</div><div class="kpi-value">${pendingCount}</div><div class="kpi-meta">Awaiting centre check</div></div>
        <div class="kpi-icon orange"><i data-lucide="clock"></i></div>
      </div>
      <div class="kpi-card">
        <div><div class="kpi-label">Active Campaigns</div><div class="kpi-value">${db.campaigns.filter(c => c.status === 'Active').length}</div><div class="kpi-meta">Open for pledges</div></div>
        <div class="kpi-icon navy"><i data-lucide="megaphone"></i></div>
      </div>
    `;

    window.BlanketRunCharts.renderDonorChart(myDonations);

    document.getElementById('donor-recent-list').innerHTML = myDonations.slice(0, 3).map(d => `
      <div style="padding:12px 0;border-bottom:1px solid var(--slate-100);display:flex;justify-content:space-between;align-items:center;gap:10px;">
        <div>
          <strong>${d.quantity} × ${escapeHtml(d.itemType)}</strong>
          <div class="text-muted" style="font-size:12.5px;">${escapeHtml(d.centreName)} • ${escapeHtml(d.createdAt)}</div>
        </div>
        ${statusBadge(d.status)}
      </div>
    `).join('') || '<p class="text-muted">No pledges yet.</p>';

    // Campaigns grid
    document.getElementById('donor-campaigns-grid').innerHTML = db.campaigns.map(c => {
      const pct = Math.min(100, Math.round((c.collectedBlankets / c.targetBlankets) * 100));
      return `
        <div class="card">
          <div class="card-body">
            <div class="flex justify-between items-center mb-3">
              <h3 style="font-size:18px;">${escapeHtml(c.name)}</h3>
              ${statusBadge(c.status)}
            </div>
            <p class="text-muted mb-4" style="font-size:14px;">${escapeHtml(c.description)}</p>
            <div class="flex justify-between mb-2" style="font-size:13px;font-weight:600;">
              <span>${c.collectedBlankets} / ${c.targetBlankets} blankets</span>
              <span>${pct}%</span>
            </div>
            <div class="progress-track mb-4"><div class="progress-fill" style="width:${pct}%"></div></div>
            <button class="btn btn-primary btn-sm" data-pledge-cmp="${c.id}">Donate to Campaign</button>
          </div>
        </div>
      `;
    }).join('');

    document.querySelectorAll('[data-pledge-cmp]').forEach(btn => {
      btn.addEventListener('click', () => {
        nav.activateSection('donate');
        document.getElementById('don-campaign').value = btn.dataset.pledgeCmp;
      });
    });

    // Populate donate form selects
    const cmpSel = document.getElementById('don-campaign');
    const ctrSel = document.getElementById('don-centre');
    if (cmpSel) {
      cmpSel.innerHTML = db.campaigns.filter(c => c.status === 'Active').map(c => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('');
    }
    if (ctrSel) {
      ctrSel.innerHTML = db.centres.map(c => `<option value="${c.id}">${escapeHtml(c.name)} (${escapeHtml(c.city)})</option>`).join('');
    }

    // My Donations table
    const q = (document.getElementById('donor-search')?.value || '').toLowerCase();
    const filtered = myDonations.filter(d => d.itemType.toLowerCase().includes(q) || d.centreName.toLowerCase().includes(q));
    renderPaginatedTable({
      containerId: 'table-donor-donations',
      rows: filtered,
      columns: [
        { label: 'ID', render: r => `<code>${escapeHtml(r.id)}</code>` },
        { label: 'Campaign', render: r => escapeHtml(r.campaignName) },
        { label: 'Item & Qty', render: r => `<strong>${r.quantity} × ${escapeHtml(r.itemType)}</strong>` },
        { label: 'Centre', render: r => escapeHtml(r.centreName) },
        { label: 'Date', render: r => escapeHtml(r.createdAt) },
        { label: 'Status', render: r => statusBadge(r.status) }
      ]
    });

    // Tracking view
    document.getElementById('donor-tracking-list').innerHTML = myDonations.map(d => {
      const step = d.status === 'Pending Verification' ? 1 : (d.status === 'Verified' ? 2 : 3);
      return `
        <div style="border:1px solid var(--slate-200);border-radius:12px;padding:18px;margin-bottom:14px;">
          <div class="flex justify-between items-center flex-wrap gap-2">
            <div><strong>${escapeHtml(d.id)}</strong> — ${d.quantity} × ${escapeHtml(d.itemType)}</div>
            ${statusBadge(d.status)}
          </div>
          <div class="tracking-steps">
            <div class="tracking-step done"><div class="tracking-dot">1</div><div class="tracking-label">Pledged</div></div>
            <div class="tracking-step ${step >= 2 ? 'done' : 'current'}"><div class="tracking-dot">2</div><div class="tracking-label">Centre Verified</div></div>
            <div class="tracking-step ${step >= 3 ? 'done' : (step === 2 ? 'current' : '')}"><div class="tracking-dot">3</div><div class="tracking-label">Delivered</div></div>
          </div>
        </div>
      `;
    }).join('') || '<p class="text-muted">No donations to track.</p>';

    // History
    const completed = myDonations.filter(d => d.status === 'Delivered to Shelter' || d.status === 'Verified');
    renderPaginatedTable({
      containerId: 'table-donor-history',
      rows: completed,
      columns: [
        { label: 'ID', render: r => `<code>${escapeHtml(r.id)}</code>` },
        { label: 'Item & Qty', render: r => `${r.quantity} × ${escapeHtml(r.itemType)}` },
        { label: 'Centre', render: r => escapeHtml(r.centreName) },
        { label: 'Verified Date', render: r => escapeHtml(r.verifiedAt || r.createdAt) },
        { label: 'Status', render: r => statusBadge(r.status) }
      ]
    });

    // Profile
    document.getElementById('donor-profile-body').innerHTML = `
      <div style="display:flex;flex-direction:column;gap:12px;font-size:14px;">
        <div><strong>Name:</strong> ${escapeHtml(user.name)}</div>
        <div><strong>Email:</strong> ${escapeHtml(user.email)}</div>
        <div><strong>Role:</strong> ${escapeHtml(user.roleLabel)}</div>
        <div><strong>City:</strong> ${escapeHtml(user.city || 'Salem')}</div>
        <div><strong>Phone:</strong> ${escapeHtml(user.phone || '-')}</div>
      </div>
    `;

    window.BlanketRunApp.refreshIcons();
  }

  document.getElementById('donor-search')?.addEventListener('input', renderAll);

  document.getElementById('donor-submit-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const db = loadDB();
    const cmpId = document.getElementById('don-campaign').value;
    const itemType = document.getElementById('don-item').value;
    const quantity = parseInt(document.getElementById('don-qty').value, 10);
    const condition = document.getElementById('don-condition').value;
    const centreId = document.getElementById('don-centre').value;
    const notes = document.getElementById('don-notes').value.trim();

    if (!quantity || quantity <= 0) {
      toast('Invalid Quantity', 'Please enter at least 1 blanket.', 'danger');
      return;
    }

    const cmp = db.campaigns.find(c => c.id === cmpId);
    const ctr = db.centres.find(c => c.id === centreId);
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
      status: 'Pending Verification',
      createdAt: new Date().toISOString().slice(0, 10),
      verifiedAt: null,
      notes: notes || 'Submitted via Donor Portal (Demo).'
    });

    cmp.collectedBlankets += quantity;
    saveDB(db);
    logActivity(`${user.name} (Donor)`, `Submitted ${quantity} ${itemType} to ${ctr.city}`, 'Donation');
    e.target.reset();
    toast('Donation Submitted', `${newId} is now pending verification at ${ctr.city}.`);
    nav.activateSection('my-donations');
  });

  renderAll();
});
