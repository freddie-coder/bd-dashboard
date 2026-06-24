# The Department — BD Dashboard

Live BD performance dashboard for FY2026/27, pulling directly from HubSpot.

## Deploy to Vercel (one-time setup, ~5 minutes)

### Step 1 — Install Vercel CLI
Open Terminal (Applications → Utilities → Terminal) and paste:
```
npm install -g vercel
```

### Step 2 — Deploy
In Terminal, paste:
```
cd ~/bd-dashboard && vercel
```

Follow the prompts:
- Set up and deploy? **Y**
- Which scope? Select your account
- Link to existing project? **N**
- Project name? **bd-dashboard** (or anything you like)
- Directory? **./** (just press enter)

### Step 3 — Add your HubSpot API key
When asked to set environment variables, or via the Vercel dashboard:
- Key: `HUBSPOT_API_KEY`
- Value: your HubSpot service key token

### Step 4 — Share
Vercel will give you a URL like `https://bd-dashboard-xyz.vercel.app`
Share this with anyone at The Department — no login required to view.

## Updating
To redeploy after any changes: `vercel --prod`

## Data
- Refreshes every time someone loads the page
- Pulls deals closing between 01 Jun 2026 – 31 May 2027
- Meetings tracked via contacts with lead status: Long-Term, Mid-Term Opportunity, Immediate Opportunity
