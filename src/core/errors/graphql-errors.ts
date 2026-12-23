import type { AppError, AppErrorCode } from "@/shared/domain/result";
import type { GraphQLFailure } from "@/core/network/graphql";
import { fromHttpError } from "./http-errors";

/** Codes métier renvoyés dans extensions.reason par la gateway et les services. */
const REASON_TO_CODE: Record<string, AppErrorCode> = {
  EMAIL_ALREADY_USED: "EMAIL_TAKEN",
  INVALID_CREDENTIALS: "INVALID_CREDENTIALS",
  ACCOUNT_LOCKED: "ACCOUNT_LOCKED",
  ACCOUNT_SUSPENDED: "ACCOUNT_SUSPENDED",
  INVALID_REFRESH_TOKEN: "UNAUTHORIZED",
  REFRESH_TOKEN_REUSE: "UNAUTHORIZED",
  INVALID_RESET_TOKEN: "INVALID_TOKEN",
  WEAK_PASSWORD: "WEAK_PASSWORD",
  RATE_LIMITED: "RATE_LIMITED",
  USER_NOT_FOUND: "NOT_FOUND",
};

/** Codes génériques de la gateway (extensions.code). */
const CODE_TO_CODE: Record<string, AppErrorCode> = {
  UNAUTHENTICATED: "UNAUTHORIZED",
  NOT_FOUND: "NOT_FOUND",
  RATE_LIMITED: "RATE_LIMITED",
  SERVICE_UNAVAILABLE: "SERVICE_UNAVAILABLE",
};

export function fromGraphQLFailure(failure: GraphQLFailure): AppError {
  if (failure.kind === "transport") return fromHttpError(failure.error);

  const { reason, code } = failure.error.extensions ?? {};
  if (reason && REASON_TO_CODE[reason]) return { code: REASON_TO_CODE[reason] };
  if (code && CODE_TO_CODE[code]) return { code: CODE_TO_CODE[code] };
  return { code: "UNKNOWN" };
}
