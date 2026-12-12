(function (root) {
  "use strict";

  const examples = {
    max: {
      label: "Maximum element",
      description: "The updated max tracker starts at zero, so an all-negative array incorrectly returns zero.",
      original: `function solution(nums) {
  if (nums.length === 0) return null;
  let max = nums[0];
  for (let i = 1; i < nums.length; i++) {
    if (nums[i] > max) max = nums[i];
  }
  return max;
}`,
      modified: `function solution(nums) {
  let max = 0;
  for (let i = 0; i < nums.length; i++) {
    if (nums[i] > max) max = nums[i];
  }
  return max;
}`,
      fixed: `function solution(nums) {
  if (nums.length === 0) return null;
  let max = nums[0];
  for (let i = 1; i < nums.length; i++) {
    if (nums[i] > max) max = nums[i];
  }
  return max;
}`,
      fixDescription: "Initialize the maximum from the first element (and define empty input as null), rather than assuming zero is a valid lower bound."
    },
    binary: {
      label: "Binary search",
      description: "Using low < high stops before checking the final remaining element.",
      original: `function solution(nums, target) {
  let low = 0;
  let high = nums.length - 1;
  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    if (nums[mid] === target) return mid;
    if (nums[mid] < target) low = mid + 1;
    else high = mid - 1;
  }
  return -1;
}`,
      modified: `function solution(nums, target) {
  let low = 0;
  let high = nums.length - 1;
  while (low < high) {
    const mid = Math.floor((low + high) / 2);
    if (nums[mid] === target) return mid;
    if (nums[mid] < target) low = mid + 1;
    else high = mid - 1;
  }
  return -1;
}`,
      fixed: `function solution(nums, target) {
  let low = 0;
  let high = nums.length - 1;
  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    if (nums[mid] === target) return mid;
    if (nums[mid] < target) low = mid + 1;
    else high = mid - 1;
  }
  return -1;
}`,
      fixDescription: "Use low <= high so the loop checks the last remaining candidate, including a one-element search range."
    },
    unique: {
      label: "Remove duplicates",
      description: "The adjacent-value check skips the last array item and does not reliably remove non-adjacent duplicates.",
      original: `function solution(nums) {
  return [...new Set(nums)];
}`,
      modified: `function solution(nums) {
  const result = [];
  for (let i = 0; i < nums.length - 1; i++) {
    if (nums[i] !== nums[i + 1]) result.push(nums[i]);
  }
  return result;
}`,
      fixed: `function solution(nums) {
  return [...new Set(nums)];
}`,
      fixDescription: "Use Set to preserve first-seen order while removing duplicates, including values that are not adjacent."
    }
  };

  const arrayCases = [
    { label: "Empty array", args: [[]] },
    { label: "Single element", args: [[-4]] },
    { label: "Duplicate values", args: [[2, 2, 5, 5, 5, 9]] },
    { label: "Zero values", args: [[0, 0, 3, 0, -2]] },
    { label: "Large numbers", args: [[1000000000, -1000000000, 999999999]] },
    { label: "Sorted values", args: [[-8, -2, 0, 4, 11]] },
    { label: "Unsorted values", args: [[7, -3, 7, 2, 0]] },
    { label: "Mixed signs", args: [[-12, 6, -1, 14, -20]] }
  ];

  function reference(exampleId, args) {
    const values = args[0];
    if (!Array.isArray(values) || values.some((value) => typeof value !== "number" || !Number.isFinite(value))) {
      throw new TypeError("The first argument must be an array of finite numbers.");
    }
    if (exampleId === "max") return values.length ? Math.max(...values) : null;
    if (exampleId === "unique") return [...new Set(values)];
    if (exampleId === "binary") {
      const target = args[1];
      if (typeof target !== "number" || !Number.isFinite(target)) {
        throw new TypeError("Binary search requires a finite numeric target as its second argument.");
      }
      let low = 0;
      let high = values.length - 1;
      while (low <= high) {
        const mid = Math.floor((low + high) / 2);
        if (values[mid] === target) return mid;
        if (values[mid] < target) low = mid + 1;
        else high = mid - 1;
      }
      return -1;
    }
    throw new Error("No reference behavior is available for this demo.");
  }

  function generateCases(exampleId) {
    const cases = [];
    if (exampleId === "binary") {
      const binaryCases = [
        { label: "Empty array", args: [[], 0] },
        { label: "Single element hit", args: [[-4], -4] },
        { label: "Single element miss", args: [[-4], 3] },
        { label: "Last element boundary", args: [[2, 4, 6], 6] },
        { label: "First element boundary", args: [[2, 4, 6], 2] },
        { label: "Duplicate values", args: [[1, 2, 2, 2, 5], 2] },
        { label: "Zero target", args: [[-5, -1, 0, 7], 0] },
        { label: "Large numbers", args: [[-1000000000, 0, 1000000000], 1000000000] },
        { label: "Sorted values", args: [[-8, -2, 0, 4, 11], -2] },
        { label: "Not found", args: [[1, 3, 5, 7], 4] },
        { label: "Mixed signs", args: [[-12, -3, 2, 14, 20], -12] }
      ];
      binaryCases.forEach((item, index) => cases.push(makeCase(item, "B" + (index + 1), exampleId)));
      return cases;
    }
    arrayCases.forEach((item, index) => cases.push(makeCase(item, "E" + (index + 1), exampleId)));
    return cases;
  }

  function makeCase(item, id, exampleId) {
    return { id, label: item.label, args: item.args, expected: reference(exampleId, item.args), custom: false };
  }

  function stableStringify(value) {
    if (Array.isArray(value)) return "[" + value.map(stableStringify).join(",") + "]";
    if (value && typeof value === "object") {
      return "{" + Object.keys(value).sort().map((key) => JSON.stringify(key) + ":" + stableStringify(value[key])).join(",") + "}";
    }
    return JSON.stringify(value);
  }

  function matches(actual, expected) {
    return actual.kind === "value" && stableStringify(actual.value) === stableStringify(expected);
  }

  function classify(original, modified, expected) {
    const originalPass = matches(original, expected);
    const modifiedPass = matches(modified, expected);
    let status;
    if (originalPass && modifiedPass) status = "pass";
    else if (originalPass && !modifiedPass) status = "regression";
    else if (!originalPass && modifiedPass) status = "fixed";
    else status = "existing-bug";
    return { status, originalPass, modifiedPass };
  }

  function analyze(exampleId, code) {
    const findings = [];
    if (exampleId === "max" && /(?:let|var)\s+\w+\s*=\s*0\s*;?[\s\S]{0,180}?nums\s*\[/i.test(code)) {
      findings.push({
        title: "Zero is not a safe maximum initializer",
        detail: "If every value is negative, the result incorrectly stays at zero. Start from the first array value and handle an empty array explicitly.",
        severity: "high",
        line: findLine(code, /(?:let|var)\s+\w+\s*=\s*0/)
      });
    }
    if (exampleId === "binary" && /while\s*\(\s*low\s*<\s*high\s*\)/.test(code)) {
      findings.push({
        title: "The final search candidate is skipped",
        detail: "With a strict boundary, low === high ends the loop before that element is checked. Use low <= high.",
        severity: "high",
        line: findLine(code, /while\s*\(\s*low\s*<\s*high\s*\)/)
      });
    }
    if (exampleId === "unique" && /i\s*<\s*nums\.length\s*-\s*1/.test(code)) {
      findings.push({
        title: "Loop stops before the last element",
        detail: "The final value is never considered, and comparing only neighbors misses duplicates in unsorted input. A Set handles both cases.",
        severity: "high",
        line: findLine(code, /i\s*<\s*nums\.length\s*-\s*1/)
      });
    }
    return findings;
  }

  function findLine(code, pattern) {
    const before = code.slice(0, code.search(pattern));
    return before.split("\n").length;
  }

  const api = { examples, generateCases, reference, stableStringify, matches, classify, analyze };
  root.CodeGuardTesting = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
