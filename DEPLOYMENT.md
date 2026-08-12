# Deploy Shubh Enterprises — Step-by-step guide

This guide covers:

1. Push code to **GitHub**
2. Set up **CI/CD** (auto-check on every change, **manual approval** before going live)
3. Host on a **free URL** using **Render**

---

## How it works (simple picture)

```
You edit code on your PC
        ↓
git push → GitHub (code saved online)
        ↓
GitHub Actions runs checks automatically (CI)
        ↓
Deploy job waits for YOUR approval in GitHub
        ↓  (you click "Approve" in GitHub)
Render rebuilds & publishes your site → free live URL
```

**Important:** Code goes to GitHub automatically when you push. The **live website** updates only when you approve deploy in GitHub.

---

## Part 1 — Create a GitHub repository

### Step 1.1 — GitHub account
1. Go to https://github.com and sign in (or create an account).

### Step 1.2 — Create empty repo
1. Click **+** (top right) → **New repository**
2. Name it e.g. `shubh-packaging` or `packaging`
3. Choose **Private** (recommended — admin panel is public-facing)
4. **Do NOT** add README, .gitignore, or license (you already have files)
5. Click **Create repository**

Copy the repo URL — it looks like:
`https://github.com/YOUR_USERNAME/shubh-packaging.git`

---

## Part 2 — Push your code from your PC

Open **PowerShell** in your project folder:

```powershell
cd c:\Personal\packaging
```

### Step 2.1 — Initialize Git (first time only)

```powershell
git init
git branch -M main
```

### Step 2.2 — Configure your name (first time only on this PC)

```powershell
git config user.name "Your Name"
git config user.email "your-email@example.com"
```

### Step 2.3 — Stage and commit all files

```powershell
git add .
git status
git commit -m "Initial commit: Shubh Enterprises website"
```

### Step 2.4 — Connect to GitHub and push

Replace `YOUR_USERNAME` and `REPO_NAME` with yours:

```powershell
git remote add origin https://github.com/YOUR_USERNAME/REPO_NAME.git
git push -u origin main
```

GitHub will ask you to sign in. Use a **Personal Access Token** as password if prompted:
- GitHub → Settings → Developer settings → Personal access tokens → Generate new token
- Enable `repo` scope

---

## Part 3 — Free hosting on Render

Render gives a free URL like: `https://shubh-packaging.onrender.com`

### Step 3.1 — Create Render account
1. Go to https://render.com
2. Sign up with **GitHub** (easiest)

### Step 3.2 — Create Web Service
1. Dashboard → **New +** → **Web Service**
2. Connect your GitHub repo (`packaging` / `shubh-packaging`)
3. Settings:

| Setting | Value |
|---------|--------|
| **Name** | `shubh-packaging` (becomes part of URL) |
| **Region** | Singapore (closest to India) |
| **Branch** | `main` |
| **Runtime** | `Node` |
| **Build Command** | `npm install` |
| **Start Command** | `npm start` |
| **Plan** | **Free** |

4. Click **Advanced** → turn **OFF** **Auto-Deploy**
   - This ensures live site updates **only** when GitHub Actions triggers deploy (after your approval)

5. Click **Create Web Service**

Wait 2–5 minutes for first deploy. You get a URL like:
`https://shubh-packaging.onrender.com`

### Step 3.3 — Get Deploy Hook URL
1. In Render → your service → **Settings**
2. Scroll to **Deploy Hook**
3. Click **Create Deploy Hook** (if needed)
4. **Copy** the URL (looks like `https://api.render.com/deploy/srv-xxxxx?key=xxxxx`)

Keep this secret — anyone with this URL can trigger a deploy.

---

## Part 4 — GitHub CI/CD with manual approval

The workflow file is already in your repo: `.github/workflows/ci-cd.yml`

### Step 4.1 — Add Deploy Hook secret to GitHub
1. GitHub → your repo → **Settings** → **Secrets and variables** → **Actions**
2. **New repository secret**
   - Name: `RENDER_DEPLOY_HOOK_URL`
   - Value: paste the Render Deploy Hook URL
3. Save

### Step 4.2 — Enable manual approval (production environment)
1. GitHub → your repo → **Settings** → **Environments**
2. Click **New environment**
3. Name: `production` (must match workflow file)
4. Check **Required reviewers**
5. Add yourself as reviewer
6. Save

Now every deploy waits for you to click **Review deployments** → **Approve**.

### Step 4.3 — Push the workflow to GitHub

If you already pushed before adding workflow files:

```powershell
cd c:\Personal\packaging
git add .
git commit -m "Add CI/CD pipeline with manual deploy approval"
git push
```

---

## Part 5 — Your day-to-day workflow

### When you change something locally:

```powershell
cd c:\Personal\packaging
git add .
git commit -m "Describe what you changed"
git push
```

### What happens automatically:
1. Code uploads to GitHub
2. **CI** job runs (checks `server.js`, JS files, required files)
3. **Deploy** job starts and **pauses** — waiting for your approval

### To put changes LIVE:
1. GitHub → your repo → **Actions** tab
2. Click the latest workflow run
3. Click **Review deployments** → check **production** → **Approve and deploy**
4. Render rebuilds (1–3 min) → your live URL updates

### To deploy without code changes:
GitHub → **Actions** → **CI / CD** → **Run workflow** → Run → then approve deploy.

---

## Part 6 — Before going live (security checklist)

1. **Change admin password** in Admin → Business Info (default is `shubh123`)
2. Your site will be public — use a **strong password**
3. Render free tier:
   - Site **sleeps after 15 min** inactivity (first visit may take ~30 sec to wake)
   - **512 MB RAM** — enough for this app
4. **Data note:** Products/settings are in JSON files. Admin changes on live site persist until the next deploy. When you deploy again, files from GitHub overwrite the server — back up `data/` if you edited products only on live site.

---

## Part 7 — Custom domain (optional, later)

Render free tier supports custom domains:
1. Buy domain (GoDaddy, Namecheap, etc.)
2. Render → your service → **Settings** → **Custom Domains**
3. Add DNS records as Render instructs

---

## Troubleshooting

| Problem | Fix |
|---------|-----|
| `git push` rejected | Run `git pull origin main --rebase` then push again |
| CI fails | Open **Actions** tab → click failed run → read error |
| Deploy fails: missing secret | Add `RENDER_DEPLOY_HOOK_URL` in GitHub Secrets |
| Deploy never asks approval | Create **production** environment with required reviewers |
| Live site 502 / slow | Free tier waking up — wait 30 seconds and refresh |
| Logo not showing | Ensure `public/images/logo.png` is committed (`git add` it) |

---

## Quick reference commands

```powershell
# First-time setup
cd c:\Personal\packaging
git init
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/REPO_NAME.git

# Every time you save changes
git add .
git commit -m "Your message"
git push

# Check status
git status
git log --oneline -5
```

---

## Summary

| Step | Where | Result |
|------|--------|--------|
| 1 | GitHub | Code stored online |
| 2 | Render | Free live URL |
| 3 | GitHub Actions + production env | You approve before live updates |
| 4 | `git push` | Starts CI → waits for your approval → deploys |

Your live URL will look like: **`https://YOUR-SERVICE-NAME.onrender.com`**
//ignore this
