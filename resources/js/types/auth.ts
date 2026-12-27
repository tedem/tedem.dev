export type User = {
  id: number;
  name: string;
  email: string;
  email_verified_at: string | null;
  /** May manage posts (see the `manage-posts` gate). */
  is_admin: boolean;
  created_at: string;
  updated_at: string;
  [key: string]: unknown;
};

export type Auth = {
  user: User;
};

export type Passkey = {
  id: number;
  name: string;
  authenticator: string | null;
  created_at_diff: string;
  last_used_at_diff: string | null;
};
