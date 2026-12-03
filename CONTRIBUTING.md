# Contributing to Fast Tech Blog

Thank you for considering a contribution! This project is a Bengali
personal blog & tips site with an admin dashboard, built with
Vite + React + TypeScript + Firebase.

## Getting started

```bash
git clone https://github.com/hireistiak/fast-tech-blog.git
cd fast-tech-blog
npm install
cp .env.example .env   # optional: override the built-in Firebase config
npm run dev
```

The app talks to the Firebase project configured in
`src/config/firebase.ts` (or your `.env` overrides). To run it against
your own Firebase project, follow the setup steps in `README.md`.

## How to contribute

1. Fork the repository and create a branch from `main`:
   `git checkout -b feat/short-description` (or `fix/...`, `docs/...`).
2. Make focused changes. Keep components small and put Firebase access
   in `src/lib/`, not inside UI components.
3. Run the checks before opening a PR:
   ```bash
   npm run lint
   npm run build
   ```
4. Open a pull request against `main` with a clear description of what
   changed and why. Link any related issue.

## Code style

- TypeScript, strict mode. Avoid `any` where a proper type is possible.
- 2-space indentation, single quotes, semicolons off is **not** used —
  match the existing files (Prettier-style: double quotes are not used;
  see existing code).
- Bengali UI strings stay in Bengali; code, comments and docs in English.
- No new runtime dependency without a reason stated in the PR.

## What not to do

- Never commit secrets: Firebase service-account keys, passwords, private
  keys, or a real `.env` file. See `SECURITY.md`.
- Do not add a public sign-up flow or a visible admin-login button to the
  public site — admin access is intentionally hidden behind the `#/admin`
  route.
- Do not weaken `firestore.rules`. Any rules change must be explained in
  the PR and reviewed carefully.

## Reporting bugs

Open an issue with steps to reproduce, what you expected, and what
happened instead (plus browser/device if it is a UI bug). Security
issues follow `SECURITY.md` — report them privately, never in an issue.
