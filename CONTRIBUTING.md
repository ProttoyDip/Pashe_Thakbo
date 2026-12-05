# Contributing to Pashe Thakbo

Thank you for wanting to help. This project serves people at one of the hardest moments of their lives, so the most important rule comes first.

> [!CAUTION]
> **Never share real survivor stories, screenshots, names, phone numbers or intimate images** in issues, pull requests, commits, datasets or chats. Use fictional, clearly invented examples only. If you have been affected yourself and want help, see [SUPPORT.md](SUPPORT.md).

## Ways to help

| Area | Examples |
|---|---|
| 🇧🇩 Bangla content | Clearer wording, fixing spelling, a more natural tone |
| ⚖️ Legal and services | Reporting outdated laws, phone numbers or opening hours (with a source) |
| ♿ Accessibility | Screen reader fixes, contrast, keyboard navigation |
| 🧠 ML | Better preprocessing, evaluation, bias analysis |
| 💻 Code | Bugs, performance, tests |

## Before you start

1. Read the [Code of Conduct](CODE_OF_CONDUCT.md), [docs/SAFETY.md](docs/SAFETY.md) and [ARCHITECTURE.md](ARCHITECTURE.md).
2. Look for an existing issue, or open one using a template, before starting big work.
3. For security problems, follow [SECURITY.md](SECURITY.md) and **don't** open a public issue.

## Development setup

See the [README](README.md#getting-started). In short:

```bash
cp .env.example .env
docker compose up -d --build
cd apps/web && pnpm install && pnpm dev
```

## Branches and commits

- Branch from `main`: `feat/…`, `fix/…`, `content/…`, `docs/…`, `ml/…`
- Use [Conventional Commits](https://www.conventionalcommits.org/):
  `feat(agent): add takedown_guide tool` · `content(bn): simplify family coach text` · `fix(ml): handle empty input`
- Keep pull requests small and focused, ideally under 400 changed lines.

## Pull request checklist

- [ ] It builds and the tests pass (`pnpm test`, `pytest`)
- [ ] Lint and format are clean (`pnpm lint`, `ruff`)
- [ ] There are no secrets, real personal data or real abuse content
- [ ] Any new or changed fact in the library has a `source_id` and a `checked_on` date
- [ ] Any new Bangla text was reviewed by a second Bangla speaker
- [ ] UI changes keep the help bar and quick exit, and pass AA contrast
- [ ] Docs are updated where needed (README, ARCHITECTURE, CHANGELOG)

## Content rules

- Every legal claim needs a primary source (bdlaws.minlaw.gov.bd or an official gazette).
- Every service needs an official page or a direct confirmation, and its hours.
- Write in a survivor-centred way: no blame, no graphic detail, no promises. See the voice guide in [DESIGN.md](DESIGN.md#7-content-and-voice).
- Content changes need approval from the **gender lead** and, for law, from the **law lead** (enforced through `CODEOWNERS`).

## Code style

| Language | Tools |
|---|---|
| TypeScript | ESLint, Prettier, `strict: true` |
| Python | Ruff, Black, type hints |
| SQL | Lower-case keywords, one migration per change; never edit an applied migration |

## Licensing of contributions

By contributing, you agree that your code is licensed under the [MIT License](LICENSE) and your written content under CC BY 4.0.
