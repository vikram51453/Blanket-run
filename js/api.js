window.BlanketRunAPI = (function () {
  const BASE_URL =
    "https://7u2fpq27p5cs2nnnj3rmhcs5je0ovjtx.lambda-url.ap-south-1.on.aws";
  const TOKEN_KEY = "blanketRunToken";
  const USER_KEY = "blanketRunUser";

  function getToken() {
    try {
      return sessionStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  }

  function setToken(token) {
    if (token) {
      sessionStorage.setItem(TOKEN_KEY, token);
    }
  }

  function clearToken() {
    try {
      sessionStorage.removeItem(TOKEN_KEY);
      sessionStorage.removeItem(USER_KEY);
    } catch {
      // Ignore storage errors
    }
  }

  function handleUnauthorized() {
    clearToken();
    const path = window.location.pathname || "";
    const isAuthOrPublic =
      path.endsWith("/login.html") ||
      path.endsWith("/register.html") ||
      path.endsWith("/forgot-password.html") ||
      path.endsWith("/index.html") ||
      path === "/";
    if (!isAuthOrPublic) {
      const inDashboards = path.includes("/dashboards/");
      window.location.href = inDashboards ? "../login.html" : "login.html";
    }
  }

  async function request(endpoint, options = {}) {
    const headers = {
      "Content-Type": "application/json",
      ...(options.headers || {})
    };

    const token = getToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(`${BASE_URL}${endpoint}`, {
      ...options,
      headers
    });

    if (response.status === 401) {
      handleUnauthorized();
    }

    let data;
    try {
      data = await response.json();
    } catch {
      throw new Error("Invalid response received from the server.");
    }

    if (!response.ok) {
      throw new Error(data.message || "Request failed.");
    }

    return data;
  }

  return {
    BASE_URL,
    getToken,
    setToken,
    clearToken,
    request
  };
})();
