/**
 * Demo configuration for the Contact page buttons.
 * Edit the values below - no other file needs to change.
 */
window.DEMO_CONFIG = {
  // ---------------------------------------------------------------------------
  // "Request a callback"  ->  Genesys Web Messenger  ->  Architect message flow
  // ---------------------------------------------------------------------------
  callback: {
    // Queue the Architect "Create Callback" action should use.
    queueName: "HF - Thornhill Customer Accounts",
    queueId: "8589df0a-4b38-4262-b1b8-70ae63480e5a",

    // Value of the participant-data attribute `requestType`. Your inbound message
    // flow should branch on this (see README.md) to run the Create Callback action.
    requestType: "callback",

    // Open the Messenger window after the request is sent so the visitor sees the
    // confirmation your flow sends back.
    openMessenger: true,

    // Plain-text message sent into the conversation on the visitor's behalf.
    // Placeholders: {name} {phone} {when}
    messageTemplate: "Callback request: please call {name} at {phone} ({when}).",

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

    // OPTIONAL. If you set a URL here the form is POSTed as JSON to it (for
    // example an API Gateway / Azure Function / Power Automate / Genesys Cloud
    // Open Messaging endpoint that creates the email). Leave empty to use the
    // visitor's own email app via a pre-filled mailto: link.
    endpoint: ""
  }
};
