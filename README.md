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

Uploads accept JPG, PNG or WebP images (8 MB each), MP4 or WebM videos (50 MB each), and PDF résumés or resources (10 MB each). Uploads become visible on the public site only after **Save changes**. Uploaded files no longer referenced by the portfolio remain on disk, including files uploaded without saving.

After selecting a profile photo, wait for the uploaded confirmation and preview, then select **Save changes**. Upload errors appear beside the file selector.

Project photos and videos share one viewer; when both are uploaded, visitors can switch between them with the arrow buttons. Edit experience titles, organizations, periods and descriptions in the admin editor.

Back up the entire `data` folder, which contains portfolio content, uploaded media, and the salted password hash. It is excluded from Git. Losing the account file reopens first-time registration; keep the backup private and restore it to retain the account. To use a different local port, set `$env:PORT = '3001'` before starting.

## Important

This application binds to `127.0.0.1` and is intended for local use only. Anyone with access to the local server can create the account before initial setup, so complete setup immediately. It is not configured for internet hosting: public deployment needs HTTPS, production-grade authentication and session storage, and a suitable persistent storage and backup strategy. Do not expose the local server to the internet.

For a production-mode local run, use `npm run build` followed by `npm start`. Run the automated checks with `npm run build` followed by `npm test`.
