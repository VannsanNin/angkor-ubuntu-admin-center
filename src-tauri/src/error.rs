use serde::Serialize;

/// Stable error codes shared between Rust and the TypeScript frontend.
///
/// The frontend maps these codes to user friendly messages, it never renders
/// raw backend errors.
pub mod codes {
    pub const NOT_FOUND: &str = "NOT_FOUND";
    pub const PERMISSION_DENIED: &str = "PERMISSION_DENIED";
    pub const NOT_SUPPORTED: &str = "NOT_SUPPORTED";
    pub const INVALID_INPUT: &str = "INVALID_INPUT";
    pub const COMMAND_FAILED: &str = "COMMAND_FAILED";
    pub const INTERNAL: &str = "INTERNAL";
}

/// Structured application error returned to the frontend inside a
/// [`CommandResult`] envelope. Never carries secrets or command output that
/// could leak sensitive data.
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AppError {
    pub code: String,
    pub message: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub details: Option<String>,
}

impl AppError {
    pub fn new(code: impl Into<String>, message: impl Into<String>) -> Self {
        Self {
            code: code.into(),
            message: message.into(),
            details: None,
        }
    }

    pub fn with_details(
        code: impl Into<String>,
        message: impl Into<String>,
        details: impl Into<String>,
    ) -> Self {
        Self {
            code: code.into(),
            message: message.into(),
            details: Some(details.into()),
        }
    }
}

impl std::fmt::Display for AppError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        write!(f, "[{}] {}", self.code, self.message)
    }
}

impl std::error::Error for AppError {}

impl From<std::io::Error> for AppError {
    fn from(value: std::io::Error) -> Self {
        match value.kind() {
            std::io::ErrorKind::NotFound => AppError::new(
                codes::NOT_FOUND,
                "The requested resource does not exist on this system.",
            ),
            std::io::ErrorKind::PermissionDenied => AppError::new(
                codes::PERMISSION_DENIED,
                "Permission denied. This operation may require administrator privileges.",
            ),
            other => AppError::with_details(
                codes::INTERNAL,
                "An internal I/O error occurred.",
                other.to_string(),
            ),
        }
    }
}

/// Uniform result envelope for every IPC command.
///
/// Rust commands always return a serializable `CommandResult<T>`; they never
/// fail at the IPC boundary itself. Internal failures are captured in the
/// `error` field. This gives the frontend a single, predictable contract.
#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CommandResult<T> {
    pub success: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub data: Option<T>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub error: Option<AppError>,
}

impl<T> CommandResult<T> {
    pub fn ok(data: T) -> Self {
        Self {
            success: true,
            data: Some(data),
            error: None,
        }
    }

    pub fn err(error: AppError) -> Self {
        Self {
            success: false,
            data: None,
            error: Some(error),
        }
    }

    pub fn from_result(result: Result<T, AppError>) -> Self {
        match result {
            Ok(data) => Self::ok(data),
            Err(error) => Self::err(error),
        }
    }
}

/// Convenience alias used by command implementations.
pub type CmdResult<T> = Result<T, AppError>;
