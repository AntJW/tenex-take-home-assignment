import { describe, it, expect } from "vitest";
import { getErrorMessage, isAbortError } from "./error";

describe("getErrorMessage", () => {
  it("returns message for Error instances", () => {
    expect(getErrorMessage(new Error("foo"))).toBe("foo");
  });

  it("returns string for string input", () => {
    expect(getErrorMessage("bar")).toBe("bar");
  });

  it("returns fallback for empty string", () => {
    expect(getErrorMessage("")).not.toBe("");
    expect(getErrorMessage("")).toBe("Something went wrong.");
  });

  it("returns fallback for null/undefined", () => {
    expect(getErrorMessage(null)).toBe("Something went wrong.");
    expect(getErrorMessage(undefined)).toBe("Something went wrong.");
  });

  it("returns fallback for Error with empty message", () => {
    expect(getErrorMessage(new Error(""))).toBe("Something went wrong.");
  });
});

describe("isAbortError", () => {
  it("returns true for AbortError", () => {
    const err = new Error("aborted");
    err.name = "AbortError";
    expect(isAbortError(err)).toBe(true);
  });

  it("returns false for other errors", () => {
    expect(isAbortError(new Error("other"))).toBe(false);
    expect(isAbortError("string")).toBe(false);
    expect(isAbortError(null)).toBe(false);
  });
});
