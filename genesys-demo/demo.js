/**
 * Contact page demo actions:
 *   1. Request a callback  -> Genesys Web Messenger custom attributes + message
 *   2. Email an agent      -> pre-filled email (mailto) or optional JSON endpoint
 *
 * Genesys command reference:
 *   https://developer.genesys.cloud/commdigital/digital/webmessaging/messengersdk/SDKCommandsEvents
 */
(function () {
  "use strict";

  var CFG = window.DEMO_CONFIG || {};
  var CB = CFG.callback || {};
  var EM = CFG.email || {};

  // ------------------------------------------------------------------ helpers
  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === "class") node.className = attrs[k];
      else if (k === "text") node.textContent = attrs[k];
      else if (k.slice(0, 2) === "on") node.addEventListener(k.slice(2), attrs[k]);
      else node.setAttribute(k, attrs[k]);
    });
    (children || []).forEach(function (c) {
      if (c) node.appendChild(c);
    });
    return node;
  }

  function field(id, label, control, hint) {
    return el("div", { class: "demo-field" }, [
      el("label", { for: id, text: label }),
      control,
      hint ? el("small", { text: hint }) : null,
    ]);
  }

  function input(id, type, extra) {
    return el("input", Object.assign({ id: id, name: id, type: type }, extra || {}));
  }

  function select(id, options) {
    var s = el("select", { id: id, name: id });
    options.forEach(function (o) {
      s.appendChild(el("option", { value: o[0], text: o[1] }));
    });
    return s;
  }

  // Normalise a North American phone number to E.164 (+1XXXXXXXXXX).
  function toE164(raw) {
    var digits = String(raw || "").replace(/[^\d+]/g, "");
    if (digits.charAt(0) === "+") {
      return /^\+\d{8,15}$/.test(digits) ? digits : null;
    }
    digits = digits.replace(/\D/g, "");
    var cc = CB.defaultCountryCode || "1";
    if (digits.length === 10) return "+" + cc + digits;
    if (digits.length === 11 && digits.charAt(0) === cc) return "+" + digits;
    return null;
  }

  // -------------------------------------------------------------------- modal
  var lastFocus = null;

  function openModal(title, intro, form) {
    lastFocus = document.activeElement;
    var status = el("div", { class: "demo-status", role: "status", "aria-live": "polite" });
    var closeBtn = el("button", {
      class: "demo-close",
      type: "button",
      "aria-label": "Close",
      text: "\u00d7",
      onclick: close,
    });
    var dialog = el(
      "div",
      { class: "demo-dialog", role: "dialog", "aria-modal": "true", "aria-label": title },
      [closeBtn, el("h3", { text: title }), el("p", { class: "demo-intro", text: intro }), form, status]
    );
    var overlay = el("div", { class: "demo-overlay" }, [dialog]);
    overlay.addEventListener("mousedown", function (e) {
      if (e.target === overlay) close();
    });
    function onKey(e) {
      if (e.key === "Escape") close();
    }
    function close() {
      document.removeEventListener("keydown", onKey);
      overlay.remove();
      document.body.classList.remove("demo-modal-open");
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }
    document.addEventListener("keydown", onKey);
    document.body.appendChild(overlay);
    document.body.classList.add("demo-modal-open");
    var first = form.querySelector("input, select, textarea");
    if (first) first.focus();
    return { status: status, close: close, dialog: dialog, form: form };
  }

  function setStatus(modal, kind, text) {
    modal.status.className = "demo-status demo-status--" + kind;
    modal.status.textContent = text;
  }

  function showSuccess(modal, heading, body) {
    modal.form.style.display = "none";
    modal.status.className = "demo-status demo-status--ok";
    modal.status.innerHTML = "";
    modal.status.appendChild(el("strong", { text: heading }));
    modal.status.appendChild(el("p", { text: body }));
    modal.status.appendChild(
      el("button", { class: "demo-btn", type: "button", text: "Close", onclick: modal.close })
    );
  }

  // ----------------------------------------------------------- Genesys helpers
  function genesysCommand(name, args) {
    return new Promise(function (resolve, reject) {
      if (typeof window.Genesys !== "function") {
        reject(new Error("Genesys Messenger is not loaded"));
        return;
      }
      window.Genesys("command", name, args || {}, resolve, function (err) {
        reject(err || new Error(name + " failed"));
      });
    });
  }

  function whenMessagingReady() {
    return new Promise(function (resolve, reject) {
      if (typeof window.Genesys !== "function") {
        reject(new Error("Genesys Messenger is not loaded"));
        return;
      }
      var done = false;
      var timer = setTimeout(function () {
        if (!done) {
          done = true;
          reject(new Error("Messenger did not become ready (check the deployment key and that this site's domain is allowed in the deployment)."));
        }
      }, 15000);
      window.Genesys("subscribe", "MessagingService.ready", function () {
        if (done) return;
        done = true;
        clearTimeout(timer);
        resolve();
      });
    });
  }

  // ---------------------------------------------------------------- callback
  function buildCallbackForm() {
    var form = el("form", { class: "demo-form", novalidate: "novalidate" });
    form.appendChild(field("cbName", "Name", input("cbName", "text", { autocomplete: "name", required: "required" })));
    form.appendChild(
      field(
        "cbPhone",
        "Phone number",
        input("cbPhone", "tel", { autocomplete: "tel", required: "required", placeholder: "416 555 0123" }),
        "We\u2019ll call you on this number."
      )
    );
    form.appendChild(
      field(
        "cbReason",
        "Reason for call",
        select("cbReason", [
          ["Account question", "Account question"],
          ["Getting started with Investly", "Getting started with Investly"],
          ["Portfolios and products", "Portfolios and products"],
          ["Cash bonus / perks", "Cash bonus / perks"],
          ["Other", "Other"],
        ])
      )
    );
    form.appendChild(
      field(
        "cbWhen",
        "Preferred date and time",
        input("cbWhen", "datetime-local"),
        "Optional. Leave blank to be called back as soon as an agent is available."
      )
    );
    form.appendChild(
      field("cbLang", "Language", select("cbLang", [["en", "English"], ["fr", "Fran\u00e7ais"]]))
    );
    form.appendChild(el("button", { class: "demo-btn", type: "submit", text: "Request callback" }));
    return form;
  }

  function openCallback() {
    var form = buildCallbackForm();
    var modal = openModal(
      "Request a callback",
      "Tell us where to reach you and an Investly agent will call you back.",
      form
    );

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var name = form.cbName.value.trim();
      var phone = toE164(form.cbPhone.value);
      if (!name) return setStatus(modal, "err", "Please enter your name."), form.cbName.focus();
      if (!phone)
        return (
          setStatus(modal, "err", "Please enter a valid phone number (10 digits, or international format starting with +)."),
          form.cbPhone.focus()
        );

      var whenLocal = form.cbWhen.value; // yyyy-MM-ddTHH:mm in visitor's time zone
      var whenIso = "";
      var whenText = "as soon as possible";
      if (whenLocal) {
        var d = new Date(whenLocal);
        if (isNaN(d.getTime()) || d.getTime() < Date.now() - 60000) {
          return setStatus(modal, "err", "Please choose a time in the future, or leave it blank."), form.cbWhen.focus();
        }
        whenIso = d.toISOString(); // UTC - ready for Architect ToDateTime()
        whenText = d.toLocaleString();
      }

      // Everything below becomes Participant Data on the conversation.
      // Read it in Architect with "Get Participant Data" using the same key names.
      var attributes = {
        requestType: CB.requestType || "callback",
        callbackName: name,
        callbackPhone: phone,
        callbackReason: form.cbReason.value,
        callbackScheduledTime: whenIso, // "" = ASAP
        callbackLanguage: form.cbLang.value,
        callbackQueueName: CB.queueName || "",
        callbackQueueId: CB.queueId || "",
        sourcePage: window.location.href,
      };

      var message = (CB.messageTemplate || "Callback request: please call {name} at {phone} ({when}).")
        .replace("{name}", name)
        .replace("{phone}", phone)
        .replace("{when}", whenText);

      var submit = form.querySelector("button[type=submit]");
      submit.disabled = true;
      setStatus(modal, "info", "Sending your request\u2026");

      genesysCommand("Database.set", { messaging: { customAttributes: attributes } })
        .then(function () {
          return whenMessagingReady();
        })
        .then(function () {
          return genesysCommand("MessagingService.sendMessage", { message: message });
        })
        .then(function () {
          if (CB.openMessenger !== false) {
            return genesysCommand("Messenger.open").catch(function () {});
          }
        })
        .then(function () {
          showSuccess(
            modal,
            "Callback requested",
            "Thanks " + name + " \u2013 we\u2019ll call " + phone + " " + whenText + "."
          );
        })
        .catch(function (err) {
          submit.disabled = false;
          setStatus(
            modal,
            "err",
            "Sorry, we couldn\u2019t send your request" + (err && err.message ? " (" + err.message + ")" : "") + ". Please try again."
          );
          if (window.console) console.error("[demo] callback failed", err);
        });
    });
  }

  // ------------------------------------------------------------------- email
  function buildEmailForm() {
    var form = el("form", { class: "demo-form", novalidate: "novalidate" });
    form.appendChild(field("emName", "Name", input("emName", "text", { autocomplete: "name", required: "required" })));
    form.appendChild(field("emEmail", "Your email address", input("emEmail", "email", { autocomplete: "email", required: "required" })));
    form.appendChild(field("emPhone", "Phone number (optional)", input("emPhone", "tel", { autocomplete: "tel" })));
    form.appendChild(
      field(
        "emTopic",
        "Topic",
        select("emTopic", [
          ["General question", "General question"],
          ["Getting started with Investly", "Getting started with Investly"],
          ["Portfolios and products", "Portfolios and products"],
          ["Cash bonus / perks", "Cash bonus / perks"],
          ["Feedback", "Feedback"],
        ])
      )
    );
    form.appendChild(
      field(
        "emMessage",
        "Message",
        el("textarea", { id: "emMessage", name: "emMessage", rows: "5", required: "required" }),
        "Email isn\u2019t secure. Please don\u2019t include account numbers or other personal information."
      )
    );
    form.appendChild(el("button", { class: "demo-btn", type: "submit", text: "Send email" }));
    return form;
  }

  function openEmail() {
    var form = buildEmailForm();
    var modal = openModal(
      "Email an agent",
      "Send us a message and an Investly agent will reply by email.",
      form
    );

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var name = form.emName.value.trim();
      var email = form.emEmail.value.trim();
      var phone = form.emPhone.value.trim();
      var msg = form.emMessage.value.trim();
      if (!name) return setStatus(modal, "err", "Please enter your name."), form.emName.focus();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))
        return setStatus(modal, "err", "Please enter a valid email address."), form.emEmail.focus();
      if (!msg) return setStatus(modal, "err", "Please enter a message."), form.emMessage.focus();

      var subject = (EM.subjectPrefix || "Website enquiry") + " - " + form.emTopic.value;
      var body =
        "Name: " + name + "\r\n" +
        "Email: " + email + "\r\n" +
        (phone ? "Phone: " + phone + "\r\n" : "") +
        "Topic: " + form.emTopic.value + "\r\n\r\n" +
        msg + "\r\n\r\n" +
        "Sent from: " + window.location.href;

      if (EM.endpoint) {
        var submit = form.querySelector("button[type=submit]");
        submit.disabled = true;
        setStatus(modal, "info", "Sending\u2026");
        fetch(EM.endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            to: EM.toAddress,
            from: email,
            name: name,
            phone: phone,
            topic: form.emTopic.value,
            subject: subject,
            message: msg,
            body: body,
            sourcePage: window.location.href,
          }),
        })
          .then(function (r) {
            if (!r.ok) throw new Error("HTTP " + r.status);
            showSuccess(modal, "Email sent", "Thanks " + name + " \u2013 an agent will reply to " + email + ".");
          })
          .catch(function (err) {
            submit.disabled = false;
            setStatus(modal, "err", "Sorry, we couldn\u2019t send your email (" + err.message + "). Please try again.");
          });
        return;
      }

      // No backend: hand the finished email to the visitor's email app.
      var href =
        "mailto:" + encodeURIComponent(EM.toAddress || "") +
        "?subject=" + encodeURIComponent(subject) +
        "&body=" + encodeURIComponent(body);
      window.location.href = href;
      showSuccess(
        modal,
        "Your email is ready to send",
        "Your email app should now be open with the message addressed to an Investly agent \u2013 press Send there to finish."
      );
    });
  }

  // --------------------------------------------------------------------- wire
  function bind(id, fn) {
    var node = document.getElementById(id);
    if (node) {
      node.addEventListener("click", function (e) {
        e.preventDefault();
        fn();
      });
      node.addEventListener("keydown", function (e) {
        if (e.key === " ") {
          e.preventDefault();
          fn();
        }
      });
    }
  }
  bind("demoCallbackBtn", openCallback);
  bind("demoEmailBtn", openEmail);
})();
