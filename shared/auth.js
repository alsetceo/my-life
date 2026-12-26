(() => {
  "use strict";
  const API = "https://library-api.alsetceo.workers.dev";
  const SESSION_KEY = "library-api:session";
  const DASHBOARD = "/my-life/";
  let token = "";
  const fragment = new URLSearchParams(location.hash.slice(1));
  const received = fragment.get("library_session");
  if (received) {
    token = received;
    fragment.delete("library_session");
    history.replaceState(null, "", location.pathname + location.search + (fragment.size ? "#" + fragment.toString() : ""));
    try { sessionStorage.setItem(SESSION_KEY, token); } catch (_) {}
  } else {
    try { token = sessionStorage.getItem(SESSION_KEY) || ""; } catch (_) {}
  }

  function clear() {
    token = "";
    try { sessionStorage.removeItem(SESSION_KEY); } catch (_) {}
  }

  async function request(path, method = "GET", body) {
    const response = await fetch(API + path, {
      method, cache: "no-store",
      headers: { Authorization: "Bearer " + token, ...(body ? { "Content-Type": "application/json" } : {}) },
      ...(body ? { body: JSON.stringify(body) } : {})
    });
    const result = await response.json();
    if (!response.ok) {
      if (response.status === 401) clear();
      const reason = Error(result.error || "Unable to connect to GitHub.");
      reason.status = response.status;
      throw reason;
    }
    return result;
  }

  function signIn() {
    location.assign(API + "/auth/start?library=app&fresh=1");
  }

  window.LibraryAuth = Object.freeze({ dashboard: DASHBOARD, hasSession: () => Boolean(token), clear, request, signIn });

  const control = document.getElementById("account");
  if (!control) return;
  const button = document.getElementById("sign-in");
  const status = document.getElementById("account-status");
  button.addEventListener("click", signIn);
  async function updateAccount() {
    button.hidden = true;
    status.hidden = false;
    status.textContent = "Checking sign-in…";
    if (token) {
      try {
        await request("/auth/session");
        status.textContent = "Signed in";
        return;
      } catch (reason) {
        if (reason.status !== 401) {
          status.textContent = "Unable to check sign-in.";
          button.hidden = false;
          return;
        }
      }
    }
    status.hidden = true;
    button.hidden = false;
  }
  void updateAccount();
  window.addEventListener("pageshow", event => {
    if (event.persisted) {
      try { token = sessionStorage.getItem(SESSION_KEY) || ""; } catch (_) {}
      void updateAccount();
    }
  });
})();
