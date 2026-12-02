export class DomainError extends Error {
  public readonly code: string;

  constructor(message: string, code = "DOMAIN_ERROR") {
    super(message);
    this.name = "DomainError";
    this.code = code;
  }
}

export class ValidationError extends DomainError {
  public readonly details: string[];

  constructor(message: string, details: string[] = []) {
    super(message, "VALIDATION_ERROR");
    this.name = "ValidationError";
    this.details = details;
  }
}

export class TournamentConfigurationError extends ValidationError {
  public readonly fieldErrors: Record<string, string>;

  constructor(
    message: string,
    fieldErrors: Record<string, string>,
    details: string[] = Object.values(fieldErrors)
  ) {
    super(message, details);
    this.name = "TournamentConfigurationError";
    this.fieldErrors = fieldErrors;
  }
}

export class InvalidStateTransitionError extends DomainError {
  constructor(message: string) {
    super(message, "INVALID_STATE_TRANSITION");
    this.name = "InvalidStateTransitionError";
  }
}

export class ConcurrencyConflictError extends DomainError {
  constructor(message: string) {
    super(message, "CONCURRENCY_CONFLICT");
    this.name = "ConcurrencyConflictError";
  }
}

export class AuthorizationError extends DomainError {
  constructor(message: string) {
    super(message, "AUTHORIZATION_ERROR");
    this.name = "AuthorizationError";
  }
}

export class AuthenticationError extends DomainError {
  constructor(message = "Credenciales inválidas o sesión no autenticada.") {
    super(message, "AUTHENTICATION_ERROR");
    this.name = "AuthenticationError";
  }
}

export class TwoFactorRequiredError extends DomainError {
  public readonly challengeId?: string;

  constructor(
    message = "Se requiere verificación de doble factor (2FA) para completar el acceso.",
    challengeId?: string
  ) {
    super(message, "TWO_FACTOR_REQUIRED");
    this.name = "TwoFactorRequiredError";
    this.challengeId = challengeId;
  }
}

export class InvalidTwoFactorCodeError extends DomainError {
  public readonly attemptsRemaining?: number;

  constructor(
    message = "Código de doble factor inválido o expirado.",
    attemptsRemaining?: number
  ) {
    super(message, "INVALID_TWO_FACTOR_CODE");
    this.name = "InvalidTwoFactorCodeError";
    this.attemptsRemaining = attemptsRemaining;
  }
}
