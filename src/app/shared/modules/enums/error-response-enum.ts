enum ErrorResponseEnum {
    AuthorizationRequired = "authorization_required",
    PasswordChangeRequired = "password_change_required",
    InvalidToken = "invalid_token",
    InvalidCredentials = "invalid_credentials",
    InactiveUser = "inactive_user",
    UserLogged = "user_logged",
    PermissionDenied = "permission_denied"
}

export default ErrorResponseEnum;