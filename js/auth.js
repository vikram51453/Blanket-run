/**
 * ============================================================================
 * BLANKET RUN - AWS Authentication & Role-Based Routing
 * ============================================================================
 */

window.BlanketRunAuth = (function () {
  const LAMBDA_URL =
    "https://7u2fpq27p5cs2nnnj3rmhcs5je0ovjtx.lambda-url.ap-south-1.on.aws";
  const TOKEN_KEY = "blanketRunToken";
  const USER_KEY = "blanketRunUser";
  const LEGACY_SESSION_KEY = "blanket_run_session_v3";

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
      sessionStorage.removeItem(TOKEN_KEY);
      sessionStorage.removeItem(USER_KEY);
      localStorage.removeItem(LEGACY_SESSION_KEY);
    } catch {
      // Ignore storage errors
    }
    if (window.BlanketRunAPI && typeof window.BlanketRunAPI.clearToken === "function") {
      window.BlanketRunAPI.clearToken();
    }
  }

  function setSession(user) {
    const normalized = normalizeUser(user);
    if (!normalized) return;
    sessionStorage.setItem(USER_KEY, JSON.stringify(normalized));
  }

  function getCurrentUser() {
    try {
      const token = sessionStorage.getItem(TOKEN_KEY);
      const raw = sessionStorage.getItem(USER_KEY);
      if (!token || !raw) return null;
      const user = normalizeUser(JSON.parse(raw));
      if (!user || user.status === "Inactive") return null;
      return user;
    } catch {
      return null;
    }
  }

  async function login(email, password) {
    if (!window.BlanketRunAPI) {
      return { ok: false, error: "API client is not loaded." };
    }
    try {
      const normalizedEmail = String(email || "").trim().toLowerCase();
      const data = await window.BlanketRunAPI.request("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email: normalizedEmail, password })
      });

      const token = data.token || data.accessToken;
      const rawUser = data.user || data.data;
      const user = normalizeUser(rawUser);

      if (!token || !user) {
        return { ok: false, error: data.message || "Invalid login response from server." };
      }

      if (user.status === "Inactive") {
        clearSession();
        return { ok: false, error: "This account has been deactivated. Contact an administrator." };
      }

      window.BlanketRunAPI.setToken(token);
      setSession(user);

      const redirect = ROLE_ROUTES[user.role];
      if (!redirect) {
        clearSession();
        return { ok: false, error: "Unrecognized account type." };
      }

      return { ok: true, user, redirect };
    } catch (err) {
      return { ok: false, error: err.message || "Unable to sign in. Please try again." };
    }
  }

  async function fetchMe(token) {
    if (window.BlanketRunAPI && typeof window.BlanketRunAPI.request === "function") {
      return window.BlanketRunAPI.request("/auth/me", { method: "GET" });
    }
    const response = await fetch(`${LAMBDA_URL}/auth/me`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
      }
    });
    if (response.status === 401) {
      const err = new Error("Session expired.");
      err.status = 401;
      throw err;
    }
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.message || "Failed to validate session.");
    }
    return data;
  }

  async function validateSession(expectedRole) {
    const token = sessionStorage.getItem(TOKEN_KEY);
    if (!token) {
      clearSession();
      window.location.href = "../login.html";
      return null;
    }

    try {
      const data = await fetchMe(token);
      const user = normalizeUser(data.user || data);
      if (!user || user.status === "Inactive") {
        clearSession();
        window.location.href = "../login.html";
        return null;
      }

      setSession(user);

      if (expectedRole && user.role !== expectedRole) {
        const target = ROLE_ROUTES[user.role] || "index.html";
        window.location.href = "../" + target;
        return null;
      }

      return user;
    } catch (err) {
      console.error("Session validation failed:", err);
      clearSession();
      window.location.href = "../login.html";
      return null;
    }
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

    // Asynchronously verify JWT against GET /auth/me without breaking sync callers
    validateSession(expectedRole);
    return user;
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
