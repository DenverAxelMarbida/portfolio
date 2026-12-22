# Denver.dev: Portfolio

The personal portfolio of Denver Axel Marbida, Agentic Full-Stack Software Developer. Project case studies are generated from validated JSON and prerendered to static HTML.

![BistroBuddies promo website, one of the featured projects](content/media/projects/bistrobuddies-promo/1.png)

## Features

- Project pages built from `content/`, checked before every build
- Static prerendering with a 404 page
- 3D lanyard badge, loaded lazily, with a motion toggle and reduced-motion support
- Contact form
- Gzip size budgets that fail the build when exceeded
- Accessibility tests with axe

## Tech stack

React 19, TypeScript, Vite 8, Tailwind CSS v4, Vitest, Playwright.

## Run locally

Requires Node 24.21 or newer (below 25).

```bash
npm ci
cp .env.example .env   # add your Web3Forms key for the contact form
npm run dev            # http://127.0.0.1:5173
```

## Checks

Run the build first: it generates files that the other checks import.

```bash
npm run build
npm run typecheck
npm run lint
npm run test                 # 263 unit tests
npm run test:e2e             # Playwright, against the built site
```

## Project structure

```text
content/    profile and project records, media
src/        components and pages
scripts/    content validation, prerender, budget checks
tests/      unit and browser tests
docs/       authoring guide and design notes
```

Adding a project is described in [docs/project-authoring.md](docs/project-authoring.md).
