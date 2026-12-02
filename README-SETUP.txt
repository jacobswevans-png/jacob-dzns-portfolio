JACOB DZNS — CLOUDFLARE WORKER MIGRATION

THIS PACKAGE IS FOR THE EXISTING GITHUB-CONNECTED WORKER. It replaces worker.js while preserving maintenance mode.

UPLOAD TO THE ROOT OF YOUR EXISTING GITHUB REPOSITORY:
  index.html (latest uploaded portfolio updated for /api/rating)
  contact.html (three contact options)
  worker.js (maintenance + contacts + ratings)
  .assetsignore (keep private source files out of your public assets)

IMPORTANT: DO NOT REPLACE OR DELETE YOUR WORKING wrangler.jsonc.
It already contains your real MAINTENANCE_KV namespace ID and asset configuration. Keep it.

CLOUDFLARE WORKER → SETTINGS → VARIABLES AND SECRETS:
  DISCORD_WEBHOOK_URL           = Discord webhook for private rating channel (secret)
  CONTACT_DISCORD_WEBHOOK_URL   = webhook for private order & support channel (secret)
  RESEND_API_KEY                = Resend API key for notification emails (secret, optional until configured)
  NOTIFICATION_EMAIL           = email you want notifications delivered to (e.g. your own inbox)
  EMAIL_FROM                   = Jacob Dzns <support@jacob-dzns.com> (must use verified sender domain)
Already required and must remain configured:
  MAINTENANCE_TOKEN and MAINTENANCE_KV binding

EMAIL SETUP:
  Create a Resend account. Verify jacob-dzns.com as a sending domain by adding the DNS records Resend supplies.
  Verify support@jacob-dzns.com receives emails through your mail host/Cloudflare Email Routing independently.
  Add RESEND_API_KEY, NOTIFICATION_EMAIL, EMAIL_FROM above. Resend may impose testing/recipient restrictions until verification.
  No Resend configuration = Discord messages will work, but email notifications will not be sent.

TEST:
  1. Confirm maintenance mode still turns ON/OFF at /maintenance-control.
  2. With maintenance OFF, test /contact for project and support forms (private Discord channel).
  3. Test portfolio rating and verify rating goes to Discord.
  4. Check your actual notification inbox after configuring Resend.

RATINGS ARE NOT SAVED TO A DATABASE by this package; notifications go to Discord and optionally email.
No credentials are bundled. Do not post webhook URLs or API keys into GitHub.
Consider bot protection (Cloudflare Turnstile and rate limits) before public launch.
Cloudflare Worker static asset HTML routes: /contact should serve contact.html with default automatic extension handling; /contact.html is a fallback.
