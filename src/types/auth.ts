/**
 * Shared auth-related types.
 */

export interface User {
  name: string;
  email: string;
  picture: string;
  googleId: string;
}

export interface AuthState {
  user: User | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  login: (token: string) => Promise<void>;
  logout: () => void;
}
