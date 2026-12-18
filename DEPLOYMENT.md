# Production deployment

This deployment uses a Linux server, Nginx for HTTPS and static files, a single
Node.js API process, and MongoDB Atlas (or another managed MongoDB service). Serve
the frontend and `/api` from the same HTTPS origin. Do not expose port 4000 publicly
or use Vite's development/preview server as the public web server.

## 1. Prepare the server

- Point a domain's DNS record at the server and allow inbound ports 80 and 443.
- Install Node.js 24.18 or newer, but below 27, Nginx, and a TLS certificate
  (for example, with Certbot).
- Create a dedicated `codequest` Linux user and deploy this repository to
  `/srv/codequest`.
- Configure MongoDB with a dedicated application database user and restrict its
  network access to the server's egress IP.

## 2. Build and install

Run these commands from the deployed repository:

```sh
cd /srv/codequest/frontend
npm ci
npm run lint
npm run build

cd /srv/codequest/backend
npm ci --omit=dev
```

The frontend build must be at `/srv/codequest/frontend/dist`. The build includes
the local WebAssembly toolchains and their notices; keep `/assets/` and
`/toolchains/` available from the same origin.

## 3. Configure secrets

Create `/etc/codequest/codequest.env`, owned by root and readable only by root
and the service account (mode `640`). Do not commit this file or put secrets in
frontend variables:

```dotenv
NODE_ENV=production
HOST=127.0.0.1
PORT=4000
MONGODB_URI=mongodb+srv://<app-user>:<url-encoded-password>@<cluster>/<database>
JWT_SECRET=<at-least-32-random-bytes>
FRONTEND_ORIGINS=https://codequest.example.com
TRUST_PROXY_HOPS=1
```

Replace the example domain and values. Generate a secret with:

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Use the MongoDB provider's network allowlist and TLS, and rotate any database
credential that was previously embedded in source code. Production startup
intentionally fails if the database URI, strong JWT secret, HTTPS frontend
origin, or trusted proxy setting is missing.

After configuring MongoDB, seed the initial quiz questions:

```sh
cd /srv/codequest/backend
npm run seed:questions
```

The bank contains 150 questions in each of 10 categories (1,500 total), split
evenly across difficulty levels. The seed is safe to rerun: it adds missing
questions without overwriting questions that have been edited in the admin panel.

## 4. Configure Nginx and the service

Copy `deploy/codequest.nginx.conf` into Nginx's site configuration. Replace
`codequest.example.com` with the real domain and set the certificate paths to
the installed TLS certificate. The config redirects HTTP to HTTPS, proxies API
traffic to loopback, and sends the cross-origin isolation headers required by
the in-browser code runner.

Copy `deploy/codequest.service` to `/etc/systemd/system/codequest.service`.
If Node is not at `/usr/bin/node`, change `ExecStart` to the installed Node path.
Then run:

```sh
sudo chown -R codequest:codequest /srv/codequest
sudo chown root:codequest /etc/codequest/codequest.env
sudo chmod 640 /etc/codequest/codequest.env
sudo nginx -t
sudo systemctl daemon-reload
sudo systemctl enable --now codequest
sudo systemctl reload nginx
```

Keep port 4000 bound to loopback/firewalled; only Nginx should be public. Ensure
Nginx overwrites the forwarded client-IP headers as shown. Set
`TRUST_PROXY_HOPS` to the exact number of trusted proxies between Nginx and Node.

## 5. Verify operation

- `https://codequest.example.com/health/live` should return `{"status":"ok"}`.
- `https://codequest.example.com/health/ready` should return `{"status":"ok"}`;
  it returns HTTP 503 when MongoDB is unavailable.
- Register a new account, sign out, sign in, and refresh the page.
- Promote the intended administrator account from the backend directory with
  `npm run admin:promote -- admin@example.com`, then sign in through the normal **Login** form.
- Open **Question Admin** to add, edit, or delete quiz questions, or create
  additional administrator accounts.
- Open **Question Admin** to add, edit, or delete quiz questions.
- Run a coding problem in each supported language and check the browser console
  for failed WebAssembly asset requests.
- Check service logs with `sudo journalctl -u codequest -f`.

Back up MongoDB and test restoring a backup before opening signups. The built-in
authentication rate limiter uses in-memory storage and is appropriate only for
one API process; use a shared rate-limit store before running multiple API
instances. Email verification, password reset, and account deletion are not
implemented in this application yet.
