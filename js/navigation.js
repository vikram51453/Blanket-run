/**
 * ============================================================================
 * BLANKET RUN - Dashboard Sidebar, Section Navigation & Account Profile Menu
 * ============================================================================
 */

window.BlanketRunNav = (function () {
  function init({ user, navItems, onSectionChange, onUserUpdated }) {
    const sidebarNav = document.getElementById('sidebar-nav');
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('sidebar-overlay');
    const toggleBtn = document.getElementById('sidebar-toggle-btn');
    const pageTitle = document.getElementById('topbar-title');
    const logoutBtn = document.getElementById('logout-btn');

    const { loadDB, saveDB, escapeHtml, statusBadge, openModal, closeModal, toast, refreshIcons } = window.BlanketRunApp;

    function getUserAssociation(u) {
      const db = loadDB();
      if (u.role === 'centre' && u.centreId) {
        const ctr = db.centres.find(c => c.id === u.centreId);
        return ctr ? ctr.name : 'Assigned Collection Centre';
      }
      if (u.role === 'shelter' && u.shelterId) {
        const shl = db.shelters.find(s => s.id === u.shelterId);
        return shl ? shl.name : 'Assigned Shelter';
      }
      return null;
    }

    function renderAccountMenu(currentUser) {
      const userChip = document.getElementById('user-chip-trigger');
      if (!userChip) return;

      const initials = currentUser.name.split(' ').map(p => p[0]).join('').slice(0, 2).toUpperCase();
      const assoc = getUserAssociation(currentUser);

      const avatarEl = document.getElementById('user-avatar');
      const nameEl = document.getElementById('user-name');
      const roleEl = document.getElementById('user-role');
      if (avatarEl) avatarEl.textContent = initials;
      if (nameEl) nameEl.textContent = currentUser.name;
      if (roleEl) roleEl.textContent = currentUser.roleLabel;

      let dropdown = document.getElementById('account-dropdown-menu');
      if (!dropdown) {
        dropdown = document.createElement('div');
        dropdown.id = 'account-dropdown-menu';
        dropdown.className = 'account-dropdown';
        dropdown.setAttribute('role', 'menu');
        userChip.parentElement.style.position = 'relative';
        userChip.parentElement.appendChild(dropdown);
      }

      dropdown.innerHTML = `
        <div class="account-dropdown-header">
          <div class="user-avatar" style="width:40px;height:40px;font-size:14px;">${escapeHtml(initials)}</div>
          <div style="min-width:0;flex:1;">
            <div style="font-weight:700;font-size:14px;color:var(--navy-900);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(currentUser.name)}</div>
            <div style="font-size:12px;color:var(--slate-500);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(currentUser.email)}</div>
          </div>
        </div>
        <div class="account-dropdown-meta">
          <div class="flex justify-between items-center">
            <span class="text-muted">Account Type</span>
            <strong>${escapeHtml(currentUser.roleLabel)}</strong>
          </div>
          <div class="flex justify-between items-center">
            <span class="text-muted">Status</span>
            ${statusBadge(currentUser.status)}
          </div>
          ${assoc ? `
          <div class="flex justify-between items-center" style="gap:8px;">
            <span class="text-muted">Assigned</span>
            <strong style="text-align:right;font-size:12px;">${escapeHtml(assoc)}</strong>
          </div>` : ''}
        </div>
        <div class="account-dropdown-actions">
          <button type="button" class="account-menu-item" id="acct-view-profile">
            <i data-lucide="user"></i>
            <span>View Profile</span>
          </button>
          <button type="button" class="account-menu-item" id="acct-settings">
            <i data-lucide="settings"></i>
            <span>Account Settings</span>
          </button>
          <button type="button" class="account-menu-item danger" id="acct-logout">
            <i data-lucide="log-out"></i>
            <span>Logout</span>
          </button>
        </div>
      `;

      const closeDropdown = () => dropdown.classList.remove('open');

      userChip.onclick = (e) => {
        e.stopPropagation();
        dropdown.classList.toggle('open');
      };

      document.addEventListener('click', (e) => {
        if (!dropdown.contains(e.target) && !userChip.contains(e.target)) {
          closeDropdown();
        }
      });

      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') closeDropdown();
      });

      dropdown.querySelector('#acct-view-profile').onclick = () => {
        closeDropdown();
        const hasProfileSec = navItems.some(n => n.id === 'profile');
        if (hasProfileSec) {
          activateSection('profile');
        } else {
          openModal({
            title: 'Account Profile',
            size: '440px',
            bodyHtml: `
              <div style="display:flex;flex-direction:column;gap:12px;font-size:14px;">
                <div><strong>Full Name:</strong> ${escapeHtml(currentUser.name)}</div>
                <div><strong>Email:</strong> ${escapeHtml(currentUser.email)}</div>
                <div><strong>Account Type:</strong> ${escapeHtml(currentUser.roleLabel)}</div>
                <div><strong>Status:</strong> ${statusBadge(currentUser.status)}</div>
                <div><strong>City:</strong> ${escapeHtml(currentUser.city || 'Not set')}</div>
                <div><strong>Phone:</strong> ${escapeHtml(currentUser.phone || 'Not set')}</div>
                ${assoc ? `<div><strong>Association:</strong> ${escapeHtml(assoc)}</div>` : ''}
              </div>
            `,
            footerHtml: `<button class="btn btn-outline" id="close-prof-m">Close</button>`
          });
          document.getElementById('close-prof-m').onclick = closeModal;
        }
      };

      dropdown.querySelector('#acct-settings').onclick = () => {
        closeDropdown();
        openModal({
          title: 'Account Settings',
          size: '460px',
          bodyHtml: `
            <div class="form-group mb-3">
              <label class="form-label" for="set-name">Full Name</label>
              <input class="form-control" id="set-name" value="${escapeHtml(currentUser.name)}" required />
            </div>
            <div class="form-group mb-3">
              <label class="form-label" for="set-phone">Phone Number</label>
              <input class="form-control" id="set-phone" value="${escapeHtml(currentUser.phone || '')}" placeholder="Enter phone number" />
            </div>
            <div class="form-group">
              <label class="form-label" for="set-city">City / District</label>
              <input class="form-control" id="set-city" value="${escapeHtml(currentUser.city || '')}" placeholder="Enter city or district" />
            </div>
          `,
          footerHtml: `<button class="btn btn-outline" id="set-cancel">Cancel</button><button class="btn btn-primary" id="set-save">Save Changes</button>`
        });
        document.getElementById('set-cancel').onclick = closeModal;
        document.getElementById('set-save').onclick = () => {
          const newName = document.getElementById('set-name').value.trim();
          const newPhone = document.getElementById('set-phone').value.trim();
          const newCity = document.getElementById('set-city').value.trim();
          if (!newName) return toast('Validation Error', 'Full name cannot be empty.', 'danger');
          const db = loadDB();
          const u = db.users.find(x => x.id === currentUser.id);
          if (u) {
            u.name = newName;
            u.phone = newPhone;
            u.city = newCity;
            saveDB(db);
            window.BlanketRunAuth.setSession(u);
            renderAccountMenu(u);
            if (typeof onUserUpdated === 'function') onUserUpdated(u);
            closeModal();
            toast('Settings Saved', 'Your profile details have been updated.');
          }
        };
      };

      dropdown.querySelector('#acct-logout').onclick = () => {
        window.BlanketRunAuth.logout(true);
      };

      refreshIcons();
    }

    if (sidebarNav) {
      sidebarNav.innerHTML = navItems.map((item, idx) => `
        <button class="sidebar-link ${idx === 0 ? 'active' : ''}" data-section="${item.id}">
          <i data-lucide="${item.icon}"></i>
          <span>${item.label}</span>
        </button>
      `).join('');
    }

    function activateSection(sectionId) {
      document.querySelectorAll('.dashboard-section').forEach(sec => {
        sec.classList.toggle('hidden', sec.id !== `section-${sectionId}`);
      });
      document.querySelectorAll('.sidebar-link').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.section === sectionId);
      });
      const current = navItems.find(n => n.id === sectionId);
      if (pageTitle && current) pageTitle.textContent = current.label;
      if (sidebar) sidebar.classList.remove('open');
      if (overlay) overlay.classList.remove('open');
      if (typeof onSectionChange === 'function') onSectionChange(sectionId);
      refreshIcons();
    }

    if (sidebarNav) {
      sidebarNav.querySelectorAll('.sidebar-link').forEach(btn => {
        btn.addEventListener('click', () => activateSection(btn.dataset.section));
      });
    }

    if (toggleBtn && sidebar && overlay) {
      toggleBtn.addEventListener('click', () => {
        sidebar.classList.toggle('open');
        overlay.classList.toggle('open');
      });
      overlay.addEventListener('click', () => {
        sidebar.classList.remove('open');
        overlay.classList.remove('open');
      });
    }

    if (logoutBtn) {
      logoutBtn.addEventListener('click', () => window.BlanketRunAuth.logout(true));
    }

    renderAccountMenu(user);

    const hashSection = window.location.hash.replace('#', '');
    const initial = navItems.some(n => n.id === hashSection) ? hashSection : navItems[0].id;
    activateSection(initial);

    // Cross-tab synchronization when localStorage changes in another tab
    window.addEventListener('storage', (e) => {
      if (e.key === window.BlanketRunMockData.STORAGE_KEY) {
        const activeBtn = document.querySelector('.sidebar-link.active');
        const activeId = activeBtn ? activeBtn.dataset.section : initial;
        if (typeof onSectionChange === 'function') onSectionChange(activeId);
      }
    });

    return { activateSection, renderAccountMenu };
  }

  return { init };
})();
