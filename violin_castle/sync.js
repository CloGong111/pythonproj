// Practice Island cloud sync with family login
(function () {
  const DB_BASE = "https://practice-island-chlo-default-rtdb.firebaseio.com"; // no slash at the end
  const API_KEY = "AIzaSyAbqQZk481-qh3SsmUEugSB5KYy5Mp5JOg";                             // starts with AIza
  const DB_URL = DB_BASE + "/practiceIsland.json";
  const META = "__pi_sync_meta";
  const AUTH = "__pi_auth";
  const isPrivate = k => k.startsWith("__pi_");   // never uploaded (login, sync info)

  const origSet = Storage.prototype.setItem;
  const origRemove = Storage.prototype.removeItem;
  let timer = null, ready = false, signing = null;

  const isObj = v => v && typeof v === "object" && !Array.isArray(v);
  const parse = s => { try { return JSON.parse(s); } catch (e) { return undefined; } };
  const saveAuth = a => origSet.call(localStorage, AUTH, JSON.stringify(a));

  // ---------- Family login ----------
  async function signIn() {
    const a = parse(localStorage.getItem(AUTH));
    if (a && a.idToken && a.expires > Date.now() + 60000) return a.idToken;

    if (a && a.refreshToken) {
      const r = await fetch("https://securetoken.googleapis.com/v1/token?key=" + API_KEY, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: "grant_type=refresh_token&refresh_token=" + encodeURIComponent(a.refreshToken)
      });
      if (r.ok) {
        const j = await r.json();
        saveAuth({ idToken: j.id_token, refreshToken: j.refresh_token,
                   expires: Date.now() + Number(j.expires_in) * 1000 });
        return j.id_token;
      }
    }

    const email = prompt("Practice Island family sign-in (one time on this device)\nEmail:");
    if (!email) throw new Error("Sign-in skipped");
    const password = prompt("Password:");
    if (!password) throw new Error("Sign-in skipped");
    const r = await fetch("https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=" + API_KEY, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: email.trim(), password, returnSecureToken: true })
    });
    if (!r.ok) {
  const err = await r.json().catch(() => ({}));
  const msg = (err.error && err.error.message) || ("HTTP " + r.status);
  alert("Sign-in failed: " + msg + "\nReload the page to try again.");
  throw new Error("Sign-in failed: " + msg);
}
    const j = await r.json();
    saveAuth({ idToken: j.idToken, refreshToken: j.refreshToken,
               expires: Date.now() + Number(j.expiresIn) * 1000 });
    return j.idToken;
  }

  function getToken() {
    if (!signing) signing = signIn().finally(() => { signing = null; });
    return signing;
  }

  // ---------- Merging saved data ----------
  function merge(a, b) {
    if (isObj(a) && isObj(b)) {
      const out = { ...a };
      for (const k in b) out[k] = (k in a) ? merge(a[k], b[k]) : b[k];
      return out;
    }
    if (Array.isArray(a) && Array.isArray(b) &&
        [...a, ...b].every(x => typeof x !== "object")) {
      return [...new Set([...a, ...b])];   // keeps happy-face days from both devices
    }
    return b;
  }

  function localSnapshot() {
    const data = {};
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!isPrivate(k)) data[k] = localStorage.getItem(k);
    }
    return data;
  }

  function combine(local, remote, localNewer) {
    const out = { ...remote };
    for (const k in local) {
      if (!(k in remote)) { out[k] = local[k]; continue; }
      const a = parse(local[k]), b = parse(remote[k]);
      if (a !== undefined && b !== undefined) {
        out[k] = JSON.stringify(localNewer ? merge(b, a) : merge(a, b));
      } else {
        out[k] = localNewer ? local[k] : remote[k];
      }
    }
    return out;
  }

  // ---------- Talking to the database ----------
  async function fetchRemote(token) {
    const r = await fetch(DB_URL + "?auth=" + token, { cache: "no-store" });
    if (r.status === 401) { origRemove.call(localStorage, AUTH); throw new Error("Login expired"); }
    if (!r.ok) throw new Error("Read failed: " + r.status);
    return (await r.json()) || { updatedAt: 0, data: {} };
  }

  async function push() {
    try {
      const token = await getToken();
      const remote = await fetchRemote(token);
      const data = combine(localSnapshot(), remote.data || {}, true);
      const updatedAt = Date.now();
      const r = await fetch(DB_URL + "?auth=" + token, {
        method: "PUT", body: JSON.stringify({ updatedAt, data })
      });
      if (!r.ok) throw new Error("Save failed: " + r.status);
      origSet.call(localStorage, META, JSON.stringify({ updatedAt }));
    } catch (e) { console.warn("Practice Island sync:", e.message); }
  }

  function schedulePush() {
    if (!ready) return;
    clearTimeout(timer);
    timer = setTimeout(push, 1500);
  }

  Storage.prototype.setItem = function (k, v) {
    origSet.call(this, k, v);
    if (this === localStorage && !isPrivate(k)) schedulePush();
  };
  Storage.prototype.removeItem = function (k) {
    origRemove.call(this, k);
    if (this === localStorage && !isPrivate(k)) schedulePush();
  };

  async function pull() {
    try {
      const token = await getToken();
      const remote = await fetchRemote(token);
      const meta = parse(localStorage.getItem(META)) || { updatedAt: 0 };
      const local = localSnapshot();
      const localNewer = meta.updatedAt >= (remote.updatedAt || 0);
      const merged = combine(local, remote.data || {}, localNewer);
      const changed = Object.keys(merged).some(k => merged[k] !== local[k]);
      if (changed) {
        for (const k in merged) origSet.call(localStorage, k, merged[k]);
        origSet.call(localStorage, META, JSON.stringify({ updatedAt: remote.updatedAt || 0 }));
        if (!sessionStorage.getItem("__pi_reloaded")) {
          sessionStorage.setItem("__pi_reloaded", "1");
          location.reload();             // reopen the game with the shared progress
          return;
        }
      }
      sessionStorage.removeItem("__pi_reloaded");
    } catch (e) { console.warn("Practice Island sync:", e.message); }
    ready = true;
    push();
  }

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      sessionStorage.removeItem("__pi_reloaded");
      pull();
    }
  });
  pull();
})();
