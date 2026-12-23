import { fromGraphQLFailure } from "@/core/errors/graphql-errors";
import type { GraphQLClient } from "@/core/network/graphql";
import { err, ok } from "@/shared/domain/result";
import type { Consent, ConsentPurpose } from "../../domain/entities/consent";
import type { ConsentRepository } from "../../domain/ports/consent-repository";
import { CONSENT_DOCUMENTS, ConsentDto } from "./graphql-documents";

export function createGraphQLConsentRepository(gql: GraphQLClient): ConsentRepository {
  return {
    async list() {
      const result = await gql.execute<{ myConsents: ConsentDto[] }>(CONSENT_DOCUMENTS.myConsents, {}, true);
      if (!result.ok) return err(fromGraphQLFailure(result.error));
      const history: Consent[] = result.value.myConsents.map((dto) => ({
        purpose: dto.purpose,
        accepted: dto.accepted ?? false,
        textVersion: dto.textVersion ?? "",
        decidedAt: dto.decidedAt ?? "",
      }));
      return ok(history);
    },

    async record({ purpose, accepted, textVersion }: { purpose: ConsentPurpose; accepted: boolean; textVersion: string }) {
      // Le serveur ajoute une entrée à l'historique : rien n'est écrasé.
      const result = await gql.execute(CONSENT_DOCUMENTS.setConsent, { purpose, accepted, textVersion }, true);
      return result.ok ? ok(undefined) : err(fromGraphQLFailure(result.error));
    },
  };
}
