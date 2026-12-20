/**
 * ============================================================================
 * BLANKET RUN - Volunteer Dashboard Controller
 * ============================================================================
 */

document.addEventListener('DOMContentLoaded', () => {
  const user = window.BlanketRunAuth.requireDashboardAuth('volunteer');
  if (!user) return;

  const { loadDB, saveDB, logActivity, escapeHtml, statusBadge, toast, openModal, closeModal, renderPaginatedTable } = window.BlanketRunApp;

  const navItems = [
    { id: 'overview', label: 'Overview', icon: 'layout-dashboard' },
    { id: 'available', label: 'Available Tasks', icon: 'compass' },
    { id: 'active', label: 'My Active Tasks', icon: 'truck' },
    { id: 'pickup', label: 'Pickup Details', icon: 'map-pin' },
    { id: 'tracking', label: 'Delivery Tracking', icon: 'navigation' },
    { id: 'completed', label: 'Completed Deliveries', icon: 'check-circle-2' },
    { id: 'profile', label: 'Profile', icon: 'user' }
  ];

  const nav = window.BlanketRunNav.init({
    user,
    navItems,
    onSectionChange: () => renderAll(),
    onResetDemo: () => renderAll()
  });

  document.getElementById('quick-browse-btn')?.addEventListener('click', () => nav.activateSection('available'));

  function renderAll() {
    const db = loadDB();
    const availableTasks = db.deliveries.filter(d => d.status === 'Available' && !d.volunteerId);
    const myTasks = db.deliveries.filter(d => d.volunteerId === user.id || d.volunteerName === user.name);
    const activeTasks = myTasks.filter(d => d.status !== 'Completed');
    const completedTasks = myTasks.filter(d => d.status === 'Completed');
    const deliveredQty = completedTasks.reduce((s, d) => s + d.quantity, 0);

    document.getElementById('vol-kpi-grid').innerHTML = `
      <div class="kpi-card">
        <div><div class="kpi-label">Available Tasks</div><div class="kpi-value">${availableTasks.length}</div><div class="kpi-meta">Ready to claim</div></div>
        <div class="kpi-icon orange"><i data-lucide="compass"></i></div>
      </div>
      <div class="kpi-card">
        <div><div class="kpi-label">My Active Runs</div><div class="kpi-value">${activeTasks.length}</div><div class="kpi-meta">In progress</div></div>
        <div class="kpi-icon royal"><i data-lucide="truck"></i></div>
      </div>
      <div class="kpi-card">
        <div><div class="kpi-label">Completed Runs</div><div class="kpi-value">${completedTasks.length}</div><div class="kpi-meta">Verified deliveries</div></div>
        <div class="kpi-icon success"><i data-lucide="check-circle-2"></i></div>
      </div>
      <div class="kpi-card">
        <div><div class="kpi-label">Blankets Delivered</div><div class="kpi-value">${deliveredQty}</div><div class="kpi-meta">Warmth delivered</div></div>
        <div class="kpi-icon navy"><i data-lucide="heart"></i></div>
      </div>
    `;

    document.getElementById('vol-overview-active').innerHTML = activeTasks.map(d => `
      <div style="border:1px solid var(--slate-200);border-radius:10px;padding:14px;margin-bottom:10px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
        <div>
          <strong>${escapeHtml(d.id)}</strong> — ${d.quantity} blankets
          <div class="text-muted" style="font-size:13px;">${escapeHtml(d.centreName)} → ${escapeHtml(d.shelterName)}</div>
        </div>
        ${statusBadge(d.status)}
      </div>
    `).join('') || '<p class="text-muted">No active runs. Browse Available Tasks to claim one.</p>';

    // Available Tasks
    renderPaginatedTable({
      containerId: 'table-vol-available',
      rows: availableTasks,
      emptyTitle: 'No open tasks right now',
      emptyText: 'All allocated deliveries have been claimed.',
      columns: [
        { label: 'Task ID', render: r => `<code>${escapeHtml(r.id)}</code>` },
        { label: 'Pickup Hub', render: r => escapeHtml(r.centreName) },
        { label: 'Destination', render: r => `<strong>${escapeHtml(r.shelterName)}</strong>` },
        { label: 'Qty', render: r => `${r.quantity} blankets` },
        {
          label: 'Action',
          render: r => `<button class="btn btn-primary btn-sm" data-claim-task="${r.id}">Claim Task</button>`
        }
      ]
    });

    document.querySelectorAll('[data-claim-task]').forEach(btn => {
      btn.addEventListener('click', () => {
        const d = loadDB();
        const task = d.deliveries.find(x => x.id === btn.dataset.claimTask);
        if (task) {
          task.volunteerId = user.id;
          task.volunteerName = user.name;
          task.status = 'Ready for Pickup';
          task.updatedAt = new Date().toLocaleString('en-IN');
          saveDB(d);
          logActivity(`${user.name} (Volunteer)`, `Claimed delivery ${task.id} (${task.quantity} blankets)`, 'Delivery');
          toast('Task Claimed', `You claimed ${task.id}. Proceed to ${task.centreName} for pickup.`);
          renderAll();
        }
      });
    });

    // My Active Tasks
    renderPaginatedTable({
      containerId: 'table-vol-active',
      rows: activeTasks,
      emptyTitle: 'No active tasks',
      emptyText: 'Claim a delivery task from Available Tasks.',
      columns: [
        { label: 'Task ID', render: r => `<code>${escapeHtml(r.id)}</code>` },
        { label: 'Route', render: r => `${escapeHtml(r.centreName)} → <strong>${escapeHtml(r.shelterName)}</strong>` },
        { label: 'Qty', render: r => `${r.quantity} blankets` },
        { label: 'Status', render: r => statusBadge(r.status) },
        {
          label: 'Update',
          render: r => `
            <div class="flex gap-2 flex-wrap">
              ${r.status === 'Ready for Pickup' ? `<button class="btn btn-royal btn-sm" data-transit="${r.id}">Start Transit</button>` : ''}
              <button class="btn btn-success btn-sm" data-complete="${r.id}">Mark Completed</button>
            </div>
          `
        }
      ]
    });

    document.querySelectorAll('[data-transit]').forEach(btn => {
      btn.addEventListener('click', () => {
        const d = loadDB();
        const task = d.deliveries.find(x => x.id === btn.dataset.transit);
        if (task) {
          task.status = 'In Transit';
          task.pickupConfirmed = true;
          task.updatedAt = new Date().toLocaleString('en-IN');
          saveDB(d);
          logActivity(`${user.name} (Volunteer)`, `Started transit for ${task.id}`, 'Delivery');
          toast('Status Updated', `${task.id} is now In Transit.`);
          renderAll();
        }
      });
    });

    document.querySelectorAll('[data-complete]').forEach(btn => {
      btn.addEventListener('click', () => {
        const delId = btn.dataset.complete;
        openModal({
          title: 'Complete Delivery & Submit Proof',
          bodyHtml: `
            <div class="form-group mb-3">
              <label class="form-label" for="proof-notes">Delivery Proof Details *</label>
              <textarea class="form-control" id="proof-notes" rows="3" placeholder="e.g. Handed over 20 blankets to Lakshmi Narayanan at Hope Shelter reception."></textarea>
            </div>
          `,
          footerHtml: `<button class="btn btn-outline" id="m-cancel">Cancel</button><button class="btn btn-success" id="m-save">Complete Delivery</button>`
        });
        document.getElementById('m-cancel').onclick = closeModal;
        document.getElementById('m-save').onclick = () => {
          const proof = document.getElementById('proof-notes').value.trim();
          if (!proof) return toast('Proof Required', 'Please enter delivery proof details.', 'danger');
          const d = loadDB();
          const task = d.deliveries.find(x => x.id === delId);
          if (task) {
            task.status = 'Completed';
            task.proofNotes = proof;
            task.updatedAt = new Date().toLocaleString('en-IN');
            const req = d.requests.find(r => r.id === task.requestId);
            if (req) {
              req.quantityReceived += task.quantity;
              if (req.quantityReceived >= req.quantityRequested) req.status = 'Fulfilled';
            }
            saveDB(d);
            logActivity(`${user.name} (Volunteer)`, `Completed delivery ${task.id}: ${proof}`, 'Delivery');
            closeModal();
            toast('Delivery Completed', `Thank you! ${task.id} marked as completed.`);
            renderAll();
          }
        };
      });
    });

    // Pickup Details
    document.getElementById('vol-pickup-cards').innerHTML = activeTasks.map(d => {
      const ctr = db.centres.find(c => c.id === d.centreId);
      return `
        <div style="border:1px solid var(--slate-200);border-radius:12px;padding:18px;margin-bottom:14px;">
          <div class="flex justify-between items-center mb-3">
            <strong>${escapeHtml(d.id)} • ${d.quantity} Blankets</strong>
            ${statusBadge(d.status)}
          </div>
          <div class="grid-2" style="font-size:13.5px;">
            <div><strong>Pickup From:</strong> ${escapeHtml(d.centreName)}<br><span class="text-muted">${escapeHtml(ctr ? ctr.address : '')}</span></div>
            <div><strong>Deliver To:</strong> ${escapeHtml(d.shelterName)}<br><span class="text-muted">${escapeHtml(d.shelterAddress)}</span></div>
          </div>
        </div>
      `;
    }).join('') || '<p class="text-muted">No active pickup details.</p>';

    // Tracking
    document.getElementById('vol-tracking-list').innerHTML = myTasks.map(d => {
      const step = d.status === 'Ready for Pickup' ? 1 : (d.status === 'In Transit' ? 2 : 3);
      return `
        <div style="border:1px solid var(--slate-200);border-radius:12px;padding:18px;margin-bottom:14px;">
          <div class="flex justify-between items-center">
            <strong>${escapeHtml(d.id)} (${escapeHtml(d.shelterName)})</strong>
            ${statusBadge(d.status)}
          </div>
          <div class="tracking-steps">
            <div class="tracking-step done"><div class="tracking-dot">1</div><div class="tracking-label">Claimed</div></div>
            <div class="tracking-step ${step >= 2 ? 'done' : 'current'}"><div class="tracking-dot">2</div><div class="tracking-label">In Transit</div></div>
            <div class="tracking-step ${step >= 3 ? 'done' : (step === 2 ? 'current' : '')}"><div class="tracking-dot">3</div><div class="tracking-label">Completed</div></div>
          </div>
        </div>
      `;
    }).join('') || '<p class="text-muted">No deliveries tracked yet.</p>';

    // Completed
    renderPaginatedTable({
      containerId: 'table-vol-completed',
      rows: completedTasks,
      columns: [
        { label: 'Task ID', render: r => `<code>${escapeHtml(r.id)}</code>` },
        { label: 'Route', render: r => `${escapeHtml(r.centreName)} → ${escapeHtml(r.shelterName)}` },
        { label: 'Qty', render: r => `<strong>${r.quantity}</strong>` },
        { label: 'Proof Notes', render: r => escapeHtml(r.proofNotes || '-') },
        { label: 'Updated', render: r => escapeHtml(r.updatedAt) }
      ]
    });

    // Profile
    document.getElementById('vol-profile-body').innerHTML = `
      <div style="display:flex;flex-direction:column;gap:12px;font-size:14px;">
        <div><strong>Name:</strong> ${escapeHtml(user.name)}</div>
        <div><strong>Email:</strong> ${escapeHtml(user.email)}</div>
        <div><strong>Role:</strong> ${escapeHtml(user.roleLabel)}</div>
        <div><strong>City:</strong> ${escapeHtml(user.city || 'Salem')}</div>
        <div><strong>Vehicle:</strong> ${escapeHtml(user.vehicle || 'Standard Van')}</div>
      </div>
    `;

    window.BlanketRunApp.refreshIcons();
  }

  renderAll();
});
