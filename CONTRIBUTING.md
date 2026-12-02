# Contributing

How we branch, commit, open pull requests and review them. The goal is a
`main` that can ship at any moment and changes that are easy to review and to
revert.

## Workflow

1. **Start from an issue.** Open one (or pick an existing one) and agree on the
   approach before writing code, so work isn't duplicated or misaligned.
2. **Branch** off `main` (see [Branching](#branching)).
3. **Implement** the change, with tests and docs where they apply.
4. **Check it locally**: `npm run lint` and `npm run build` must pass, and the
   feature must work in the browser.
5. **Open a pull request** using the template.
6. **Review**: reviewers comment, the author addresses every comment and
   re-requests review. Repeat until approved.
7. **Merge** once it is approved, CI is green and all discussions are resolved.

## Branching

Trunk-based (<https://trunkbaseddevelopment.com/>):

- `main` is production-ready and releasable at any time.
- `release` is the version currently in production.
- There is no `develop`, `staging` or similar long-lived branch.

Name branches after the change:

| Prefix       | For                | Example                       |
| ------------ | ------------------ | ----------------------------- |
| `feature/`   | New behaviour      | `feature/payment-integration` |
| `fix/`       | Bug fixes          | `fix/login-validation-error`  |
| `chore/`     | Maintenance, docs  | `chore/upgrade-next`          |

Never commit straight to `main`, except for an emergency hotfix during an
incident. Everything else goes through a branch and a pull request.

## Commits

Use [Conventional Commits](https://www.conventionalcommits.org/):
`type(scope): description`, where the scope is optional.

| Type       | For                     |
| ---------- | ----------------------- |
| `feat`     | A new feature           |
| `fix`      | A bug fix               |
| `refactor` | Restructuring code      |
| `docs`     | Documentation           |
| `chore`    | Maintenance             |
| `test`     | Tests                   |

Mark breaking changes with `!`, for example `feat(api)!: change response format`.

Keep each commit **small and focused**:

- One logical change you can describe in one sentence, ideally 5–100 lines.
- Commit every 15–60 minutes of active work, or whenever a function, a fix or
  a logical step is done. If you pause, you should be able to commit.
- Don't mix concerns: no refactor + feature, no fix + formatting.
- No 1000+ line commits, no "WIP" commits on shared branches, no
  "update code" / "fix bugs" messages.

Before committing, lint and build must pass and the change must work locally.

## Pull requests

- **One problem per PR.** Prefer several small PRs over one large one and aim
  for under 500 changed lines. For larger work, use
  [stacked pull requests](https://graphite.com/blog/stacked-prs). Generated
  files may push a PR past the limit; say so in the description.
- **Title** carries the issue id, then a conventional summary:
  `[#12] feat(lineup): add colourway dialog`.
- **Description** follows [the template](.github/pull_request_template.md):
  summary, problem, solution, test evidence, deployment prerequisites and
  notes for reviewers. Link the issue with `Closes #12`.
- Add **screenshots or a recording** for UI changes.
- List any **env variable or production config** that must change before
  deploying.
- CI must pass before merging.

## Code review

Reviewers look at:

- **Correctness**: does it solve the problem, are edge cases handled?
- **Readability**: is it easy to follow, are functions small enough?
- **Architecture**: does it fit the design, does it add needless coupling?
- **Testing**: are tests present and meaningful?
- **Documentation**: are docs and comments updated with the behaviour?

Be respectful and explain the reasoning behind feedback. Separate required
changes from optional suggestions, and prefix the latter with `nit:`. When
something is unclear, ask instead of assuming.

Authors answer every comment, ask when something is unclear, explain when
they disagree, and don't apply fixes they don't understand. After pushing
updates, re-request review and point out what changed.

A PR merges when CI passes, all discussions are resolved and the required
reviewers have approved.

## Security

Never commit `.env` files, API keys or other secrets, or logs. Real values go
in `.env.local`, which is git-ignored; document new variables in
`.env.example`.

## Documentation

The README must cover the project overview, tech stack, setup and run steps,
and environment variables. Deployment notes, architecture diagrams, API specs
and decision records (ADRs) go under `docs/` when they are needed.
