# code-audit

Local CLI that reviews staged Git changes with Gemini and prints a PASS/FAIL report.

## Setup

```bash
npm install
cp .env.example .env
```

Fill in `.env`:

```bash
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-3.8-flash
TARGET_REPO_PATH=/absolute/or/relative/path/to/repo
AUDIT_TASK=Describe the intended change
```

`.env` is gitignored. Do not commit API keys.

## Configuration

| Variable | Required | Purpose |
| --- | --- | --- |
| `GEMINI_API_KEY` | Yes | Gemini API key |
| `GEMINI_MODEL` | No | Model name. Defaults to `gemini-3.8-flash` |
| `TARGET_REPO_PATH` | Yes | Repository whose staged changes should be reviewed |
| `AUDIT_TASK` | Yes | Intended change, used to judge scope and missing work |

Git commands run inside `TARGET_REPO_PATH`. Source files are also read from that repository.

If `<TARGET_REPO_PATH>/.code-audit/rules.md` exists, the reviewer also checks staged changes against those repository-specific rules. `[verified]` rules can support findings. `[inferred]` and `[not verified]` rules cannot independently trigger findings. A missing rules file prints a warning and the audit continues with the standard checks. An unreadable or oversized rules file stops the audit with an error.

## Usage

1. Stage the changes in the target repository.
2. Set `AUDIT_TASK` to the intended change.
3. Run:

```bash
npm run audit
```

The reviewer checks security, business logic, error handling, scope, and tests, plus any loaded repository rules. Findings should cite the applicable rule when one applies. Gemini returns findings only. This tool calculates PASS/FAIL: any critical finding, high finding, or scope finding fails the audit.

Secrets in the diff and source context are redacted before they are sent to Gemini. Files such as `.env` and private keys are skipped.

## Build

```bash
npm run build
```

## Test

```bash
npm test
```
# code-audit
