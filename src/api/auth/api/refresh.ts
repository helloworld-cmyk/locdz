import { setStoredTokenExpiry } from "@/global-states/session-store";
import { STORAGE_KEYS, getItem, setItem } from "@/utils/storage";

import { NoAuthClient } from "../../client/no-auth-client";
import { APP_CODE, ApiError, wrapRequest } from "../../types";

export type RefreshPayload = {
  refreshToken: string;
};

export type RefreshResponse = {
  tokenType: string;
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
};

export async function requestNewTokensAPI(
  refreshToken: string
): Promise<RefreshResponse> {
  const response = await NoAuthClient.post<RefreshResponse>(
    "/auth/refresh",
    wrapRequest<RefreshPayload>({ refreshToken })
  );
  return response.data;
}

let refreshPromise: Promise<string> | null = null;

async function refreshAccessTokenOnce(): Promise<string> {
  const refreshToken = getItem(STORAGE_KEYS.refreshToken);
  if (!refreshToken) {
    throw new ApiError(APP_CODE.INVALID_TOKEN, "Chưa có refresh token");
  }

  try {
    const tokens = await requestNewTokensAPI(refreshToken);
    setItem(STORAGE_KEYS.accessToken, tokens.accessToken);
    setItem(STORAGE_KEYS.refreshToken, tokens.refreshToken);
    setStoredTokenExpiry(tokens.expiresIn);
    return tokens.accessToken;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(
      APP_CODE.INVALID_TOKEN,
      "Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại"
    );
  }
}

export function refreshAccessTokenAPI(): Promise<string> {
  if (!refreshPromise) {
    refreshPromise = refreshAccessTokenOnce().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}
