"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const testing = require("../testing.js");

test("generates relevant edge cases for all three demos", () => {
  for (const id of ["max", "binary", "unique"]) {
    const cases = testing.generateCases(id);
    assert.ok(cases.length >= 8);
    assert.ok(cases.every((item) => Array.isArray(item.args) && Object.prototype.hasOwnProperty.call(item, "expected")));
  }
  assert.ok(testing.generateCases("max").some((item) => item.args[0].length === 0));
  assert.ok(testing.generateCases("binary").some((item) => item.label === "Last element boundary"));
});

test("classifies regressions, pre-existing bugs, fixes and passes", () => {
  const expected = 4;
  const good = { kind: "value", value: 4 };
  const wrong = { kind: "value", value: 0 };
  const error = { kind: "error", error: "boom" };
  assert.equal(testing.classify(good, good, expected).status, "pass");
  assert.equal(testing.classify(good, wrong, expected).status, "regression");
  assert.equal(testing.classify(wrong, error, expected).status, "existing-bug");
  assert.equal(testing.classify(wrong, good, expected).status, "fixed");
});

test("reference functions define edge behavior and supported rule analysis", () => {
  assert.equal(testing.reference("max", [[]]), null);
  assert.equal(testing.reference("max", [[-8, -3]]), -3);
  assert.deepEqual(testing.reference("unique", [[2, 1, 2, 1]]), [2, 1]);
  assert.equal(testing.reference("binary", [[2, 4, 6], 6]), 2);
  assert.equal(testing.analyze("binary", testing.examples.binary.modified)[0].line, 4);
  assert.equal(testing.analyze("max", testing.examples.max.modified)[0].line, 2);
  assert.equal(testing.analyze("unique", testing.examples.unique.modified)[0].line, 3);
  assert.throws(() => testing.reference("max", [["not a number"]]), /finite numbers/);
});
