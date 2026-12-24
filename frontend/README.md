# CodeQuest frontend

## Requirements

- Node.js 24.18 or newer, below version 27

## Start the app

Configure the backend before starting the frontend:

1. In `backend/.env`, set `MONGODB_URI` to your MongoDB connection string and `JWT_SECRET` to
   a random secret of at least 32 bytes. Generate it with
   `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`.
   Keep this file private; it is ignored by Git.
2. Start the backend in one terminal:

```powershell
cd C:\MCA-1-project\backend
npm ci
npm start
```

Then start the frontend in a second terminal:

```powershell
cd C:\MCA-1-project\frontend
npm ci
npm run dev
```

Open the local URL printed by Vite. Vite proxies `/api` requests to the backend on port 4000.
If login reports that the API returned a non-JSON response, make sure the backend is running
and connected to MongoDB, and that `/api` requests are reaching that backend.
Registration and login create/check accounts in MongoDB. Passwords are bcrypt-hashed, and the
login session is kept in an HttpOnly cookie. Existing browser-only accounts are not migrated;
register them again after the backend is configured.

Quiz questions are stored in MongoDB. The question bank contains 150 questions for each of the
10 categories (1,500 total, split evenly across difficulty levels). After configuring the
database, run `npm run seed:questions` from `backend` to load them. If **Existing questions** is
empty, seed the database and reload the admin page. The admin list displays 25 questions per page
and can be filtered by category or difficulty. Register the intended account
normally, then have the server operator promote it with
`npm run admin:promote -- admin@example.com` from `backend`. Sign in with the normal **Login** form;
administrators can use **Question Admin** to manage questions and create additional administrator
accounts. Public registration always creates a regular user account.

Each MCQ difficulty has three rounds, and a passing score of 60% unlocks the next round. Question
counts increase with both difficulty and round: Basic has 5/10/15, Intermediate 10/15/20, and
Advanced 15/20/25. Progress is saved in the current browser. Results distinguish passing scores
from rounds that need another attempt. Every question in a round is shown on one scrollable quiz
page, with stronger contrast and a visible selected-answer state.

Coding practice runs JavaScript, Python, Java, and C++ inside the browser using WebAssembly;
submitted code is not sent to an external execution service. Each compiler/runtime is
downloaded from the local app server on first use and cached by the browser. The Vite dev and
preview servers set the cross-origin isolation headers needed by the runner.

Administrators can add, edit, and delete coding problems from **Question Admin → Practice Code
Problems**. Each new problem targets one of the four supported languages and appears on the
**Practice Code** page after it is saved. Provide a starter function with the configured function
name; Java and C++ solutions should use a `Solution` class. Examples are JSON objects with
`input` and `output` strings. Test cases are JSON objects with an `args` array and an `expected`
value, for example:

```json
[
  { "args": [[1, 2, 3]], "expected": 6 },
  { "args": [[]], "expected": 0 }
]
```

Test inputs and expected outputs may use JSON primitives and nested arrays.
The project also provides 12 additional starter challenges. Load them into MongoDB with
`npm run seed:coding-problems` from the `backend` folder; the operation is safe to rerun and does
not overwrite administrator edits.

## Production build

```powershell
npm run build
npm run preview
```

The build includes runtime assets in `dist/toolchains`, browser workers in `dist/assets`, and
third-party notices in `dist/licenses`. When hosting outside Vite's preview server, configure
the host to send `Cross-Origin-Opener-Policy: same-origin` and
`Cross-Origin-Embedder-Policy: require-corp` headers.

Vite preview is for local verification, not public production hosting. For a Linux server
deployment with Nginx, HTTPS, MongoDB, and a supervised Node.js API, follow
[the production deployment guide](../DEPLOYMENT.md).

## Checks

```powershell
npm run lint
npm run build
```
