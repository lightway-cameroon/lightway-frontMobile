import { fromGraphQLFailure } from "@/core/errors/graphql-errors";
import type { GraphQLClient } from "@/core/network/graphql";
import { err, ok } from "@/shared/domain/result";
import type { AuthGateway, Tokens } from "../../domain/ports/auth-gateway";
import { AUTH_DOCUMENTS, AuthPayloadDto } from "./graphql-documents";

const toTokens = (payload: AuthPayloadDto): Tokens => ({
  accessToken: payload.accessToken,
  refreshToken: payload.refreshToken,
});

export function createGraphQLAuthGateway(gql: GraphQLClient): AuthGateway {
  return {
    async register(input) {
      const result = await gql.execute<{ register: AuthPayloadDto }>(AUTH_DOCUMENTS.register, {
        input: { email: input.email, password: input.password, name: input.name },
      });
      return result.ok ? ok(toTokens(result.value.register)) : err(fromGraphQLFailure(result.error));
    },

    async login(credentials) {
      const result = await gql.execute<{ login: AuthPayloadDto }>(AUTH_DOCUMENTS.login, {
        input: { email: credentials.email, password: credentials.password },
      });
      return result.ok ? ok(toTokens(result.value.login)) : err(fromGraphQLFailure(result.error));
    },

    async refresh(refreshToken) {
      const result = await gql.execute<{ refreshToken: AuthPayloadDto }>(AUTH_DOCUMENTS.refresh, { refreshToken });
      return result.ok ? ok(toTokens(result.value.refreshToken)) : err(fromGraphQLFailure(result.error));
    },

    async logout(refreshToken) {
      const result = await gql.execute<{ logout: boolean }>(AUTH_DOCUMENTS.logout, { refreshToken });
      return result.ok ? ok(undefined) : err(fromGraphQLFailure(result.error));
    },

    async requestPasswordReset(email) {
      const result = await gql.execute<{ requestPasswordReset: boolean }>(AUTH_DOCUMENTS.requestPasswordReset, {
        input: { email },
      });
      return result.ok ? ok(undefined) : err(fromGraphQLFailure(result.error));
    },

    async resetPassword({ token, newPassword }) {
      const result = await gql.execute<{ resetPassword: boolean }>(AUTH_DOCUMENTS.resetPassword, {
        input: { token, newPassword },
      });
      return result.ok ? ok(undefined) : err(fromGraphQLFailure(result.error));
    },
  };
}
