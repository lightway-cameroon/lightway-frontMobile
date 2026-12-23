/** Opérations GraphQL de la gateway (contrat : gateway/src/main/resources/graphql/schema.graphqls). */

export const AUTH_DOCUMENTS = {
  register: `mutation Register($input: RegisterInput!) {
    register(input: $input) { accessToken refreshToken expiresIn }
  }`,
  login: `mutation Login($input: LoginInput!) {
    login(input: $input) { accessToken refreshToken expiresIn }
  }`,
  refresh: `mutation RefreshToken($refreshToken: String!) {
    refreshToken(refreshToken: $refreshToken) { accessToken refreshToken expiresIn }
  }`,
  logout: `mutation Logout($refreshToken: String!) {
    logout(refreshToken: $refreshToken)
  }`,
  requestPasswordReset: `mutation RequestPasswordReset($input: RequestPasswordResetInput!) {
    requestPasswordReset(input: $input)
  }`,
  resetPassword: `mutation ResetPassword($input: ResetPasswordInput!) {
    resetPassword(input: $input)
  }`,
} as const;

export const PROFILE_DOCUMENTS = {
  me: `query Me {
    me { id email name phone }
  }`,
  updateMyProfile: `mutation UpdateMyProfile($input: UpdateProfileInput!) {
    updateMyProfile(input: $input) { id email name phone }
  }`,
} as const;

export const CONSENT_DOCUMENTS = {
  myConsents: `query MyConsents {
    myConsents { purpose accepted textVersion decidedAt }
  }`,
  setConsent: `mutation SetConsent($purpose: ConsentPurpose!, $accepted: Boolean!, $textVersion: String!) {
    setConsent(purpose: $purpose, accepted: $accepted, textVersion: $textVersion) { purpose accepted }
  }`,
} as const;

export interface AuthPayloadDto {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface UserDto {
  id: string;
  email: string;
  name: string;
  phone: string | null;
}

export interface ConsentDto {
  purpose: "LOCALISATION_ARRIERE_PLAN" | "STATISTIQUES_ANONYMES" | "PARTAGE_SCORE_ENTREPRISE";
  accepted: boolean | null;
  textVersion: string | null;
  decidedAt: string | null;
}
