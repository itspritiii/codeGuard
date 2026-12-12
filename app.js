(function () {
  "use strict";

  const testing = window.CodeGuardTesting;
  const $ = (selector) => document.querySelector(selector);
  const elements = {
    original: $("#original-code"),
    modified: $("#modified-code"),
    demo: $("#demo-select"),
    results: $("#results-body"),
    dialog: $("#custom-dialog"),
    form: $("#custom-form")
  };
  const state = { cases: [], lastResults: [], nextCustomId: 1, runNumber: 0, running: false, toastTimer: null };
  const timeoutMs = 2000;

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (character) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[character]);
  }

  function jsonDisplay(value) {
    return JSON.stringify(value);
  }

  function highlightCode(code) {
    const tokenPattern = /\/\/[^\n]*|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|\b(?:function|return|if|else|for|while|const|let|var|new|throw|typeof|try|catch|class|of|in)\b|\b(?:Math|Set|Array|Number|null|undefined|true|false)\b|\b\d+(?:\.\d+)?\b/g;
    let output = "";
    let lastIndex = 0;
    code.replace(tokenPattern, (token, offset) => {
      output += escapeHtml(code.slice(lastIndex, offset));
      const kind = token.startsWith("//") || token.startsWith("/*")
        ? "comment"
        : /^["'`]/.test(token)
          ? "string"
          : /^\d/.test(token)
            ? "number"
            : /^(Math|Set|Array|Number|null|undefined|true|false)$/.test(token)
              ? "builtin"
              : "keyword";
      output += '<span class="syntax-' + kind + '">' + escapeHtml(token) + "</span>";
      lastIndex = offset + token.length;
      return token;
    });
    return output + escapeHtml(code.slice(lastIndex));
  }

  function showToast(message, isError) {
    const toast = $("#toast");
    toast.textContent = message;
    toast.classList.toggle("error", Boolean(isError));
    toast.classList.add("visible");
    window.clearTimeout(state.toastTimer);
    state.toastTimer = window.setTimeout(() => toast.classList.remove("visible"), 3200);
  }

  function loadDemo(id, notify) {
    const example = testing.examples[id];
    if (!example) return;
    elements.demo.value = id;
    elements.original.value = example.original;
    elements.modified.value = example.modified;
    const generated = testing.generateCases(id);
    const reproducer = id === "binary"
      ? generated.find((item) => item.label === "Last element boundary")
      : id === "unique"
        ? generated.find((item) => item.label === "Duplicate values")
        : generated.find((item) => item.label === "Single element");
    state.cases = reproducer ? [reproducer] : [];
    state.lastResults = [];
    state.nextCustomId = 1;
    updateSuiteCount();
    clearResults();
    updateEditors();
    renderInsights();
    $("#fix-description").textContent = example.fixDescription;
    $("#fix-btn").disabled = false;
    resetMetrics();
    $("#results-caption").textContent = "Demo loaded with a known regression reproducer. Generate edge cases to expand the suite.";
    if (notify) showToast(example.label + " demo loaded with a regression reproducer.");
  }

  function invalidateRun() {
    state.lastResults = [];
    resetMetrics();
    clearResults();
  }

  function resetMetrics() {
    ["#metric-total", "#metric-passed", "#metric-failed", "#metric-risk", "#original-rate", "#modified-rate", "#execution-time", "#run-count"].forEach((selector) => {
      $(selector).textContent = selector === "#metric-risk" ? "—%" : "—";
    });
    $("#original-bar").style.width = "0%";
    $("#modified-bar").style.width = "0%";
    $("#risk-bar").style.width = "0%";
    $("#rate-summary").textContent = "Run tests to calculate success rates.";
    $("#results-foot span").textContent = "Expected outputs are defined by the built-in reference behavior or supplied custom tests.";
    $("#run-status").className = "run-status";
    $("#run-status").innerHTML = "<i></i> NOT RUN";
  }

  function updateEditors() {
    ["original", "modified"].forEach((version) => {
      const area = elements[version];
      const lineCount = Math.max(1, area.value.split("\n").length);
      $("#" + version + "-lines").textContent = Array.from({ length: lineCount }, (_, index) => index + 1).join("\n");
      $("#" + version + "-highlight").innerHTML = highlightCode(area.value) + (area.value.endsWith("\n") ? " " : "");
    });
    $("#editor-count").textContent = elements.modified.value.split("\n").length + " lines";
    renderInsights();
  }

  function updateSuiteCount() {
    $("#suite-count").textContent = String(state.cases.length);
  }

  function clearResults() {
    elements.results.innerHTML = '<tr class="empty-row"><td colspan="6"><span class="empty-symbol">⌁</span><b>Your test results will appear here</b><span>Run regression tests to see how each implementation behaves.</span></td></tr>';
    $("#results-caption").textContent = "Run the suite to compare actual results against expected outputs.";
  }

  function renderInsights() {
    const findings = testing.analyze(elements.demo.value, elements.modified.value);
    const list = $("#insights-list");
    if (!findings.length) {
      list.innerHTML = '<div class="insight-empty"><span class="insight-ok">✓</span>No known demo bug pattern detected in the modified code. Runtime tests are still required.</div>';
      return;
    }
    list.innerHTML = findings.map((finding) =>
      '<div class="insight-item"><span class="severity-icon">!</span><div><div class="insight-title">' +
      escapeHtml(finding.title) + '<span class="line-tag">LINE ' + finding.line + "</span></div><p>" +
      escapeHtml(finding.detail) + "</p></div></div>"
    ).join("");
  }

  function addGeneratedCases(notify) {
    const generated = testing.generateCases(elements.demo.value);
    const known = new Set(state.cases.map((test) => testing.stableStringify(test.args)));
    const fresh = generated.filter((test) => !known.has(testing.stableStringify(test.args)));
    state.cases = state.cases.concat(fresh);
    updateSuiteCount();
    if (fresh.length) invalidateRun();
    $("#results-caption").textContent = "Generated " + fresh.length + " edge case" + (fresh.length === 1 ? "" : "s") + " for " + testing.examples[elements.demo.value].label + ".";
    if (notify !== false) showToast(fresh.length ? fresh.length + " edge cases added to the suite." : "All generated edge cases are already in the suite.");
  }

  function setCustomDefaults() {
    const id = elements.demo.value;
    $("#custom-input").value = id === "binary" ? "[[1, 3, 5], 5]" : id === "max" ? "[[5, -2, 10]]" : "[[1, 2, 2, 3]]";
    $("#custom-expected").value = id === "binary" ? "2" : id === "max" ? "10" : "[1, 2, 3]";
  }

  function addCustomTest(event) {
    event.preventDefault();
    const error = $("#form-error");
    try {
      const args = JSON.parse($("#custom-input").value);
      const expected = JSON.parse($("#custom-expected").value);
      if (!Array.isArray(args)) throw new TypeError("Arguments must be a JSON array, e.g. [[1, 2], 2].");
      state.cases.push({
        id: "U" + state.nextCustomId++,
        label: "Custom case",
        args,
        expected,
        custom: true
      });
      elements.dialog.close();
      elements.form.reset();
      setCustomDefaults();
      error.textContent = "";
      updateSuiteCount();
      invalidateRun();
      showToast("Custom test case added. Run the suite to verify it.");
    } catch (caught) {
      error.textContent = caught.message || "Enter valid JSON values.";
    }
  }

  function applyFix() {
    const example = testing.examples[elements.demo.value];
    elements.modified.value = example.fixed;
    updateEditors();
    invalidateRun();
    showToast("Verified demo fix applied. Rerun tests to confirm.");
  }

  function workerRun(code, args, id, version) {
    return new Promise((resolve) => {
      let worker;
      let settled = false;
      const finish = (result) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        if (worker) worker.terminate();
        resolve(result);
      };
      const timer = window.setTimeout(() => {
        finish({ kind: "error", error: "Execution timed out after " + (timeoutMs / 1000).toFixed(1) + " seconds." });
      }, timeoutMs);
      try {
        worker = new Worker("worker.js");
        worker.onmessage = (event) => finish(event.data.result);
        worker.onerror = (event) => {
          event.preventDefault();
          finish({ kind: "error", error: event.message || "Worker failed to execute." });
        };
        worker.postMessage({ id, code, args, version });
      } catch (error) {
        finish({ kind: "error", error: error.message || "Could not start worker." });
      }
    });
  }

  async function runTests() {
    if (state.running) return;
    if (!state.cases.length) addGeneratedCases();
    state.running = true;
    state.runNumber++;
    $("#run-btn").disabled = true;
    $("#rerun-btn").disabled = true;
    $("#run-status").className = "run-status running";
    $("#run-status").innerHTML = "<i></i> RUNNING";
    $("#results-caption").textContent = "Executing both versions in disposable Web Workers…";
    const started = performance.now();
    const code = { original: elements.original.value, modified: elements.modified.value };
    const results = [];
    for (let index = 0; index < state.cases.length; index++) {
      const test = state.cases[index];
      const actual = await Promise.all([
        workerRun(code.original, test.args, test.id, "original"),
        workerRun(code.modified, test.args, test.id, "modified")
      ]);
      const comparison = testing.classify(actual[0], actual[1], test.expected);
      results.push({ test, original: actual[0], modified: actual[1], ...comparison });
    }
    const duration = performance.now() - started;
    state.lastResults = results;
    state.running = false;
    $("#run-btn").disabled = false;
    $("#rerun-btn").disabled = false;
    renderResults(results);
    renderMetrics(results, duration);
    renderInsights();
  }

  function outputCell(result) {
    if (result.kind === "error") return '<span class="output-error" title="' + escapeHtml(result.error) + '">Error: ' + escapeHtml(result.error) + "</span>";
    return '<code class="output-value">' + escapeHtml(result.display === undefined ? jsonDisplay(result.value) : result.display) + "</code>";
  }

  function statusInfo(status) {
    const labels = {
      pass: ["PASS", "status-pass"],
      regression: ["REGRESSION", "status-regression"],
      fixed: ["FIXED", "status-fixed"],
      "existing-bug": ["EXISTING BUG", "status-existing"]
    };
    return labels[status];
  }

  function explanation(result) {
    if (result.status === "regression") {
      if (result.modified.kind === "error") return "Original matched expected output; modified code threw: " + result.modified.error;
      return "Original matched expected output, but modified returned a different value.";
    }
    if (result.status === "existing-bug") {
      if (result.original.kind === "error" || result.modified.kind === "error") return "Both versions fail this case; original error: " + (result.original.error || "none") + ".";
      return "Neither version matches the expected output; this failure predates the change.";
    }
    if (result.status === "fixed") return "Modified code matches the expected output; the original did not.";
    return "Both versions match the expected output.";
  }

  function renderResults(results) {
    $("#results-caption").textContent = results.length + " cases compared with the same inputs and expected outputs.";
    if (!results.length) {
      clearResults();
      return;
    }
    elements.results.innerHTML = results.map((result) => {
      const status = statusInfo(result.status);
      return '<tr class="result-row ' + status[1] + '"><td><span class="case-id">' + escapeHtml(result.test.id) + '</span><small class="case-label">' + escapeHtml(result.test.label) + '</small></td>' +
        '<td><code class="input-code">' + escapeHtml(jsonDisplay(result.test.args)) + "</code></td>" +
        '<td><code class="output-value">' + escapeHtml(jsonDisplay(result.test.expected)) + "</code></td>" +
        "<td>" + outputCell(result.original) + "</td><td>" + outputCell(result.modified) + "</td>" +
        '<td><span class="status-badge ' + status[1] + '">' + status[0] + '</span><small class="failure-explanation">' + escapeHtml(explanation(result)) + "</small></td></tr>";
    }).join("");
  }

  function renderMetrics(results, duration) {
    const total = results.length;
    const passed = results.filter((result) => result.modifiedPass).length;
    const failed = total - passed;
    const originalPassing = results.filter((result) => result.originalPass).length;
    const regressions = results.filter((result) => result.status === "regression").length;
    const originalRate = total ? (originalPassing / total) * 100 : 0;
    const modifiedRate = total ? (passed / total) * 100 : 0;
    const risk = originalPassing ? (regressions / originalPassing) * 100 : 0;

    $("#metric-total").textContent = String(total);
    $("#metric-passed").textContent = String(passed);
    $("#metric-failed").textContent = String(failed);
    $("#metric-risk").innerHTML = risk.toFixed(1) + "<small>%</small>";
    $("#risk-bar").style.width = Math.min(100, risk) + "%";
    $("#original-rate").textContent = originalRate.toFixed(0) + "%";
    $("#modified-rate").textContent = modifiedRate.toFixed(0) + "%";
    $("#original-bar").style.width = originalRate + "%";
    $("#modified-bar").style.width = modifiedRate + "%";
    $("#rate-summary").textContent = regressions + " regressions across " + originalPassing + " previously passing case" + (originalPassing === 1 ? "" : "s") + ".";
    $("#execution-time").textContent = duration < 1000 ? Math.round(duration) + " ms" : (duration / 1000).toFixed(2) + " sec";
    $("#run-count").textContent = total + " cases";
    $("#run-status").className = "run-status " + (regressions ? "has-regressions" : failed ? "has-failures" : "all-passed");
    $("#run-status").innerHTML = "<i></i> " + (regressions ? regressions + " REGRESSION" + (regressions === 1 ? "" : "S") : failed ? "FAILURES FOUND" : "ALL CLEAR");
    $("#results-foot span").textContent = "Risk = " + regressions + " regression(s) ÷ " + originalPassing + " original pass(es) × 100 = " + risk.toFixed(1) + "%. Existing bugs are excluded.";
  }

  function exportReport() {
    if (!state.lastResults.length) {
      showToast("Run the tests before exporting a report.", true);
      return;
    }
    const regressions = state.lastResults.filter((item) => item.status === "regression").length;
    const originalPassing = state.lastResults.filter((item) => item.originalPass).length;
    const report = {
      product: "CodeGuard — AI Code Change Validator",
      generatedAt: new Date().toISOString(),
      demo: testing.examples[elements.demo.value].label,
      run: state.runNumber,
      summary: {
        total: state.lastResults.length,
        originalPassing,
        modifiedPassing: state.lastResults.filter((item) => item.modifiedPass).length,
        regressions,
        regressionRiskPercent: originalPassing ? Number(((regressions / originalPassing) * 100).toFixed(1)) : 0,
        riskCalculation: "regressions / previously passing original tests * 100"
      },
      tests: state.lastResults.map((item) => ({
        id: item.test.id,
        label: item.test.label,
        input: item.test.args,
        expected: item.test.expected,
        original: item.original.kind === "error" ? { error: item.original.error } : item.original.value,
        modified: item.modified.kind === "error" ? { error: item.modified.error } : item.modified.kind === "undefined" ? "undefined" : item.modified.value,
        status: item.status,
        explanation: explanation(item)
      }))
    };
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: "application/json" });
    const link = document.createElement("a");
    const reportUrl = URL.createObjectURL(blob);
    link.href = reportUrl;
    link.download = "codeguard-report-" + new Date().toISOString().slice(0, 10) + ".json";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(reportUrl), 1000);
    showToast("JSON verification report downloaded.");
  }

  $("#run-btn").addEventListener("click", runTests);
  $("#rerun-btn").addEventListener("click", runTests);
  $("#generate-btn").addEventListener("click", addGeneratedCases);
  $("#load-demo-btn").addEventListener("click", () => loadDemo(elements.demo.value, true));
  $("#reset-btn").addEventListener("click", () => loadDemo(elements.demo.value, true));
  $("#fix-btn").addEventListener("click", applyFix);
  $("#export-btn").addEventListener("click", exportReport);
  $("#add-test-btn").addEventListener("click", () => {
    setCustomDefaults();
    $("#form-error").textContent = "";
    elements.dialog.showModal();
  });
  $("#close-dialog").addEventListener("click", () => elements.dialog.close());
  $("#cancel-dialog").addEventListener("click", () => elements.dialog.close());
  elements.form.addEventListener("submit", addCustomTest);
  ["original", "modified"].forEach((version) => {
    elements[version].addEventListener("input", () => {
      updateEditors();
      invalidateRun();
    });
    elements[version].addEventListener("scroll", () => {
      $("#" + version + "-lines").scrollTop = elements[version].scrollTop;
      $("#" + version + "-highlight").style.transform = "translate(" + -elements[version].scrollLeft + "px, " + -elements[version].scrollTop + "px)";
    });
  });
  elements.demo.addEventListener("change", () => loadDemo(elements.demo.value, false));
  document.querySelectorAll(".nav-link").forEach((link) => {
    link.addEventListener("click", () => {
      document.querySelectorAll(".nav-link").forEach((item) => item.classList.remove("active"));
      link.classList.add("active");
    });
  });

  loadDemo("max", false);
  addGeneratedCases(false);
})();
