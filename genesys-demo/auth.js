/**
 * Presenter sign-in for the demo (Genesys Cloud OAuth, Code grant with PKCE).
 *
 *  - No client secret anywhere: PKCE is designed for browser-only apps. The OAuth client ID
 *    in config.js is public by design.
 *  - The access token is kept in sessionStorage (cleared when the tab/browser is closed).
 *  - Exposes window.DemoAuth { isLoggedIn, getToken, login, logout, apiBase }.
 *  - On auth-callback.html (data-auth-callback) it completes the login and returns to the
 *    page you came from.
 *
 * Docs: https://developer.genesys.cloud/authorization/platform-auth/use-pkce
 */
(function () {
  "use strict";

  var CFG = window.DEMO_CONFIG || {};
  var A = CFG.auth || {};
  var TOKEN_KEY = "demoAuthToken";
  var FLOW_KEY = "demoAuthFlow";

  function region() {
    return A.region || "mypurecloud.com";
  }
  function loginHost() {
    return "https://login." + region();
  }
  function apiBase() {
    return "https://api." + region();
  }
  function redirectUri() {
    return new URL("auth-callback.html", window.location.href).href;
  }

  // ------------------------------------------------------------------ token store
  function readToken() {
    try {
      var t = JSON.parse(sessionStorage.getItem(TOKEN_KEY) || "null");
      if (t && t.token && t.expiresAt > Date.now() + 15000) return t;
    } catch (e) {
      /* ignore */
    }
    sessionStorage.removeItem(TOKEN_KEY);
    return null;
  }
  function getToken() {
    var t = readToken();
    return t ? t.token : null;
  }
  function isLoggedIn() {
    return !!readToken();
  }

  // -------------------------------------------------------------------- crypto utils
  function randomString(len) {
    var chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~";
    var bytes = new Uint8Array(len);
    window.crypto.getRandomValues(bytes);
    var out = "";
    for (var i = 0; i < len; i++) out += chars.charAt(bytes[i] % chars.length);
    return out;
  }
  function base64Url(buf) {
    var s = "";
    var bytes = new Uint8Array(buf);
    for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
    return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function sha256(text) {
    return window.crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  }

  // ------------------------------------------------------------------------- login
  function login(returnTo) {
    if (!A.clientId) {
      window.alert("Presenter login isn\u2019t configured yet.\n\nSet auth.clientId in genesys-demo/config.js (see README.md).");
      return Promise.resolve();
    }
    if (!window.crypto || !window.crypto.subtle) {
      window.alert("Sign-in needs a secure page (https:// or http://localhost).");
      return Promise.resolve();
    }
    var implicit = A.grant === "implicit";
    var flow = {
      state: randomString(32),
      verifier: randomString(96),
      returnTo: returnTo || window.location.href,
      implicit: implicit,
    };
    return sha256(flow.verifier).then(function (digest) {
      sessionStorage.setItem(FLOW_KEY, JSON.stringify(flow));
      var params = {
        client_id: A.clientId,
        response_type: implicit ? "token" : "code",
        redirect_uri: redirectUri(),
        state: flow.state,
      };
      if (!implicit) {
        params.code_challenge = base64Url(digest);
        params.code_challenge_method = "S256";
      }
      var qs = Object.keys(params)
        .map(function (k) {
          return encodeURIComponent(k) + "=" + encodeURIComponent(params[k]);
        })
        .join("&");
      window.location.href = loginHost() + "/oauth/authorize?" + qs;
    });
  }

  function logout() {
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(FLOW_KEY);
    render();
    document.dispatchEvent(new CustomEvent("demoauthchange"));
  }

  // ----------------------------------------------------- banner Login / Logout button
  function render() {
    var btn = document.getElementById("demoAuthBtn");
    if (!btn) return;
    var on = isLoggedIn();
    btn.textContent = on ? "Logout" : "Login";
    btn.setAttribute("aria-pressed", on ? "true" : "false");
    btn.title = on ? "Signed in to Genesys Cloud - click to log out" : "Sign in to Genesys Cloud (presenter)";
  }

  function bindButton() {
    var btn = document.getElementById("demoAuthBtn");
    if (!btn) return;
    btn.addEventListener("click", function () {
      if (isLoggedIn()) logout();
      else login();
    });
    render();
  }

  // --------------------------------------------- finishing the login (auth-callback.html)
  function completeLogin() {
    var msg = document.getElementById("authMsg");
    function say(text, isErr) {
      if (msg) {
        msg.textContent = text;
        msg.className = isErr ? "err" : "";
      }
    }
    function fail(text) {
      say(text, true);
      var back = document.getElementById("authBack");
      if (back) back.hidden = false;
    }
    function finish(tok, expiresIn, flow) {
      sessionStorage.setItem(
        TOKEN_KEY,
        JSON.stringify({ token: tok, expiresAt: Date.now() + (Number(expiresIn) || 3600) * 1000 })
      );
      sessionStorage.removeItem(FLOW_KEY);
      var dest = "index.html";
      try {
        var u = new URL(flow.returnTo, window.location.href);
        if (u.origin === window.location.origin) dest = u.href; // same-origin only
      } catch (e) {
        /* fall back to home */
      }
      window.location.replace(dest);
    }

    var flow;
    try {
      flow = JSON.parse(sessionStorage.getItem(FLOW_KEY) || "null");
    } catch (e) {
      flow = null;
    }
    var q = new URLSearchParams(window.location.search);
    var h = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    var error = q.get("error") || h.get("error");
    if (error) return fail("Sign-in failed: " + (q.get("error_description") || h.get("error_description") || error));
    if (!flow) return fail("Sign-in session not found. Please close this tab and click Login again.");

    var state = q.get("state") || h.get("state");
    if (state !== flow.state) return fail("Sign-in could not be verified (state mismatch). Please try again.");

    // Implicit grant fallback (config auth.grant = "implicit")
    if (h.get("access_token")) {
      return finish(h.get("access_token"), h.get("expires_in"), flow);
    }

    var code = q.get("code");
    if (!code) return fail("No authorization code was returned.");
    say("Signing you in\u2026");
    fetch(loginHost() + "/oauth/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        code: code,
        redirect_uri: redirectUri(),
        client_id: A.clientId,
        code_verifier: flow.verifier,
        code_challenge_method: "S256",
      }).toString(),
    })
      .then(function (r) {
        return r.json().then(function (body) {
          if (!r.ok || !body.access_token) throw new Error(body.error_description || body.error || "HTTP " + r.status);
          return body;
        });
      })
      .then(function (body) {
        finish(body.access_token, body.expires_in, flow);
      })
      .catch(function (err) {
        fail(
          "Sign-in failed: " + err.message +
            ". Check that the OAuth client is type \"Code Authorization\" and that this exact redirect URI is registered: " +
            redirectUri()
        );
      });
  }

  window.DemoAuth = {
    isLoggedIn: isLoggedIn,
    getToken: getToken,
    login: login,
    logout: logout,
    apiBase: apiBase,
  };

  if (document.body && document.body.hasAttribute("data-auth-callback")) {
    completeLogin();
  } else if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bindButton);
  } else {
    bindButton();
  }
})();
