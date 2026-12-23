import { fromGraphQLFailure } from "@/core/errors/graphql-errors";
import type { GraphQLClient } from "@/core/network/graphql";
import { err, ok } from "@/shared/domain/result";
import type { AccountProfile, Profile, ProfilePatch } from "../../domain/entities/account";
import type { ProfileRepository } from "../../domain/ports/profile-repository";
import { PROFILE_DOCUMENTS, UserDto } from "./graphql-documents";

const toProfile = (user: UserDto): Profile => ({ name: user.name, phone: user.phone });

export function createGraphQLProfileRepository(gql: GraphQLClient): ProfileRepository {
  return {
    async get() {
      const result = await gql.execute<{ me: UserDto }>(PROFILE_DOCUMENTS.me, {}, true);
      if (!result.ok) return err(fromGraphQLFailure(result.error));
      const user = result.value.me;
      const accountProfile: AccountProfile = {
        account: { id: user.id, email: user.email },
        profile: toProfile(user),
      };
      return ok(accountProfile);
    },

    async update(patch: ProfilePatch) {
      const result = await gql.execute<{ updateMyProfile: UserDto }>(
        PROFILE_DOCUMENTS.updateMyProfile,
        { input: patch },
        true,
      );
      return result.ok ? ok(toProfile(result.value.updateMyProfile)) : err(fromGraphQLFailure(result.error));
    },
  };
}
