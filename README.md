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

* **DEMO banner** - a red banner that stays at the top of every page, even when scrolling, with a **Login / Logout** button for the presenter (`genesys-demo/demo.css`, `genesys-demo/auth.js`).
* **Genesys Cloud Web Messaging** - the Messenger snippet (deployment `906f789c-87bd-48cf-8c29-ab01fa58bcea`, `prod`, `apps.mypurecloud.com`) is in the `<head>` of every page.
* **Contact page** (`contact.html`), in the "Have questions? We'd love to help" card, next to *Book a chat*:
  * **Request a callback** - opens a form (name, phone, reason, **Now** or a scheduled date/time, language) and creates a callback in queue `HF - Thornhill Customer Accounts` with script `e3c0e9da-07b2-4ec9-b14f-09e3199fde49`, by calling the Genesys Cloud Platform API (`POST /api/v2/conversations/callbacks`) directly from the browser with the presenter's access token. The presenter signs in with the **Login** button in the banner (OAuth Code grant with PKCE - no client secret anywhere).
  * **Email an agent** - opens a form and sends it to `howard_demo@genesyslabs.mypurecloud.com` (see "Email" below).
* All demo settings live in `genesys-demo/config.js`.

---

## 1. Genesys Cloud setup required

### a) Allow the site's domain in the Messenger deployment
Admin > Message > Messenger Deployments > your deployment > **Allowed domains** - add:

* `YOUR-GITHUB-USERNAME.github.io` (the domain only, no path)
* `localhost` (only if you test locally)

Without this, Messenger will not load on the published site.

### b) Callbacks: OAuth client for the presenter login (PKCE)
The callback is created with the signed-in presenter's permissions, so there is **no secret** to protect - only a public client ID.

1. Admin > Integrations > **OAuth** > **Add Client**.
   * App Name: `Investly demo site`
   * Token Duration: e.g. `28800` (8 hours)
   * **Grant Type: Code Authorization** (Genesys uses PKCE automatically for browser apps; no client secret is used by the page).
   * **Authorized redirect URIs** (add all that apply, exact match):
     * `https://YOUR-GITHUB-USERNAME.github.io/investly-genesys-demo/auth-callback.html`
     * `http://localhost:8000/auth-callback.html` (only for local testing)
   * Scope: leave default (or `conversations` if your org asks for one).
   * Save and copy the **Client ID** (ignore the secret; it is not used).
2. Paste the Client ID into `genesys-demo/config.js` > `auth.clientId`, then re-upload that file.
3. The Genesys Cloud user who clicks **Login** needs the **Conversation > Callback > Create** permission (`conversation:callback:create`) in a role covering the queue's division (`HF - Thornhill Customer Accounts`). Admins normally have it.
4. The OAuth redirect URIs also control browser (CORS) access to the Genesys API, so the GitHub Pages address must be registered exactly as above.

**Using it:** open the site, click **Login** (top-right of the banner) and sign in to Genesys Cloud. The button changes to **Logout**. Then on **Contact > Request a callback**, choose **Now** or a date/time. The token is kept only in the browser tab (session storage), is cleared when the tab is closed or you click **Logout**, and Genesys' own sign-in session is not touched.

If the callback button is clicked while logged out, a "Login required" window offers the sign-in.

*Fallback:* if your org blocks the token exchange from the browser, set `auth.grant: "implicit"` in `config.js` and create the OAuth client as **Token Implicit Grant (Browser)** instead (same redirect URIs).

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
   * The website accepts at most 100 files per upload. The project has ~180 files (179), so do it in batches: batch 1 = all loose files (the `.html` files, `.nojekyll`, `.gitignore`, `README.md`) + the `genesys-demo` and `content` folders (94 files); batch 2 = the `etc.clientlibs` folder (85 files).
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
4. Add `YOUR-GITHUB-USERNAME.github.io` to the Messenger deployment's **Allowed domains** (section 1a) and register the Pages redirect URI on the OAuth client (section 1b).

### Updating later
Edit the files, then upload/commit again (website) or `git add . && git commit -m "update" && git push`. Hard-refresh with **Ctrl+Shift+R**.

### Unpublishing
Settings > Pages > **Unpublish site** (or set the repository to Private).

## Notes
* GitHub Pages sites are public. This copy contains only Investly's public marketing content, but do not add customer data.
* This is a visual demo copy; third-party content and trademarks remain the property of Fidelity Investments Canada ULC. Use it for internal demonstrations only.
* Individual Learn articles, the French site and a few other deep links are not copied; they open the live site.
