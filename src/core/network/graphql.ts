import { err, ok, Result } from "@/shared/domain/result";
import type { HttpClient, HttpError } from "./http-client";

export interface GraphQLErrorItem {
  readonly message: string;
  readonly extensions?: {
    readonly code?: string;
    readonly reason?: string;
    readonly fields?: readonly { readonly field: string; readonly message: string }[];
  };
}

export type GraphQLFailure =
  | { readonly kind: "transport"; readonly error: HttpError }
  | { readonly kind: "graphql"; readonly error: GraphQLErrorItem };

interface GraphQLResponse<T> {
  readonly data?: T | null;
  readonly errors?: readonly GraphQLErrorItem[];
}

/** Client GraphQL minimal au-dessus du client HTTP : un seul endpoint, POST /graphql. */
export function createGraphQLClient(http: HttpClient) {
  return {
    async execute<T>(
      query: string,
      variables: Record<string, unknown> = {},
      authenticated = false,
    ): Promise<Result<T, GraphQLFailure>> {
      const res = await http.request<GraphQLResponse<T>>({
        method: "POST",
        path: "/graphql",
        body: { query, variables },
        authenticated,
      });
      if (!res.ok) return err({ kind: "transport", error: res.error });

      const body = res.value;
      if (body.errors && body.errors.length > 0) return err({ kind: "graphql", error: body.errors[0] });
      if (body.data == null) return err({ kind: "graphql", error: { message: "Réponse GraphQL vide" } });
      return ok(body.data);
    },
  };
}

export type GraphQLClient = ReturnType<typeof createGraphQLClient>;
