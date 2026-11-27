# Investly demo site + Genesys Cloud Web Messaging

A static copy of <https://www.getinvestly.com/investly/en/home/> (and the pages linked from its top navigation and footer) for demonstrations.
Analytics, tag managers and the live Marketo contact form have been removed, so nothing you do on this copy is sent to Investly/Fidelity.

| Page | File |
| --- | --- |
| Home | `index.html` |
| About | `about.html` |
| Portfolios | `portfolios.html` |
| Perks / Cash bonus | `perks.html`, `cashbonus.html` |
| Learn | `learn.html` (individual articles link to the live site) |
| FAQ | `faq.html` |
| Contact | `contact.html` |
| Legal, Distributions, Complaints | `legal.html`, `distributions.html`, `complaints.html` |

## What was added

* **Genesys Cloud Web Messaging** - the Messenger snippet (deployment `906f789c-87bd-48cf-8c29-ab01fa58bcea`, `prod`, `apps.mypurecloud.com`) is in the `<head>` of every page.
* **Contact page** (`contact.html`), in the "Have questions? We'd love to help" card, next to *Book a chat*:
  * **Request a callback** - opens a form (name, phone, reason, preferred date/time, language). On submit it sets Messenger custom attributes (`Database.set`), sends a message into the web messaging conversation (`MessagingService.sendMessage`) and opens Messenger.
  * **Email an agent** - opens a form and sends it to `howard_demo@genesyslabs.mypurecloud.com` (see "Email" below).
* All demo settings live in `genesys-demo/config.js`.

---

## 1. Genesys Cloud setup required

### a) Allow the site's domain in the Messenger deployment
Admin > Message > Messenger Deployments > your deployment > **Allowed domains** - add:

* `YOUR-GITHUB-USERNAME.github.io` (the domain only, no path)
* `localhost` (only if you test locally)

Without this, Messenger will not load on the published site.

### b) Handle the callback in the Architect inbound message flow
The deployment's inbound message flow receives these participant-data attributes (read them with **Get Participant Data**, using exactly these key names):

| Attribute | Example | Notes |
| --- | --- | --- |
| `requestType` | `callback` | Branch on this in a Decision |
| `callbackName` | `Pat Smith` | |
| `callbackPhone` | `+14165550123` | Already E.164. Use `ToPhoneNumber(Flow.callbackPhone)` |
| `callbackReason` | `Account question` | |
| `callbackScheduledTime` | `2026-12-01T15:30:00.000Z` or empty | UTC. Empty = as soon as possible. `ToDateTime(...)` if not empty |
| `callbackLanguage` | `en` / `fr` | |
| `callbackQueueName` | `HF - Thornhill Customer Accounts` | |
| `callbackQueueId` | `8589df0a-4b38-4262-b1b8-70ae63480e5a` | |
| `sourcePage` | page URL | |

Suggested flow:

1. **Get Participant Data** for each key above (output to string flow variables).
2. **Decision**: `Flow.requestType == "callback"`.
3. **Create Callback** action - Queue = `HF - Thornhill Customer Accounts` (Find Queue by name, or use the ID above), Phone = `ToPhoneNumber(Flow.callbackPhone)`, Name = `Flow.callbackName`, Scheduled time (optional) = `ToDateTime(Flow.callbackScheduledTime)` when not empty. Put `callbackReason` in the callback's script data / participant data if you want the agent to see it.
4. **Send Response**: "Thanks {name}, your callback request is confirmed."
5. **Disconnect**.

If your org's message flows do not offer *Create Callback*, call a Data Action that wraps `POST /api/v2/conversations/callbacks` instead.

The same message also arrives as plain text (`Callback request: please call ...`), so an agent can see it if you route to a queue instead.

### Email
The browser cannot send email by itself, so the form works in one of two ways (set in `genesys-demo/config.js`):

* **Default (no backend):** builds a pre-filled email addressed to `howard_demo@genesyslabs.mypurecloud.com` and opens the visitor's email app (`mailto:`); the visitor presses Send. For the email to reach an agent, that address must be an **inbound email route** in Genesys Cloud (Admin > Email > Domains/Routes) that routes to a queue.
* **Optional:** set `email.endpoint` to an HTTPS URL (Azure Function, AWS Lambda, Power Automate, etc.). The form then POSTs JSON `{to, from, name, phone, topic, subject, message, body, sourcePage}` to it so the email can be sent without opening the visitor's mail app.

---

## 2. Test locally

```powershell
cd investly-genesys-demo
python -m http.server 8000
```

Open <http://localhost:8000/> (add `localhost` to the allowed domains first). Use **Ctrl+Shift+R** after any change.

---

## 3. Upload to GitHub and publish (GitHub Pages)

### Option A - GitHub website (no git needed)
1. Sign in to GitHub > **New repository** (top-right **+**). Name: `investly-genesys-demo`. Visibility: **Public** (free GitHub Pages needs public unless you have a paid plan). Do **not** tick "Add a README". **Create repository**.
2. Click **uploading an existing file**.
3. Open the project folder in File Explorer, select **everything inside it** (including `.nojekyll`, `index.html`, and the `content`, `etc.clientlibs`, `genesys-demo` folders; show hidden files so `.nojekyll` is selected) and drag it into the browser.
   * The website accepts at most 100 files per upload. The project has ~175 files, so do it in batches: batch 1 = all `.html` files, `.nojekyll`, `README.md`, `genesys-demo`; batch 2 = `etc.clientlibs`; batch 3 = `content` (if needed split `content/dam/investly/images`).
   * After each batch: **Commit changes** (commit directly to `main`). Repeat via **Add file > Upload files**.
4. `index.html` must be at the **root** of the repository (not inside an extra folder).

### Option B - git command line (easier for many files)
```powershell
cd C:\Users\Howard.Frenkel\Projects\investly-genesys-demo
git add .
git commit -m "Investly demo site with Genesys Web Messaging"
git branch -M main
git remote add origin https://github.com/YOUR-GITHUB-USERNAME/investly-genesys-demo.git
git push -u origin main
```
(Create the empty repository on github.com first, as in Option A steps 1-2, without a README.)

### Turn on GitHub Pages
1. Repository > **Settings** > **Pages**.
2. **Source:** *Deploy from a branch*. **Branch:** `main`, folder `/ (root)`. **Save**.
3. Wait 1-3 minutes. The site is at `https://YOUR-GITHUB-USERNAME.github.io/investly-genesys-demo/`.
4. Add `YOUR-GITHUB-USERNAME.github.io` to the Messenger deployment's **Allowed domains** (section 1a).

### Updating later
Edit the files, then upload/commit again (website) or `git add . && git commit -m "update" && git push`. Hard-refresh with **Ctrl+Shift+R**.

### Unpublishing
Settings > Pages > **Unpublish site** (or set the repository to Private).

## Notes
* GitHub Pages sites are public. This copy contains only Investly's public marketing content, but do not add customer data.
* This is a visual demo copy; third-party content and trademarks remain the property of Fidelity Investments Canada ULC. Use it for internal demonstrations only.
* Individual Learn articles, the French site and a few other deep links are not copied; they open the live site.
