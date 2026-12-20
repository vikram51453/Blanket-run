/**
 * ============================================================================
 * BLANKET RUN - LocalStorage Authentication & Role-Based Routing (Demo Mode)
 * ============================================================================
 */

window.BlanketRunAuth = (function () {
  const SESSION_KEY = "blanket_run_session_v3";

  const ACCOUNT_TYPE_TO_ROLE = {
    "Admin": "admin",
    "Donor": "donor",
    "Volunteer": "volunteer",
    "Collection Centre Manager": "centre",
    "Shelter Coordinator": "shelter"
  };

  const ROLE_TO_ACCOUNT_TYPE = {
    admin: "Admin",
    donor: "Donor",
    volunteer: "Volunteer",
    centre: "Collection Centre Manager",
    shelter: "Shelter Coordinator"
  };

  const ROLE_ROUTES = {
    admin: "dashboards/admin.html",
    donor: "dashboards/donor.html",
    centre: "dashboards/centre.html",
    shelter: "dashboards/shelter.html",
    volunteer: "dashboards/volunteer.html"
  };

  function mapAccountTypeToRole(accountType, fallbackRole) {
    if (accountType && ACCOUNT_TYPE_TO_ROLE[accountType]) {
      return ACCOUNT_TYPE_TO_ROLE[accountType];
    }
    if (fallbackRole && ROLE_ROUTES[fallbackRole]) {
      return fallbackRole;
    }
    return null;
  }

  function normalizeUser(raw) {
    if (!raw) return null;
    const role = mapAccountTypeToRole(raw.accountType, raw.role);
    if (!role) return null;
    const accountType = raw.accountType || ROLE_TO_ACCOUNT_TYPE[role];
    return {
      id: raw.id || raw.userId || "",
      name: raw.name || "",
      email: raw.email || "",
      phone: raw.phone || "",
      city: raw.city || "",
      vehicle: raw.vehicle || "",
      role,
      roleLabel: accountType,
      accountType,
      centreId: raw.centreId || undefined,
      shelterId: raw.shelterId || undefined,
      status: raw.status || "Active"
    };
  }

  function clearSession() {
    try {
      localStorage.removeItem(SESSION_KEY);
      sessionStorage.removeItem("blanketRunUser");
    } catch {
      // Ignore storage errors
    }
  }

  function setSession(user) {
    const normalized = normalizeUser(user);
    if (!normalized) return;
    localStorage.setItem(SESSION_KEY, JSON.stringify(normalized));
  }

  function getCurrentUser() {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      const sessionUser = normalizeUser(JSON.parse(raw));
      if (!sessionUser) return null;

      if (window.BlanketRunApp && typeof window.BlanketRunApp.loadDB === "function") {
        const db = window.BlanketRunApp.loadDB();
        const latest = (db.users || []).find(
          (u) => u.id === sessionUser.id || u.email.toLowerCase() === sessionUser.email.toLowerCase()
        );
        if (!latest || latest.status === "Inactive") {
          clearSession();
          return null;
        }
        return normalizeUser(latest);
      }

      if (sessionUser.status === "Inactive") return null;
      return sessionUser;
    } catch {
      return null;
    }
  }

  async function login(email, password) {
    if (!window.BlanketRunApp || typeof window.BlanketRunApp.loadDB !== "function") {
      return { ok: false, error: "Application store is not loaded." };
    }

    const normalizedEmail = String(email || "").trim().toLowerCase();
    const db = window.BlanketRunApp.loadDB();
    const matched = (db.users || []).find(
      (u) => String(u.email || "").trim().toLowerCase() === normalizedEmail && u.password === password
    );

    if (!matched) {
      return { ok: false, error: "Invalid email or password." };
    }

    const user = normalizeUser(matched);
    if (!user) {
      return { ok: false, error: "Unrecognized account type." };
    }

    if (user.status === "Inactive") {
      clearSession();
      return { ok: false, error: "This account has been deactivated. Contact an administrator." };
    }

    setSession(user);
    if (typeof window.BlanketRunApp.logActivity === "function") {
      window.BlanketRunApp.logActivity(user.name, "Signed in to portal", "Auth");
    }

    const redirect = ROLE_ROUTES[user.role];
    if (!redirect) {
      clearSession();
      return { ok: false, error: "Unrecognized account type." };
    }

    return { ok: true, user, redirect };
  }

  function requireDashboardAuth(expectedRole) {
    const user = getCurrentUser();
    if (!user) {
      clearSession();
      window.location.href = "../login.html";
      return null;
    }
    if (expectedRole && user.role !== expectedRole) {
      const target = ROLE_ROUTES[user.role] || "index.html";
      window.location.href = "../" + target;
      return null;
    }
    return user;
  }

  async function validateSession(expectedRole) {
    return requireDashboardAuth(expectedRole);
  }

  function logout(isInsideDashboard = true) {
    clearSession();
    window.location.href = isInsideDashboard ? "../login.html" : "login.html";
  }

  return {
    getCurrentUser,
    setSession,
    login,
    validateSession,
    requireDashboardAuth,
    logout,
    mapAccountTypeToRole,
    ROLE_ROUTES
  };
})();
