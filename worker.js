"use strict";

self.onmessage = function (event) {
  const payload = event.data;
  let result;
  try {
    const getSolution = new Function(
      '"use strict";\n' + payload.code + "\n; return typeof solution === 'function' ? solution : null;"
    );
    const solution = getSolution();
    if (typeof solution !== "function") {
      throw new TypeError("Code must declare a function named solution.");
    }
    const value = solution.apply(undefined, payload.args);
    if (typeof value === "undefined") {
      result = { kind: "undefined", display: "undefined" };
    } else {
      const encoded = JSON.stringify(value);
      if (typeof encoded === "undefined") {
        result = { kind: "error", error: "Output is not a supported JSON value." };
      } else {
        result = { kind: "value", value: JSON.parse(encoded), display: encoded };
      }
    }
  } catch (error) {
    result = { kind: "error", error: error && error.message ? error.message : String(error) };
  }
  self.postMessage({ id: payload.id, version: payload.version, result });
};
