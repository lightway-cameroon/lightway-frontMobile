import type { AppError, Result } from "@/shared/domain/result";

export interface Credentials {
  readonly email: string;
  readonly password: string;
}

export interface RegistrationInput extends Credentials {
  readonly name: string;
}

export interface Tokens {
  readonly accessToken: string;
  readonly refreshToken: string;
}

/** Ports d'authentification : UT01 à UT03. */
export interface AuthGateway {
  register(input: RegistrationInput): Promise<Result<Tokens, AppError>>;
  login(credentials: Credentials): Promise<Result<Tokens, AppError>>;
  refresh(refreshToken: string): Promise<Result<Tokens, AppError>>;
  logout(refreshToken: string): Promise<Result<void, AppError>>;
  requestPasswordReset(email: string): Promise<Result<void, AppError>>;
  resetPassword(input: { readonly token: string; readonly newPassword: string }): Promise<Result<void, AppError>>;
}
