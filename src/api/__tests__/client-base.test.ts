import { describe, expect, it } from "vitest";

import { API_BASE_URL, API_ROOT_URL, CLIENT_CONFIG } from "../client/base";
import { AuthClient } from "../client/auth-client";
import { NoAuthClient } from "../client/no-auth-client";

describe("api client base/config", () => {
  it("API_ROOT_URL không có dấu / cuối và là URL http", () => {
    expect(API_ROOT_URL.startsWith("http")).toBe(true);
    expect(API_ROOT_URL.endsWith("/")).toBe(false);
    expect(API_ROOT_URL).not.toMatch(/\/+$/);
  });

  it("API_BASE_URL trùng API_ROOT_URL", () => {
    expect(API_BASE_URL).toBe(API_ROOT_URL);
  });

  it("CLIENT_CONFIG gắn baseURL, timeout 15s và Content-Type JSON", () => {
    expect(CLIENT_CONFIG.baseURL).toBe(API_BASE_URL);
    expect(CLIENT_CONFIG.timeout).toBe(15000);
    expect(
      (CLIENT_CONFIG.headers as Record<string, string>)["Content-Type"],
    ).toBe("application/json");
  });

  it("AuthClient và NoAuthClient là 2 instance độc lập cùng baseURL", () => {
    expect(AuthClient).not.toBe(NoAuthClient);
    expect(AuthClient.defaults.baseURL).toBe(API_BASE_URL);
    expect(NoAuthClient.defaults.baseURL).toBe(API_BASE_URL);
  });
});
