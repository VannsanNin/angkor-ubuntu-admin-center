/** Structured error returned by every backend command. */
export interface CommandErrorPayload {
  code: string;
  message: string;
  details?: string;
}

/** Uniform result envelope for every IPC command. */
export interface CommandResult<T> {
  success: boolean;
  data?: T;
  error?: CommandErrorPayload;
}

/** Stable error codes mirrored from the Rust backend. */
export const ErrorCode = {
  NotFound: "NOT_FOUND",
  PermissionDenied: "PERMISSION_DENIED",
  NotSupported: "NOT_SUPPORTED",
  InvalidInput: "INVALID_INPUT",
  CommandFailed: "COMMAND_FAILED",
  Internal: "INTERNAL",
  /** Raised by the frontend when running in a browser without the Tauri runtime. */
  TauriRuntimeRequired: "TAURI_RUNTIME_REQUIRED",
} as const;

export type ErrorCode = (typeof ErrorCode)[keyof typeof ErrorCode];
