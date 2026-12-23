/** Identité du conducteur (UT01, UT02). */
export interface Account {
  readonly id: string;
  readonly email: string;
}

/** Profil modifiable (UT04). Le backend ne porte que le nom et le téléphone. */
export interface Profile {
  readonly name: string;
  readonly phone: string | null;
}

export type ProfilePatch = Partial<Pick<Profile, "name" | "phone">>;

export interface AccountProfile {
  readonly account: Account;
  readonly profile: Profile;
}
