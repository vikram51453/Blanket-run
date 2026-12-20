/**
 * ============================================================================
 * BLANKET RUN - Demo Authentication & Role-Based Routing
 * ----------------------------------------------------------------------------
 * Clearly labelled frontend-only mock authentication using localStorage.
 * ============================================================================
 */

window.BlanketRunAuth = (function () {
  const SESSION_KEY = 'blanket_run_demo_session_v1';

  const ROLE_ROUTES = {
    admin: 'dashboards/admin.html',
    donor: 'dashboards/donor.html',
    centre: 'dashboards/centre.html',
    shelter: 'dashboards/shelter.html',
    volunteer: 'dashboards/volunteer.html'
  };

  function getCurrentUser() {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function setSession(user) {
    localStorage.setItem(SESSION_KEY, JSON.stringify(user));
  }

  function login(email, password) {
    const db = window.BlanketRunApp.loadDB();
    const normalized = String(email || '').trim().toLowerCase();
    const user = db.users.find(u => u.email.toLowerCase() === normalized);
    if (!user) {
      return { ok: false, error: 'No demo account found with that email address.' };
    }
    if (user.password !== password) {
      return { ok: false, error: 'Incorrect password. For demo accounts, use "demo".' };
    }
    setSession(user);
    return { ok: true, user, redirect: ROLE_ROUTES[user.role] };
  }

  function quickDemoLogin(role) {
    const db = window.BlanketRunApp.loadDB();
    const user = db.users.find(u => u.role === role);
    if (!user) return { ok: false, error: 'Demo account unavailable.' };
    setSession(user);
    return { ok: true, user, redirect: ROLE_ROUTES[user.role] };
  }

  function register({ name, email, password, role, city, phone }) {
    const db = window.BlanketRunApp.loadDB();
    const normalized = String(email || '').trim().toLowerCase();
    if (db.users.some(u => u.email.toLowerCase() === normalized)) {
      return { ok: false, error: 'An account with this email already exists.' };
    }

    const roleLabels = {
      donor: 'Donor',
      volunteer: 'Volunteer',
      shelter: 'Shelter Coordinator',
      centre: 'Collection Centre Manager'
    };

    const newUser = {
      id: window.BlanketRunApp.generateId('USR'),
      name: name.trim(),
      email: normalized,
      password,
      role,
      roleLabel: roleLabels[role] || 'Donor',
      city: city.trim() || 'Salem',
      phone: phone.trim() || '+91 98000 00000',
      centreId: role === 'centre' ? 'CTR-SLM' : undefined,
      shelterId: role === 'shelter' ? 'SHL-HOPE' : undefined,
      status: 'Active'
    };

    db.users.push(newUser);
    window.BlanketRunApp.saveDB(db);
    window.BlanketRunApp.logActivity(`${newUser.name} (${newUser.roleLabel})`, 'Registered new demo account', 'Auth');
    setSession(newUser);
    return { ok: true, user: newUser, redirect: ROLE_ROUTES[newUser.role] };
  }

  function requireDashboardAuth(expectedRole) {
    const user = getCurrentUser();
    if (!user) {
      window.location.href = '../login.html';
      return null;
    }
    if (expectedRole && user.role !== expectedRole) {
      const target = ROLE_ROUTES[user.role] || 'index.html';
      window.location.href = '../' + target;
      return null;
    }
    return user;
  }

  function logout(isInsideDashboard = true) {
    localStorage.removeItem(SESSION_KEY);
    window.location.href = isInsideDashboard ? '../login.html' : 'login.html';
  }

  return {
    getCurrentUser,
    login,
    quickDemoLogin,
    register,
    requireDashboardAuth,
    logout,
    ROLE_ROUTES
  };
})();
