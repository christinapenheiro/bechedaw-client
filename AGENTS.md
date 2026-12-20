<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# Bechedaw.com — Agent Instructions

## 1. Project Context

Bechedaw.com is a community marketplace for buying and selling pre-owned products.

The platform has three roles:
- Admin
- Buyer/User
- Seller

Read `docs/project_discovery_document.md` and `docs/software_requirements_specification.md` before starting work.

## 2. Technology Stack

Follow the approved technology stack documented in the project architecture.

Do not introduce new libraries, frameworks, or services without explaining why and getting approval.

## 3. Development Rules

- Inspect the existing codebase before making changes.
- Follow the existing project architecture and coding conventions.
- Use modular, maintainable code.
- Avoid unnecessary dependencies.
- Do not duplicate existing functionality.
- Never expose secrets or API keys.
- Implement backend authorization, not just frontend restrictions.
- Validate inputs on the server.
- Handle errors properly.

## 4. Working Process

For every task:

1. Understand the requirement.
2. Inspect relevant existing files.
3. Identify dependencies and potential risks.
4. Propose an implementation plan.
5. Wait for approval when architectural or significant design decisions are involved.
6. Implement only the approved task.
7. Test the implementation.
8. Report modified files and test results.
9. Update relevant documentation.

## 5. Documentation Rules

Before changing project behavior, check relevant documentation.

After completing a task:
- Update documentation if the architecture or behavior changed.
- Update `docs/10-progress-log.md`.
- Record important decisions in `docs/09-technical-decisions.md`.
- Never claim a feature is complete without verifying it.

## 6. Important Restrictions

- Do not silently change approved requirements.
- Do not overwrite existing working functionality unnecessarily.
- Do not make assumptions about business logic.
- Ask questions when requirements are ambiguous.
- Do not mark untested functionality as verified.
- Do not start unrelated tasks.

## 7. Current Project Status

Always read `docs/progress-log.md` before starting work.

Check the actual codebase against the documentation. If they disagree, report the discrepancy instead of assuming either is correct.
