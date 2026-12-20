/**
 * ============================================================================
 * BLANKET RUN - Dashboard Sidebar & Section Navigation
 * ============================================================================
 */

window.BlanketRunNav = (function () {
  function init({ user, navItems, onSectionChange, onResetDemo }) {
    const sidebarNav = document.getElementById('sidebar-nav');
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('sidebar-overlay');
    const toggleBtn = document.getElementById('sidebar-toggle-btn');
    const pageTitle = document.getElementById('topbar-title');
    const userAvatar = document.getElementById('user-avatar');
    const userName = document.getElementById('user-name');
    const userRole = document.getElementById('user-role');
    const logoutBtn = document.getElementById('logout-btn');
    const resetBtn = document.getElementById('reset-demo-btn');

    if (userAvatar) {
      const initials = user.name.split(' ').map(p => p[0]).join('').slice(0, 2).toUpperCase();
      userAvatar.textContent = initials;
    }
    if (userName) userName.textContent = user.name;
    if (userRole) userRole.textContent = user.roleLabel;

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
      window.BlanketRunApp.refreshIcons();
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

    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        window.BlanketRunApp.confirmDialog({
          title: 'Reset Demonstration Data',
          message: 'Restore all campaigns, donations, allocations, and deliveries back to the initial demo dataset?',
          confirmText: 'Reset Data',
          confirmClass: 'btn-royal',
          onConfirm: () => {
            window.BlanketRunApp.resetDemoDB();
            if (typeof onResetDemo === 'function') onResetDemo();
          }
        });
      });
    }

    const hashSection = window.location.hash.replace('#', '');
    const initial = navItems.some(n => n.id === hashSection) ? hashSection : navItems[0].id;
    activateSection(initial);

    return { activateSection };
  }

  return { init };
})();
