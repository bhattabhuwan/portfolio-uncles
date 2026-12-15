# Narayan Datt Bhatt portfolio

A locally hosted Next.js portfolio with a password-protected editor. Edit the introduction, about text, skills, projects, experience, education, and contact links from the admin page.

## Run locally

Install Node.js 20.9 or newer. In PowerShell, from this folder:

```powershell
$env:ADMIN_PASSWORD = 'replace-with-a-long-unique-password'
npm install
npm run dev
```

The password must contain at least 12 characters. Visit `http://127.0.0.1:3000` for the site and `http://127.0.0.1:3000/admin` for the editor. Press Ctrl+C to stop the server. Set the password again in each new terminal before starting; changing it invalidates existing sessions when the server restarts. If the password is missing or too short, the public site works but admin sign-in is disabled.

The initial text and skills are examples. Replace them with your own details in the editor. Projects and experience are empty until you add them. The editor saves to `data\portfolio.json`; back up this file to preserve your content. It is created when you first save and is excluded from Git. To use a different local port, set `$env:PORT = '3001'` before starting.

## Important

This application binds to `127.0.0.1` and is intended for local use only. It is not configured for internet hosting: public deployment needs HTTPS, production-grade authentication and session storage, and a suitable persistent storage and backup strategy. Do not expose the local server to the internet.

For a production-mode local run, use `npm run build` followed by `npm start`. Run the automated checks with `npm run build` followed by `npm test`.
