export type UserRole = 'USER' | 'ADMIN';

export type AuthenticatedUser = {
  sub: string;
  name: string;
  email: string;
  role: UserRole;
};
