# CodeGuard — AI Code Change Validator

CodeGuard is a local-first regression testing prototype for comparing supported JavaScript functions before and after a proposed code change. It runs both implementations on identical numeric-array test inputs, compares results with an expected-output oracle, identifies regressions separately from pre-existing bugs, and reports a regression-risk percentage.

## Run locally

1. Open this folder in VS Code.
2. Install/enable the **Live Server** extension if it is not already available.
3. Right-click `index.html` and select **Open with Live Server** (or click **Go Live**).
4. Choose a demo and click **Run regression tests**.

No build step, package installation, API key, or external service is required. The page uses local files only. A local HTTP server is required because browsers generally block Web Workers on `file://`.

## Architecture

- `index.html` — dashboard layout, editors, test results, custom-test dialog, and accessibility labels.
- `styles.css` — responsive dark developer dashboard styling.
- `app.js` — UI state, test execution orchestration, metrics, rule insights, fixes, and JSON export.
- `testing.js` — demo definitions, expected-output reference functions, edge-case generation, comparison rules, and rule-based bug-pattern detection. This file can also be loaded by Node's built-in test runner.
- `worker.js` — disposable Web Worker that compiles and executes the submitted `solution` function, catches runtime/syntax errors, and returns JSON-compatible outputs. The page terminates each worker after its response or the 2-second timeout.
- `tests/testing.test.js` — automated checks for generated cases and regression classification.

## Use and demonstration

1. Pick **Maximum element**, **Binary search**, or **Remove duplicates**. Each demo preloads a working baseline and a modified version with a known logical bug.
2. Click **Run regression tests**. The max demo includes an all-negative input; binary search includes a last-element boundary input; duplicate removal includes repeated and non-adjacent values.
3. Inspect the orange regression rows and the rule-based explanation. The rule analyzer is a small set of explicit heuristics, not an AI model.
4. Click **Apply suggested fix**, then **Rerun tests** to confirm the proposed version against the same cases.
5. Add a custom test using a JSON argument list, for example `[[1, 2, 2], 2]` for a two-argument function, and provide its expected JSON output. Click **Rerun tests** to include it.
6. Click **Export report** to download a JSON report containing test inputs, expected and actual outputs, statuses, explanations, and risk calculation.

**Generate edge cases** adds the selected example's deterministic set of empty, singleton, duplicate, zero, large, sorted, unsorted, and mixed-sign cases (binary search uses a numeric target as its second argument). Repeated generation does not duplicate cases.

## Function contract and limitations

- Both editors must declare a synchronous JavaScript function named `solution`. Its first argument is an array of finite numbers. Binary search takes a finite numeric target as its second argument.
- Binary-search examples expect an ascending sorted array. The prototype does not verify the sortedness precondition.
- Expected results for built-in examples come from a trusted, rule-based reference implementation. Custom tests use the expected output entered by the user; they do not prove that the expectation itself is correct.
- Results must be JSON-compatible. Undefined values are displayed as `undefined`; unsupported/cyclic outputs are reported as execution errors.
- Each test is run in a disposable Web Worker with a 2-second timeout. This keeps user code off the page's main JavaScript context and makes infinite loops terminable. It is not a hardened security boundary against malicious code; only run code you trust. Static Live Server cannot add all response-header protections suitable for untrusted multi-tenant code.
- The sample rule analyzer recognizes only the included demo patterns. It is not a general static analyzer, semantic code-diff engine, or AI service. Inputs and code remain in the browser; no backend is provided.
- Export currently produces JSON (not CSV).

## Automated tests

With Node.js installed, run:

```powershell
node --test tests\testing.test.js
```

The browser app itself can be validated through the Live Server workflow above.
