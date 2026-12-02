# f1-predictor

Typer F1 dla znajomych: liga typuje wyniki weekendu wyścigowego, typy zamykają się
na starcie kwalifikacji, wyniki przychodzą z API (Jolpica), aplikacja liczy punkty i tabelę.

## To jest projekt do nauki i portfolio

Autor uczy się full-stack TypeScript i szuka pierwszej pracy jako developer.
Ten kod musi dać się obronić na rozmowie rekrutacyjnej.

- Autor ma rozumieć każdą zmianę przed PR. Przy większej zmianie wyjaśnij *dlaczego*,
  nie tylko *co*, i wskaż miejsca, które warto przeczytać uważnie.
- Małe kroki: jedna zmiana, jeden commit. Poza `/implement-issue` nie generuj całych funkcji naraz bez prośby.
- W `/implement-issue` agent sam commituje każdy krok. Poza nim commituj tylko na prośbę. Push i PR zawsze tylko na wyraźną prośbę.
- Nazwy w kodzie biorą się ze słownika domeny (`CONTEXT.md`), nie z frameworka.

## Język

Rozmowa po polsku. Kod, nazwy, commity i README po angielsku.

## Agent skills

### Issue tracker

Issues live in GitHub Issues for `bartekkujawski/f1-predictor` (via `gh` CLI). See `docs/agents/issue-tracker.md`.

### Git workflow

Branches, PRs and cleanup after a merge: `docs/agents/git-workflow.md`. Read before creating a branch, pushing or deleting one.

### Triage labels

Default vocabulary: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `CONTEXT.md` + `docs/adr/` at the repo root. See `docs/agents/domain.md`.

### Architecture

Layers, module files, where shared rules live, test harness: `docs/architecture.md`. Read before adding a use-case, page or test.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
