/**
 * Demo configuration. Edit the values below - no other file needs to change.
 *
 * SECURITY: this file is public once the site is on GitHub Pages. It must only contain
 * non-secret values. The OAuth *client ID* for a PKCE ("Code Authorization") client is
 * public by design; NEVER put a client secret here.
 */
window.DEMO_CONFIG = {
  // ---------------------------------------------------------------------------
  // Presenter sign-in (Login / Logout button in the banner)
  // ---------------------------------------------------------------------------
  auth: {
    // Client ID of the Genesys Cloud OAuth client (Grant Type: Code Authorization, PKCE).
    // Admin > Integrations > OAuth. See README.md "Genesys Cloud setup".
    clientId: "888bc962-5ebe-40e6-8689-3485eada506a",

    // Genesys Cloud region domain. apps.mypurecloud.com (US East) = "mypurecloud.com".
    region: "mypurecloud.com",

    // "pkce" (default). "implicit" is a fallback that needs an OAuth client of type
    // "Token Implicit Grant (Browser)" instead.
    grant: "pkce"
  },

  // ---------------------------------------------------------------------------
  // "Request a callback"  ->  POST /api/v2/conversations/callbacks
  // ---------------------------------------------------------------------------
  callback: {
    queueId: "8589df0a-4b38-4262-b1b8-70ae63480e5a", // HF - Thornhill Customer Accounts
    scriptId: "e3c0e9da-07b2-4ec9-b14f-09e3199fde49",

    // Optional outbound caller ID shown to the customer, E.164 e.g. "+14165550100"
    callerId: "",
    callerIdName: "",

    // Country calling code added when a 10-digit number is entered (Canada/US = 1).
    defaultCountryCode: "1"
  },

  // ---------------------------------------------------------------------------
  // "Email an agent"
  // ---------------------------------------------------------------------------
  email: {
    // Genesys Cloud inbound email route address that lands in an agent queue.
    toAddress: "howard_demo@genesyslabs.mypurecloud.com",
    subjectPrefix: "Investly website enquiry",

    // OPTIONAL. If you set a URL here the form is POSTed as JSON to it. Leave empty to
    // use the visitor's own email app via a pre-filled mailto: link.
    endpoint: ""
  }
};
