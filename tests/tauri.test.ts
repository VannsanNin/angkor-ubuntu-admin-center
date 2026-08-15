import { describe, expect, it } from "vitest";
import { CommandError, friendlyMessage, isTauriRuntime } from "@/services/tauri";

describe("CommandError", () => {
  it("carries the stable error code", () => {
    const err = new CommandError({ code: "PERMISSION_DENIED", message: "denied" });
    expect(err).toBeInstanceOf(Error);
    expect(err.code).toBe("PERMISSION_DENIED");
    expect(err.message).toBe("denied");
    expect(err.name).toBe("CommandError");
  });
});

describe("friendlyMessage", () => {
  it("maps stable codes to user friendly messages", () => {
    expect(friendlyMessage({ code: "PERMISSION_DENIED", message: "raw" })).toContain(
      "administrator privileges",
    );
    expect(friendlyMessage({ code: "INVALID_INPUT", message: "raw" })).toContain("invalid");
  });

  it("falls back to the backend message for unknown codes", () => {
    expect(friendlyMessage({ code: "X", message: "custom message" })).toBe("custom message");
  });
});

describe("isTauriRuntime", () => {
  it("is false in a plain jsdom browser", () => {
    expect(isTauriRuntime()).toBe(false);
  });

  it("is true when the Tauri internals marker exists", () => {
    (window as unknown as Record<string, unknown>).__TAURI_INTERNALS__ = {};
    expect(isTauriRuntime()).toBe(true);
    delete (window as unknown as Record<string, unknown>).__TAURI_INTERNALS__;
  });
});
