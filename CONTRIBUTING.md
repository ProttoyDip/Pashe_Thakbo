# 🤲 Contributing to Pashe Thakbo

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
cd frontend
npm install
npm run dev        # http://localhost:3000
```

## Branches and commits

- Branch from `main`: `feat/…`, `fix/…`, `content/…`, `docs/…`, `ml/…`
- Use [Conventional Commits](https://www.conventionalcommits.org/):
  `feat(agent): add takedown_guide tool` · `content(bn): simplify family coach text` · `fix(ml): handle empty input`
- Keep pull requests small and focused, ideally under 400 changed lines.

## Pull request checklist

- [ ] `npm run lint`, `npm run typecheck`, `npm test` and `npm run build` pass (in `frontend/`)
- [ ] There are no secrets, real personal data or real abuse content
- [ ] Any new or changed fact in the library has a `source` and a `checkedOn` date (unverified items stay hidden)
- [ ] Any new Bangla text was reviewed by a second Bangla speaker
- [ ] UI changes keep the help bar and quick exit, use only the brand tokens in `globals.css`, pass AA contrast and have no horizontal scroll at 360 px
- [ ] Docs are updated where needed (README, ARCHITECTURE, CHANGELOG)

## Content rules

- Every legal claim needs a primary source (bdlaws.minlaw.gov.bd or an official gazette).
- Every service needs an official page or a direct confirmation, and its hours.
- Write in a survivor-centred way: no blame, no graphic detail, no promises. See the voice guide in [DESIGN.md](DESIGN.md).
- Content changes need approval from the **gender lead** and, for law, from the **law lead** (enforced through `CODEOWNERS`).

## Code style

| Language | Tools |
|---|---|
| TypeScript | ESLint, `strict: true`; pure logic in `lib/` with `node --test` unit tests |
| Styling | Tailwind v4 with the brand tokens only (see [DESIGN.md](DESIGN.md)); red only for emergencies |
| Python (planned ML service) | Ruff, Black, type hints |

## Licensing of contributions

By contributing, you agree that your code is licensed under the [MIT License](LICENSE) and your written content under CC BY 4.0.
