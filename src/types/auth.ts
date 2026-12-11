export interface AuthUser {
  id?: string;
  name: string;
  email?: string | null;
  phone?: string | null;
}

export interface LoginInput {
  identifier: string;
  password: string;
  remember?: boolean;
}
