/**
 * Auth-related API calls. Isolated for testability.
 */

import type { User } from "../types";

const USERINFO_URL = "https://www.googleapis.com/oauth2/v3/userinfo";

export interface UserInfoResponse {
  name: string;
  email: string;
  picture: string;
  sub: string;
}

function assertUserInfo(data: unknown): asserts data is UserInfoResponse {
  if (
    typeof data !== "object" ||
    data == null ||
    typeof (data as UserInfoResponse).name !== "string" ||
    typeof (data as UserInfoResponse).email !== "string" ||
    typeof (data as UserInfoResponse).picture !== "string" ||
    typeof (data as UserInfoResponse).sub !== "string"
  ) {
    throw new Error("Invalid user info response");
  }
}

/**
 * Fetch user profile from Google OAuth2 userinfo.
 */
export async function fetchUserInfo(accessToken: string): Promise<User> {
  const res = await fetch(USERINFO_URL, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) throw new Error("Failed to fetch user info");
  const data: unknown = await res.json();
  assertUserInfo(data);
  return {
    name: data.name,
    email: data.email,
    picture: data.picture,
    googleId: data.sub,
  };
}
