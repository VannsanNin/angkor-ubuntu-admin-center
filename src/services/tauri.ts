/** Frontend-side error with a stable machine-readable code. */
export class CommandError extends Error {
  readonly code: string;
  readonly details?: string;

  constructor(error: { code: string; message: string; details?: string }) {
    super(error.message);
    this.name = "CommandError";
    this.code = error.code;
    this.details = error.details;
  }
}

/** True when running inside the Tauri desktop runtime. */
export function isTauriRuntime(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

/** Local user-friendly messages for stable error codes. */
export const errorMessages: Record<string, string> = {
  NOT_FOUND: "The requested item does not exist on this system.",
  PERMISSION_DENIED: "Permission denied. This operation requires administrator privileges.",
  NOT_SUPPORTED: "This feature is not supported on the current system.",
  INVALID_INPUT: "The provided input is invalid. Please review the values and try again.",
  COMMAND_FAILED: "The operation failed on the system.",
  INTERNAL: "An unexpected error occurred. Please try again.",
  TAURI_RUNTIME_REQUIRED:
    "This application requires the desktop runtime. Run it with `npm run tauri dev`.",
};

/** Human friendly label for an error code, falling back to the raw code. */
export function friendlyMessage(error: { code: string; message: string; details?: string }): string {
  return errorMessages[error.code] ?? error.message;
}
