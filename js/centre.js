/**
 * ============================================================================
 * BLANKET RUN - Collection Centre Manager Dashboard Controller
 * ----------------------------------------------------------------------------
 * Strictly isolated to the logged-in manager's assigned centreId.
 * ============================================================================
 */

document.addEventListener('DOMContentLoaded', () => {
  const user = window.BlanketRunAuth.requireDashboardAuth('centre');
  if (!user) return;

  const { loadDB, saveDB, logActivity, generateId, escapeHtml, statusBadge, toast, confirmDialog, openModal, closeModal, renderPaginatedTable } = window.BlanketRunApp;

  const navItems = [
    { id: 'overview', label: 'Dashboard', icon: 'layout-dashboard' },
    { id: 'pending', label: 'Pending Donations', icon: 'clock' },
    { id: 'verify', label: 'Verify Donations', icon: 'check-circle-2' },
    { id: 'inventory', label: 'Inventory', icon: 'package' },
    { id: 'allocations-pickup', label: 'Allocations & Pickup', icon: 'truck' },
    { id: 'history', label: 'Inventory History', icon: 'history' },
    { id: 'profile', label: 'Profile', icon: 'user' }
  ];

  window.BlanketRunNav.init({
    user,
    navItems,
    onSectionChange: () => renderAll(),
    onUserUpdated: () => renderAll()
  });

  function getAssignedCentre(db) {
    if (!user.centreId) return null;
    return db.centres.find(c => c.id === user.centreId) || null;
  }

  function mapCentreDonationStatus(d) {
    if (d.status === 'Verified') return 'Collected';
    if (d.status === 'Rejected') return 'Rejected';
    return 'Collection Pending';
  }

  function renderAll() {
    const db = loadDB();
    const centre = getAssignedCentre(db);

    if (!centre) {
      document.getElementById('assigned-centre-heading').textContent = 'No Collection Centre Assigned';
      document.getElementById('centre-kpi-grid').innerHTML = '';
      return;
    }

    document.getElementById('assigned-centre-heading').textContent = centre.name;
    document.getElementById('centre-hub-label').textContent = centre.name;

    // Strictly centre-isolated records
    const centreDonations = db.donations.filter(d => d.centreId === centre.id);
    const pendingDonations = centreDonations.filter(d => d.status === 'Submitted' || d.status === 'Verified');
    const centreAllocations = db.allocations.filter(a => a.centreId === centre.id);
    const centreLogs = db.inventoryLogs.filter(l => l.centreId === centre.id);

    const occupiedCapacity = (centre.availableStock || 0) + (centre.reservedStock || 0);

    document.getElementById('centre-kpi-grid').innerHTML = `
      <div class="kpi-card">
        <div><div class="kpi-label">Current Available Stock</div><div class="kpi-value">${centre.availableStock || 0}</div><div class="kpi-meta">Fixed Capacity: ${centre.capacity}</div></div>
        <div class="kpi-icon royal"><i data-lucide="package"></i></div>
      </div>
      <div class="kpi-card">
        <div><div class="kpi-label">Collection Pending</div><div class="kpi-value">${centreDonations.filter(d => d.status === 'Submitted').length}</div><div class="kpi-meta">Awaiting intake check</div></div>
        <div class="kpi-icon orange"><i data-lucide="clock"></i></div>
      </div>
      <div class="kpi-card">
        <div><div class="kpi-label">Reserved Quantity</div><div class="kpi-value">${centre.reservedStock || 0}</div><div class="kpi-meta">Allocated for pickup</div></div>
        <div class="kpi-icon navy"><i data-lucide="git-branch"></i></div>
      </div>
      <div class="kpi-card">
        <div><div class="kpi-label">Occupied Capacity</div><div class="kpi-value">${occupiedCapacity}</div><div class="kpi-meta">Of ${centre.capacity} total capacity</div></div>
        <div class="kpi-icon success"><i data-lucide="layers"></i></div>
      </div>
    `;

    document.getElementById('centre-profile-card').innerHTML = `
      <div style="display:flex;flex-direction:column;gap:12px;font-size:14px;">
        <div><strong>Centre Name:</strong> ${escapeHtml(centre.name)}</div>
        <div><strong>Address:</strong> ${escapeHtml(centre.address)}</div>
        <div><strong>Operating Hours:</strong> ${escapeHtml(centre.hours || '-')}</div>
        <div><strong>Assigned Manager:</strong> ${escapeHtml(user.name)}</div>
        <div><strong>Phone:</strong> ${escapeHtml(centre.phone || '-')}</div>
        <div><strong>Status:</strong> ${statusBadge(centre.status)}</div>
      </div>
    `;

    window.BlanketRunCharts.renderCentreChart(centre);

    // Pending Donations (Collection Pending / Collected)
    renderPaginatedTable({
      containerId: 'table-centre-pending',
      rows: pendingDonations,
      emptyTitle: 'No pending or collected donations',
      emptyText: 'Incoming donor pledges assigned to your centre will appear here.',
      columns: [
        { label: 'Donation ID', render: r => `<code>${escapeHtml(r.id)}</code>` },
        { label: 'Donor Name', render: r => `<strong>${escapeHtml(r.donorName)}</strong>` },
        { label: 'Item Type', render: r => escapeHtml(r.itemType) },
        { label: 'Quantity', render: r => `${r.quantity}` },
        { label: 'Donation Date', render: r => escapeHtml(r.createdAt) },
        { label: 'Collection Details', render: r => escapeHtml(r.notes || 'Standard drop-off') },
        { label: 'Collection Status', render: r => statusBadge(mapCentreDonationStatus(r)) },
        {
          label: 'Action',
          render: r => r.status === 'Submitted'
            ? `<button class="btn btn-success btn-sm" data-approve-don="${r.id}">Collect</button>`
            : `<span class="text-muted" style="font-size:12px;">Collected</span>`
        }
      ]
    });

    // Verify Donations (Collection Pending / Collected / Rejected)
    renderPaginatedTable({
      containerId: 'table-centre-verify',
      rows: centreDonations,
      emptyTitle: 'No donations to verify',
      emptyText: 'Donations submitted to your centre will appear here for approval or rejection.',
      columns: [
        { label: 'Donation ID', render: r => `<code>${escapeHtml(r.id)}</code>` },
        { label: 'Donor Name', render: r => `<strong>${escapeHtml(r.donorName)}</strong>` },
        { label: 'Item & Qty', render: r => `${r.quantity} × ${escapeHtml(r.itemType)}` },
        { label: 'Date', render: r => escapeHtml(r.createdAt) },
        { label: 'Status', render: r => statusBadge(mapCentreDonationStatus(r)) },
        {
          label: 'Actions',
          render: r => r.status === 'Submitted'
            ? `<div class="flex gap-2">
                 <button class="btn btn-success btn-sm" data-approve-don="${r.id}">Approve &amp; Collect</button>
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

    // Inventory detail (Read-only automatic calculations, constant capacity)
    const pct = centre.capacity ? Math.min(100, Math.round((occupiedCapacity / centre.capacity) * 100)) : 0;
    document.getElementById('centre-inventory-detail').innerHTML = `
      <div class="grid-2 mb-6">
        <div class="card"><div class="card-body">
          <div class="text-muted" style="font-size:13px;">Total Capacity (Admin Configured)</div>
          <div style="font-size:26px;font-weight:800;color:var(--navy-900);margin-top:4px;">${centre.capacity}</div>
        </div></div>
        <div class="card"><div class="card-body">
          <div class="text-muted" style="font-size:13px;">Current Available Stock</div>
          <div style="font-size:26px;font-weight:800;color:var(--royal-600);margin-top:4px;">${centre.availableStock || 0}</div>
        </div></div>
        <div class="card"><div class="card-body">
          <div class="text-muted" style="font-size:13px;">Reserved Quantity (Allocated)</div>
          <div style="font-size:26px;font-weight:800;color:var(--orange-600);margin-top:4px;">${centre.reservedStock || 0}</div>
        </div></div>
        <div class="card"><div class="card-body">
          <div class="text-muted" style="font-size:13px;">Occupied Capacity</div>
          <div style="font-size:26px;font-weight:800;color:var(--success-600);margin-top:4px;">${occupiedCapacity} (${pct}%)</div>
        </div></div>
      </div>
      <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
    `;

    // Combined Allocations & Pickup
    const combinedRows = centreAllocations.map(a => {
      const del = db.deliveries.find(d => d.allocationId === a.id) || {};
      const shl = db.shelters.find(s => s.id === a.shelterId) || {};
      const req = db.requests.find(r => r.id === a.requestId) || {};
      return {
        ...a,
        deliveryId: del.id || '-',
        volunteerName: del.volunteerName || a.volunteerName || 'Unassigned',
        deliveryLocation: req.deliveryLocation || shl.address || del.shelterAddress || '-',
        deliveryStatus: del.status || 'Not Published',
        pickupConfirmed: Boolean(del.pickupConfirmed)
      };
    });

    renderPaginatedTable({
      containerId: 'table-centre-alloc-pickup',
      rows: combinedRows,
      emptyTitle: 'No allocations or pickups yet',
      emptyText: 'Allocations assigned from your centre by Admin will appear here for approval and pickup handover.',
      columns: [
        { label: 'Allocation ID', render: r => `<code>${escapeHtml(r.id)}</code>` },
        { label: 'Shelter & Location', render: r => `<strong>${escapeHtml(r.shelterName)}</strong><div class="text-muted" style="font-size:12px;">${escapeHtml(r.deliveryLocation)}</div>` },
        { label: 'Quantity', render: r => `${r.quantity} × ${escapeHtml(r.itemType || 'Blankets')}` },
        { label: 'Allocation Date', render: r => escapeHtml(r.createdAt) },
        { label: 'Volunteer', render: r => escapeHtml(r.volunteerName) },
        { label: 'Status', render: r => `${statusBadge(r.status)} ${r.deliveryId !== '-' ? statusBadge(r.deliveryStatus) : ''}` },
        {
          label: 'Actions',
          render: r => {
            if (r.status === 'Rejected') {
              return `<span class="text-danger" style="font-size:12px;">Rejected${r.rejectionReason ? ': ' + escapeHtml(r.rejectionReason) : ''}</span>`;
            }
            if (r.status === 'Awaiting Centre Confirmation') {
              return `
                <div class="flex gap-2 flex-wrap">
                  <button class="btn btn-success btn-sm" data-approve-alloc="${r.id}">Approve &amp; Prepare for Pickup</button>
                  <button class="btn btn-danger btn-sm" data-reject-alloc="${r.id}">Reject</button>
                </div>
              `;
            }
            if (r.handoverConfirmed || r.pickupConfirmed) {
              return `<span class="badge badge-success">Handover Confirmed</span>`;
            }
            if (r.deliveryStatus === 'CLAIMED') {
              return `<button class="btn btn-primary btn-sm" data-handover="${r.id}">Confirm Physical Handover</button>`;
            }
            return `<button class="btn btn-outline btn-sm" data-view-alloc="${r.id}">View Details</button>`;
          }
        }
      ]
    });

    document.querySelectorAll('[data-approve-alloc]').forEach(btn => {
      btn.addEventListener('click', () => {
        const allocId = btn.dataset.approveAlloc;
        try {
          const d = loadDB();
          const alloc = d.allocations.find(x => x.id === allocId && x.centreId === centre.id);
          const ctr = d.centres.find(c => c.id === centre.id);
          if (!alloc || !ctr) {
            toast('Approval Failed', 'Allocation or collection centre record not found.', 'danger');
            return;
          }
          if (alloc.status !== 'Awaiting Centre Confirmation') {
            toast('Already Processed', `Allocation ${alloc.id} is already ${alloc.status}.`, 'warning');
            return;
          }

          alloc.status = 'READY_FOR_PICKUP';
          alloc.pickupStatus = 'READY_FOR_PICKUP';
          alloc.centreApproved = true;
          alloc.approvedAt = new Date().toISOString();

          const shl = d.shelters.find(s => s.id === alloc.shelterId) || {};
          const req = d.requests.find(r => r.id === alloc.requestId) || {};
          const today = new Date().toISOString().slice(0, 10);
          const pickupAddress = ctr.address || '';
          const deliveryAddress = req.deliveryLocation || shl.address || '';
          const instructions = 'Confirm physical handover with collection centre manager on arrival.';

          let task = d.deliveries.find(del => del.allocationId === alloc.id);
          if (!task) {
            task = {
              id: generateId('TASK'),
              allocationId: alloc.id,
              requestId: alloc.requestId,
              centreId: ctr.id,
              centreName: ctr.name,
              centreAddress: pickupAddress,
              pickupAddress,
              centrePhone: ctr.phone || '',
              shelterId: alloc.shelterId,
              shelterName: alloc.shelterName,
              shelterAddress: deliveryAddress,
              deliveryAddress,
              shelterPhone: shl.phone || '',
              quantity: alloc.quantity,
              pickupInstructions: instructions,
              volunteerId: null,
              volunteerName: null,
              volunteerRequested: true,
              pickupConfirmed: false,
              receiptConfirmed: false,
              status: 'AVAILABLE',
              proofNotes: '',
              createdDate: today,
              updatedAt: new Date().toLocaleString('en-IN')
            };
            d.deliveries.unshift(task);
          } else if (!['DELIVERED', 'CANCELLED'].includes(String(task.status).toUpperCase())) {
            task.status = 'AVAILABLE';
            task.volunteerId = null;
            task.volunteerName = null;
            task.centreAddress = pickupAddress;
            task.pickupAddress = pickupAddress;
            task.shelterAddress = deliveryAddress;
            task.deliveryAddress = deliveryAddress;
            task.quantity = alloc.quantity;
            task.updatedAt = new Date().toLocaleString('en-IN');
          }

          saveDB(d);

          // Verify task & allocation persistence before showing success notification
          const verifiedDB = loadDB();
          const savedAlloc = verifiedDB.allocations.find(a => a.id === alloc.id);
          const savedTask = verifiedDB.deliveries.find(t => t.allocationId === alloc.id && t.status === 'AVAILABLE');
          if (!savedAlloc || savedAlloc.status !== 'READY_FOR_PICKUP' || !savedTask) {
            toast('Save Error', 'Failed to verify saved delivery task in localStorage.', 'danger');
            return;
          }

          logActivity(`${user.name} (${ctr.name})`, `Approved ${alloc.id} (READY_FOR_PICKUP); task ${savedTask.id} published as AVAILABLE`, 'Pickup');
          toast('Approved & Published', `${alloc.id} is READY FOR PICKUP and task ${savedTask.id} is now in Volunteer Available Tasks.`);
          renderAll();
        } catch (err) {
          console.error('Error approving allocation:', err);
          toast('Approval Error', 'An unexpected error occurred while approving the allocation.', 'danger');
        }
      });
    });

    document.querySelectorAll('[data-reject-alloc]').forEach(btn => {
      btn.addEventListener('click', () => {
        const allocId = btn.dataset.rejectAlloc;
        openModal({
          title: 'Reject Allocation',
          size: '460px',
          bodyHtml: `
            <div class="form-group">
              <label class="form-label" for="alloc-reject-reason">Rejection Reason *</label>
              <textarea class="form-control" id="alloc-reject-reason" rows="3" placeholder="Enter reason for rejecting this allocation"></textarea>
            </div>
          `,
          footerHtml: `<button class="btn btn-outline" id="m-cancel">Cancel</button><button class="btn btn-danger" id="m-reject-confirm">Reject Allocation</button>`
        });
        document.getElementById('m-cancel').onclick = closeModal;
        document.getElementById('m-reject-confirm').onclick = () => {
          const reason = document.getElementById('alloc-reject-reason').value.trim();
          if (!reason) return toast('Reason Required', 'Please enter a rejection reason.', 'danger');
          const d = loadDB();
          const alloc = d.allocations.find(x => x.id === allocId && x.centreId === centre.id);
          const ctr = d.centres.find(c => c.id === centre.id);
          const req = d.requests.find(r => r.id === (alloc ? alloc.requestId : ''));
          if (!alloc || !ctr) return;

          alloc.status = 'Rejected';
          alloc.pickupStatus = 'Rejected';
          alloc.rejectionReason = reason;
          ctr.reservedStock = Math.max(0, (ctr.reservedStock || 0) - alloc.quantity);
          ctr.availableStock = (ctr.availableStock || 0) + alloc.quantity;
          if (req) {
            req.quantityAllocated = Math.max(0, (req.quantityAllocated || 0) - alloc.quantity);
            req.status = req.quantityAllocated > 0 ? 'Partially Allocated' : 'Pending Approval';
          }
          d.inventoryLogs.unshift({
            id: generateId('INV'),
            centreId: ctr.id,
            centreName: ctr.name,
            type: 'Allocation Rejected (Released)',
            quantityChange: `+${alloc.quantity} avail / -${alloc.quantity} res`,
            reference: `${alloc.id} (${reason})`,
            date: new Date().toISOString().slice(0, 10)
          });

          saveDB(d);
          logActivity(`${user.name} (${ctr.name})`, `Rejected allocation ${alloc.id}: ${reason}`, 'Allocation');
          closeModal();
          toast('Allocation Rejected', `${alloc.id} rejected and reserved stock released.`, 'warning');
          renderAll();
        };
      });
    });

    document.querySelectorAll('[data-handover]').forEach(btn => {
      btn.addEventListener('click', () => {
        const allocId = btn.dataset.handover;
        confirmDialog({
          title: 'Confirm Physical Handover',
          message: 'Confirm that the assigned volunteer has physically picked up the allocated items? Reserved stock will be dispatched.',
          confirmText: 'Confirm Handover',
          confirmClass: 'btn-primary',
          onConfirm: () => {
            const d = loadDB();
            const alloc = d.allocations.find(x => x.id === allocId && x.centreId === centre.id);
            const ctr = d.centres.find(c => c.id === centre.id);
            const del = d.deliveries.find(x => x.allocationId === allocId);
            if (!alloc || !ctr || !del) return;
            if (alloc.handoverConfirmed || del.pickupConfirmed) {
              return toast('Already Handed Over', 'Physical handover has already been confirmed.', 'warning');
            }

            // Deduct reserved stock once at physical handover
            ctr.reservedStock = Math.max(0, (ctr.reservedStock || 0) - alloc.quantity);
            alloc.handoverConfirmed = true;
            alloc.pickupStatus = 'Picked Up';
            alloc.status = 'Dispatched';
            del.pickupConfirmed = true;
            del.status = 'PICKED_UP';
            del.updatedAt = new Date().toLocaleString('en-IN');

            d.inventoryLogs.unshift({
              id: generateId('INV'),
              centreId: ctr.id,
              centreName: ctr.name,
              type: 'Physical Handover (Dispatched)',
              quantityChange: `-${alloc.quantity} reserved`,
              reference: `${del.id} (${del.volunteerName})`,
              date: new Date().toISOString().slice(0, 10)
            });

            saveDB(d);
            logActivity(`${user.name} (${ctr.name})`, `Confirmed physical handover of ${del.id} to ${del.volunteerName}`, 'Pickup');
            toast('Handover Confirmed', `${del.id} marked as Picked Up.`);
            renderAll();
          }
        });
      });
    });

    document.querySelectorAll('[data-view-alloc]').forEach(btn => {
      btn.addEventListener('click', () => {
        const a = combinedRows.find(x => x.id === btn.dataset.viewAlloc);
        if (!a) return;
        openModal({
          title: `Allocation ${a.id}`,
          bodyHtml: `
            <div style="display:flex;flex-direction:column;gap:10px;font-size:14px;">
              <div><strong>Shelter:</strong> ${escapeHtml(a.shelterName)}</div>
              <div><strong>Delivery Location:</strong> ${escapeHtml(a.deliveryLocation)}</div>
              <div><strong>Quantity:</strong> ${a.quantity} × ${escapeHtml(a.itemType || 'Blankets')}</div>
              <div><strong>Volunteer:</strong> ${escapeHtml(a.volunteerName)}</div>
              <div><strong>Delivery Status:</strong> ${statusBadge(a.deliveryStatus)}</div>
            </div>
          `,
          footerHtml: `<button class="btn btn-outline" id="m-close-a">Close</button>`
        });
        document.getElementById('m-close-a').onclick = closeModal;
      });
    });

    // Inventory History
    renderPaginatedTable({
      containerId: 'table-centre-history',
      rows: centreLogs,
      emptyTitle: 'No inventory history yet',
      emptyText: 'Approved donations and physical handovers will appear here.',
      columns: [
        { label: 'Date', render: r => escapeHtml(r.date) },
        { label: 'Type', render: r => escapeHtml(r.type) },
        { label: 'Change', render: r => `<strong>${escapeHtml(r.quantityChange)}</strong>` },
        { label: 'Reference', render: r => escapeHtml(r.reference) }
      ]
    });

    // Profile
    document.getElementById('centre-manager-profile').innerHTML = `
      <div style="display:flex;flex-direction:column;gap:12px;font-size:14px;">
        <div><strong>Full Name:</strong> ${escapeHtml(user.name)}</div>
        <div><strong>Email:</strong> ${escapeHtml(user.email)}</div>
        <div><strong>Account Type:</strong> ${escapeHtml(user.roleLabel)}</div>
        <div><strong>Assigned Centre:</strong> ${escapeHtml(centre.name)}</div>
        <div><strong>Phone:</strong> ${escapeHtml(user.phone || '-')}</div>
      </div>
    `;

    window.BlanketRunApp.refreshIcons();
  }

  function handleVerify(donId, approve) {
    const db0 = loadDB();
    const centre = getAssignedCentre(db0);
    if (!centre) return;

    confirmDialog({
      title: approve ? 'Approve & Collect Donation' : 'Reject Donation',
      message: approve
        ? 'Confirm items have been collected and add them to your centre inventory?'
        : 'Mark this donation as Rejected? Inventory will not be modified.',
      confirmText: approve ? 'Approve & Collect' : 'Reject',
      confirmClass: approve ? 'btn-success' : 'btn-danger',
      onConfirm: () => {
        const db = loadDB();
        const don = db.donations.find(d => d.id === donId && d.centreId === centre.id);
        const ctr = db.centres.find(c => c.id === centre.id);
        if (!don || !ctr) return;
        if (don.status !== 'Submitted') {
          return toast('Already Processed', 'This donation has already been processed.', 'warning');
        }

        if (approve) {
          if (don.inventoryApplied) {
            return toast('Already Applied', 'Inventory was already updated for this donation.', 'warning');
          }
          const occupied = (ctr.availableStock || 0) + (ctr.reservedStock || 0);
          if (occupied + don.quantity > ctr.capacity) {
            return toast('Capacity Exceeded', `Cannot exceed fixed centre capacity (${ctr.capacity}).`, 'danger');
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
            type: 'Collected Donation',
            quantityChange: `+${don.quantity}`,
            reference: `${don.id} (${don.donorName})`,
            date: don.verifiedAt
          });
          logActivity(`${user.name} (${ctr.name})`, `Collected ${don.id} (+${don.quantity} items)`, 'Verification');
          toast('Donation Collected', `${don.quantity} items added to ${ctr.name} inventory.`);
        } else {
          don.status = 'Rejected';
          logActivity(`${user.name} (${ctr.name})`, `Rejected ${don.id}`, 'Verification');
          toast('Donation Rejected', `${don.id} marked as Rejected.`, 'warning');
        }
        saveDB(db);
        renderAll();
      }
    });
  }

  renderAll();
});
