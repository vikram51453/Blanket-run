/**
 * ============================================================================
 * BLANKET RUN - Volunteer Dashboard Controller
 * ----------------------------------------------------------------------------
 * Lifecycle: AVAILABLE -> CLAIMED -> PICKED_UP -> IN_TRANSIT -> DELIVERED
 * ============================================================================
 */

document.addEventListener('DOMContentLoaded', () => {
  const user = window.BlanketRunAuth.requireDashboardAuth('volunteer');
  if (!user) return;

  const { loadDB, saveDB, logActivity, escapeHtml, statusBadge, toast, openModal, closeModal, renderPaginatedTable } = window.BlanketRunApp;

  const navItems = [
    { id: 'available', label: 'Available Tasks', icon: 'compass' },
    { id: 'active', label: 'My Active Tasks', icon: 'truck' },
    { id: 'completed', label: 'Completed Deliveries', icon: 'check-circle-2' },
    { id: 'profile', label: 'Profile', icon: 'user' }
  ];

  const nav = window.BlanketRunNav.init({
    user,
    navItems,
    onSectionChange: () => renderAll(),
    onUserUpdated: () => renderAll()
  });

  function getAvailableTasks(db) {
    return (db.deliveries || []).filter(d => {
      const taskStatus = String(d.status || '').toUpperCase();
      if (taskStatus !== 'AVAILABLE') return false;
      if (d.volunteerId) return false;
      if (['CANCELLED', 'DELIVERED', 'COMPLETED'].includes(taskStatus)) return false;

      const alloc = (db.allocations || []).find(a => a.id === d.allocationId);
      if (!alloc) return false;
      const allocStatus = String(alloc.status || '').toUpperCase();
      const isApproved = alloc.centreApproved === true || ['READY_FOR_PICKUP', 'READY FOR PICKUP'].includes(allocStatus);
      return isApproved;
    });
  }

  function renderAll() {
    const db = loadDB();
    const availableTasks = getAvailableTasks(db);
    const myTasks = (db.deliveries || []).filter(d => d.volunteerId === user.id);
    const activeTasks = myTasks.filter(d => ['CLAIMED', 'PICKED_UP', 'IN_TRANSIT'].includes(String(d.status || '').toUpperCase()));
    const completedTasks = myTasks.filter(d => String(d.status || '').toUpperCase() === 'DELIVERED');

    // Available Tasks (Published automatically when Collection Centre approves allocation)
    const availableContainer = document.getElementById('table-vol-available');
    if (availableTasks.length === 0) {
      availableContainer.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon"><i data-lucide="compass"></i></div>
          <h4>No available tasks right now</h4>
          <p>Delivery tasks appear here automatically once a collection centre approves an allocation for pickup.</p>
        </div>
      `;
    } else {
      availableContainer.innerHTML = availableTasks.map(t => {
        const ctr = db.centres.find(c => c.id === t.centreId) || {};
        const shl = db.shelters.find(s => s.id === t.shelterId) || {};
        return `
          <div style="border:1px solid var(--slate-200);border-radius:12px;padding:18px;margin-bottom:14px;background:var(--white);">
            <div class="flex justify-between items-center flex-wrap gap-2 mb-3">
              <div>
                <code>${escapeHtml(t.id)}</code>
                <span class="text-muted" style="font-size:12.5px;margin-left:8px;">Allocation: <code>${escapeHtml(t.allocationId)}</code></span>
              </div>
              <div class="flex items-center gap-2">
                ${statusBadge(t.status)}
                <button class="btn btn-primary btn-sm" data-claim-task="${t.id}">Accept Delivery Task</button>
              </div>
            </div>
            <div class="grid-2" style="font-size:13.5px;background:var(--slate-50);padding:12px 14px;border-radius:8px;">
              <div>
                <div><strong>Collection Centre:</strong> ${escapeHtml(t.centreName)}</div>
                <div><strong>Pickup Address:</strong> ${escapeHtml(t.centreAddress || ctr.address || '-')}</div>
                <div><strong>Hub Contact:</strong> ${escapeHtml(t.centrePhone || ctr.phone || '-')}</div>
                <div><strong>Pickup Instructions:</strong> ${escapeHtml(t.pickupInstructions || 'Confirm handover with centre manager.')}</div>
              </div>
              <div>
                <div><strong>Shelter Name:</strong> ${escapeHtml(t.shelterName)}</div>
                <div><strong>Delivery Address:</strong> ${escapeHtml(t.shelterAddress || shl.address || '-')}</div>
                <div><strong>Shelter Contact:</strong> ${escapeHtml(t.shelterPhone || shl.phone || '-')}</div>
                <div><strong>Quantity:</strong> <strong>${t.quantity} items</strong></div>
              </div>
            </div>
          </div>
        `;
      }).join('');
    }

    document.querySelectorAll('[data-claim-task]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (user.status !== 'Active') {
          toast('Account Inactive', 'Only active volunteers can accept delivery tasks.', 'danger');
          return;
        }
        const d = loadDB();
        const task = d.deliveries.find(x => x.id === btn.dataset.claimTask);
        if (!task || String(task.status || '').toUpperCase() !== 'AVAILABLE' || task.volunteerId) {
          toast('Unavailable', 'This task has already been claimed by another volunteer.', 'warning');
          renderAll();
          return;
        }
        task.volunteerId = user.id;
        task.volunteerName = user.name;
        task.status = 'CLAIMED';
        task.updatedAt = new Date().toLocaleString('en-IN');

        const alloc = d.allocations.find(a => a.id === task.allocationId);
        if (alloc) {
          alloc.volunteerId = user.id;
          alloc.volunteerName = user.name;
        }

        saveDB(d);
        logActivity(`${user.name} (Volunteer)`, `Accepted delivery task ${task.id} (${task.quantity} items)`, 'Delivery');
        toast('Task Accepted', `You accepted ${task.id}. View pickup details in My Active Tasks.`);
        nav.activateSection('active');
      });
    });

    // Combined My Active Tasks + Pickup Details
    const activeContainer = document.getElementById('vol-active-list');
    if (activeTasks.length === 0) {
      activeContainer.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon"><i data-lucide="truck"></i></div>
          <h4>No active tasks</h4>
          <p>Claim an open delivery opportunity from Available Tasks to get started.</p>
        </div>
      `;
    } else {
      activeContainer.innerHTML = activeTasks.map(t => {
        const ctr = db.centres.find(c => c.id === t.centreId) || {};
        const shl = db.shelters.find(s => s.id === t.shelterId) || {};
        const pickupAddr = t.centreAddress || ctr.address || '-';
        const pickupContact = t.centrePhone || ctr.phone || 'Contact hub manager';
        const deliveryLoc = t.shelterAddress || shl.address || '-';
        const shelterContact = t.shelterPhone || shl.phone || 'Contact shelter coordinator';

        let actionHtml = '';
        if (t.status === 'CLAIMED') {
          actionHtml = `<button class="btn btn-royal btn-sm" data-status-step="${t.id}" data-next="PICKED_UP">Confirm Pickup</button>`;
        } else if (t.status === 'PICKED_UP') {
          actionHtml = `<button class="btn btn-royal btn-sm" data-status-step="${t.id}" data-next="IN_TRANSIT">Mark In Transit</button>`;
        } else if (t.status === 'IN_TRANSIT') {
          actionHtml = `<button class="btn btn-success btn-sm" data-complete="${t.id}">Mark Delivered</button>`;
        }

        return `
          <div style="border:1px solid var(--slate-200);border-radius:12px;padding:20px;margin-bottom:16px;background:var(--white);">
            <div class="flex justify-between items-center flex-wrap gap-2 mb-4">
              <div>
                <code style="font-weight:700;">${escapeHtml(t.id)}</code>
                <span style="margin-left:8px;font-weight:700;font-size:15px;">${escapeHtml(t.shelterName)}</span>
                <span class="text-muted" style="margin-left:8px;font-size:13px;">• ${t.quantity} items</span>
              </div>
              <div class="flex items-center gap-2">
                ${statusBadge(t.status)}
                ${actionHtml}
              </div>
            </div>

            <div class="grid-2" style="font-size:13.5px;background:var(--slate-50);padding:14px;border-radius:10px;">
              <div>
                <div style="font-weight:700;color:var(--navy-900);margin-bottom:4px;">Pickup Information</div>
                <div><strong>Collection Centre:</strong> ${escapeHtml(t.centreName)}</div>
                <div><strong>Pickup Address:</strong> ${escapeHtml(pickupAddr)}</div>
                <div><strong>Hub Contact:</strong> ${escapeHtml(pickupContact)}</div>
                <div><strong>Instructions:</strong> Confirm physical handover with the centre manager on arrival.</div>
              </div>
              <div>
                <div style="font-weight:700;color:var(--navy-900);margin-bottom:4px;">Delivery Destination</div>
                <div><strong>Shelter:</strong> ${escapeHtml(t.shelterName)}</div>
                <div><strong>Delivery Location:</strong> ${escapeHtml(deliveryLoc)}</div>
                <div><strong>Shelter Contact:</strong> ${escapeHtml(shelterContact)}</div>
                <div><strong>Last Updated:</strong> ${escapeHtml(t.updatedAt || '-')}</div>
              </div>
            </div>
          </div>
        `;
      }).join('');
    }

    document.querySelectorAll('[data-status-step]').forEach(btn => {
      btn.addEventListener('click', () => {
        const taskId = btn.dataset.statusStep;
        const nextStatus = btn.dataset.next;
        const d = loadDB();
        const task = d.deliveries.find(x => x.id === taskId && x.volunteerId === user.id);
        if (!task) return;

        // If moving to PICKED_UP and centre hasn't deducted reserved stock yet, deduct once
        if (nextStatus === 'PICKED_UP' && !task.pickupConfirmed) {
          const ctr = d.centres.find(c => c.id === task.centreId);
          const alloc = d.allocations.find(a => a.id === task.allocationId);
          if (ctr) ctr.reservedStock = Math.max(0, (ctr.reservedStock || 0) - task.quantity);
          if (alloc) {
            alloc.handoverConfirmed = true;
            alloc.pickupStatus = 'Picked Up';
          }
          task.pickupConfirmed = true;
        }

        task.status = nextStatus;
        task.updatedAt = new Date().toLocaleString('en-IN');
        saveDB(d);
        logActivity(`${user.name} (Volunteer)`, `Updated ${task.id} status to ${nextStatus}`, 'Delivery');
        toast('Status Updated', `${task.id} is now ${nextStatus.replace(/_/g, ' ')}.`);
        renderAll();
      });
    });

    document.querySelectorAll('[data-complete]').forEach(btn => {
      btn.addEventListener('click', () => {
        const delId = btn.dataset.complete;
        openModal({
          title: 'Mark Delivery Completed',
          bodyHtml: `
            <div class="form-group">
              <label class="form-label" for="proof-notes">Delivery Proof Details *</label>
              <textarea class="form-control" id="proof-notes" rows="3" placeholder="Enter recipient name and delivery confirmation notes"></textarea>
            </div>
          `,
          footerHtml: `<button class="btn btn-outline" id="m-cancel">Cancel</button><button class="btn btn-success" id="m-save">Confirm Delivery</button>`
        });
        document.getElementById('m-cancel').onclick = closeModal;
        document.getElementById('m-save').onclick = () => {
          const proof = document.getElementById('proof-notes').value.trim();
          if (!proof) return toast('Proof Required', 'Please enter delivery proof details.', 'danger');
          const d = loadDB();
          const task = d.deliveries.find(x => x.id === delId && x.volunteerId === user.id);
          if (task) {
            // Note: Inventory was already deducted at pickup; do NOT deduct again on delivery!
            task.status = 'DELIVERED';
            task.proofNotes = proof;
            task.updatedAt = new Date().toLocaleString('en-IN');
            saveDB(d);
            logActivity(`${user.name} (Volunteer)`, `Delivered ${task.id}: ${proof}`, 'Delivery');
            closeModal();
            toast('Delivery Completed', `${task.id} marked as DELIVERED.`);
            renderAll();
          }
        };
      });
    });

    // Completed Deliveries
    renderPaginatedTable({
      containerId: 'table-vol-completed',
      rows: completedTasks,
      emptyTitle: 'No completed deliveries yet',
      emptyText: 'Completed runs will appear here.',
      columns: [
        { label: 'Task ID', render: r => `<code>${escapeHtml(r.id)}</code>` },
        { label: 'Route', render: r => `${escapeHtml(r.centreName)} → ${escapeHtml(r.shelterName)}` },
        { label: 'Qty', render: r => `<strong>${r.quantity}</strong>` },
        { label: 'Proof Notes', render: r => escapeHtml(r.proofNotes || '-') },
        { label: 'Status', render: r => statusBadge(r.status) }
      ]
    });

    // Profile
    document.getElementById('vol-profile-body').innerHTML = `
      <div style="display:flex;flex-direction:column;gap:12px;font-size:14px;">
        <div><strong>Name:</strong> ${escapeHtml(user.name)}</div>
        <div><strong>Email:</strong> ${escapeHtml(user.email)}</div>
        <div><strong>Account Type:</strong> ${escapeHtml(user.roleLabel)}</div>
        <div><strong>City / District:</strong> ${escapeHtml(user.city || '-')}</div>
        <div><strong>Vehicle:</strong> ${escapeHtml(user.vehicle || 'Standard')}</div>
      </div>
    `;

    window.BlanketRunApp.refreshIcons();
  }

  renderAll();
});
