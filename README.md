# Narayan Datt Bhatt portfolio

A locally hosted Next.js consultancy website with a single-administrator editor. It includes consultancy, services, capacity assessment, training, Excel solutions, resources and contact pages alongside the existing portfolio.

## Run locally

Install Node.js 20.9 or newer. In PowerShell, from this folder:

```powershell
npm install
npm run dev
```

Visit `http://127.0.0.1:3000` for the site and `http://127.0.0.1:3000/admin` to create the administrator account on first use. Choose a username and a password of 12–128 characters. Only the first account can be created; use that account to sign in and change its password later. Changing the password signs out other sessions. Press Ctrl+C to stop the server.

The initial text and skills are examples. Replace them with your own details in the editor. Existing content is preserved when upgrading. The previous `ADMIN_PASSWORD` environment variable is no longer used: create the one-time account on the admin page instead.

Use the admin editor to change consultancy copy, services, Excel tools and resources, as well as portfolio content. Add an email address under **Get in touch** to enable email inquiry links; they open the visitor's email application and do not send messages from the website. The resources page remains empty until you add links or PDFs you are permitted to share.

The dashboard menu organizes the editor into sections. Edits remain in your draft as you switch sections; **Save changes** publishes all sections together. The dashboard warns about unsaved changes when leaving or signing out.

Under **Profile & résumé**, edit the homepage heading and description. Existing portfolio content remains stored even when a field is no longer shown in the editor.

The heading, introduction, biography and skills in **About & skills** appear on both the homepage and the About page. The former consultancy biography remains in the saved content but is no longer displayed.

Uploads accept JPG, PNG or WebP images (8 MB each), MP4 or WebM videos (50 MB each), and PDF résumés or resources (10 MB each). Uploads become visible on the public site only after **Save changes**. Files uploaded without saving can remain in storage.

After selecting a profile photo, wait for the uploaded confirmation and preview, then select **Save changes**. Upload errors appear beside the file selector.

Project photos and videos share one viewer; when both are uploaded, visitors can switch between them with the arrow buttons. Edit experience titles, organizations, periods and descriptions in the admin editor.

Back up the entire `data` folder, which contains portfolio content, uploaded media, and the salted password hash. It is excluded from Git. Losing the account file reopens first-time registration; keep the backup private and restore it to retain the account. To use a different local port, set `$env:PORT = '3001'` before starting.

## Vercel deployment

Local development continues to use JSON files in `data/`. Vercel deployments require Neon PostgreSQL for portfolio content, administrator credentials, and distributed login throttling, plus Cloudinary for media uploads (photos, videos, and PDFs). The Vercel runtime fails closed if `DATABASE_URL` is missing; it never falls back to temporary function disk.

1. Create a Neon PostgreSQL database and set `DATABASE_URL` in your local environment. Apply the schema with `npm run db:migrate`.
2. Configure Cloudinary for media uploads (photos, videos, and PDFs). Create a Cloudinary account and set its credentials below.
3. Configure these Vercel environment variables:
   - `DATABASE_URL` — Neon connection string.
   - `SESSION_SECRET` — random secret with at least 32 characters. Generate one with `node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"`.
   - `PORTFOLIO_ADMIN_USERNAME` — initial admin username, 3–50 letters, digits, dots, underscores or hyphens.
   - `PORTFOLIO_ADMIN_PASSWORD` — initial admin password, 12–128 characters.
4. Deploy the project. On the first `/admin` request, the app creates the initial admin record from the bootstrap credentials. Public admin registration is disabled on Vercel. After confirming you can sign in, remove `PORTFOLIO_ADMIN_PASSWORD` from the Vercel environment and redeploy; the hashed database password remains active.

Portfolio data and login throttling live in PostgreSQL. Uploads go directly from the browser to the configured provider, avoiding Vercel Function request-size limits. Existing local `data/` content and uploads are not automatically migrated; add content through the admin editor after deployment or migrate it separately.

Keep all environment variables out of Git. Configure database backups with your database provider and back up Cloudinary assets separately. A Git push triggers deployment only if the Vercel project is connected to that GitHub repository.

## Cloudinary media (photos, videos, and PDFs)

Create a Cloudinary account and set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` in Vercel for production and preview, then redeploy. In the Cloudinary console, open **Settings → Security** and enable **Allow delivery of PDF and ZIP files**; free accounts block PDF delivery by default, so résumé/resource downloads return `401 deny or ACL failure` until this is on. No paid plan is needed. For local use, add the same variables to `.env.local` and restart the server. Keep the API secret private and never commit it. The admin editor uploads new profile photos, project photos/videos, and résumés/resources directly to Cloudinary; the displayed size limits are checked in the browser, not enforced by this server on direct Cloudinary uploads.

Existing local media are not migrated automatically. Back up and re-upload photos, videos, and documents in the admin editor, then select **Save changes** to publish their new URLs. Cloudinary assets removed from saved content are deleted when possible; files uploaded without saving may need manual cleanup in Cloudinary. Back up Cloudinary assets separately.

For a production-mode local run, use `npm run build` followed by `npm start`. Run the automated checks with `npm run build` followed by `npm test`.
