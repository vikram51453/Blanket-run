/**
 * ============================================================================
 * BLANKET RUN - Authentication & Role-Based Routing
 * ============================================================================
 */

window.BlanketRunAuth = (function () {
  const SESSION_KEY = 'blanket_run_session_v2';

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
      if (!raw) return null;
      const sessionUser = JSON.parse(raw);
      // Sync with latest user record from store
      const db = window.BlanketRunApp.loadDB();
      const fresh = db.users.find(u => u.id === sessionUser.id);
      if (!fresh || fresh.status === 'Inactive') return null;
      return fresh;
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
      return { ok: false, error: 'No account found with that email address.' };
    }
    if (user.status === 'Inactive') {
      return { ok: false, error: 'This account has been deactivated. Contact an administrator.' };
    }
    if (user.password !== password) {
      return { ok: false, error: 'Incorrect password. Please try again.' };
    }
    setSession(user);
    return { ok: true, user, redirect: ROLE_ROUTES[user.role] };
  }

  function register({ name, email, password, role, city, phone, centreId }) {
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

    const assignedCentre = role === 'centre'
      ? (centreId || (db.centres[0] ? db.centres[0].id : undefined))
      : undefined;

    const assignedShelter = role === 'shelter'
      ? (db.shelters[0] ? db.shelters[0].id : undefined)
      : undefined;

    const newUser = {
      id: window.BlanketRunApp.generateId('USR'),
      name: name.trim(),
      email: normalized,
      password,
      role,
      roleLabel: roleLabels[role] || 'Donor',
      city: city.trim(),
      phone: phone.trim(),
      centreId: assignedCentre,
      shelterId: assignedShelter,
      status: 'Active'
    };

    db.users.push(newUser);
    window.BlanketRunApp.saveDB(db);
    window.BlanketRunApp.logActivity(`${newUser.name} (${newUser.roleLabel})`, 'Registered new account', 'Auth');
    setSession(newUser);
    return { ok: true, user: newUser, redirect: ROLE_ROUTES[newUser.role] };
  }

  function requireDashboardAuth(expectedRole) {
    const user = getCurrentUser();
    if (!user) {
      localStorage.removeItem(SESSION_KEY);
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
    setSession,
    login,
    register,
    requireDashboardAuth,
    logout,
    ROLE_ROUTES
  };
})();
