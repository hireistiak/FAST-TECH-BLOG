# Security Policy

## Supported Versions

| Version | Supported          |
| ------- | ------------------ |
| 1.x     | :white_check_mark: |
| < 1.0   | :x:                |

Security fixes are applied to the latest `main` branch release. Please
upgrade to the newest version before reporting an issue.

## Reporting a Vulnerability

**Do not open a public GitHub issue for a security vulnerability.**

Instead, report it privately:

1. Email the maintainer at the address listed in the repository profile
   (or open a [private vulnerability report](https://github.com/hireistiak/fast-tech-blog/security/advisories/new)
   via GitHub's "Report a vulnerability" button).
2. Include a description of the issue, steps to reproduce it, and the
   impact you believe it has.
3. Allow up to 7 days for an initial response. We will work with you on a
   fix and a coordinated disclosure date. Please do not disclose the issue
   publicly until a fix has been released.

We will credit reporters in the release notes unless you ask to stay
anonymous.

## Secrets — what must never be committed

- **NEVER** commit a Firebase **service-account key** (`serviceAccountKey.json`
  or any `*service-account*.json`), a password, a private key, or any
  server-side credential. These grant full access to the Firebase project.
  If one is ever committed by accident, revoke/rotate it immediately in the
  Firebase / Google Cloud console and tell the maintainer.
- The **Firebase web config** (`apiKey`, `authDomain`, `projectId`, … in
  `src/config/firebase.ts`) is a **public client key by design** — Firebase
  web apiKeys identify the project, they do not grant privileged access.
  Access control lives in `firestore.rules` and Firebase Authentication,
  not in the apiKey. It is safe to keep in the repository.
- `.env` files are git-ignored. Copy `.env.example` to `.env` for local
  overrides and never commit the real `.env`.

## Security model of this project

- Visitors can read published posts, categories, approved comments and
  suggestions, and can create comments/suggestions (which land as
  `pending`) and upvote suggestions. They cannot write posts, settings,
  or moderation state — see `firestore.rules`.
- Admin actions require a Firebase Authentication session (email/password).
  The admin account must be created in the Firebase console
  (Authentication → Users); there is no sign-up flow in the app.
- Comment and suggestion forms include a honeypot field and a 30-second
  submission cooldown to slow down spam bots.
