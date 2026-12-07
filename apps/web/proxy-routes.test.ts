import { describe, expect, it } from "vitest";
import { shouldProxyPath } from "./proxy-routes.mjs";

describe("shouldProxyPath", () => {
  it("proxies the GraphQL endpoint", () => {
    expect(shouldProxyPath("/graphql")).toBe(true);
    expect(shouldProxyPath("/graphql/")).toBe(true);
    expect(shouldProxyPath("/graphqlx")).toBe(false);
  });

  it("proxies the backend health endpoint", () => {
    expect(shouldProxyPath("/health")).toBe(true);
    expect(shouldProxyPath("/health/")).toBe(true);
    expect(shouldProxyPath("/healthz")).toBe(false);
  });

  it("proxies file upload and content but not the files page", () => {
    expect(shouldProxyPath("/files")).toBe(false);
    expect(shouldProxyPath("/files/upload")).toBe(true);
    expect(shouldProxyPath("/files/upload/")).toBe(true);
    expect(shouldProxyPath("/files/12/content")).toBe(true);
    expect(shouldProxyPath("/files/12/content/")).toBe(true);
    expect(shouldProxyPath("/files/12/preview")).toBe(false);
    expect(shouldProxyPath("/files/abc/content")).toBe(false);
  });

  it("proxies the whole outward REST API namespace", () => {
    expect(shouldProxyPath("/api")).toBe(true);
    expect(shouldProxyPath("/api/")).toBe(true);
    expect(shouldProxyPath("/api/health")).toBe(true);
    expect(shouldProxyPath("/api/hooks/example")).toBe(true);
    // The management UI is a separate slug and stays with Next.js.
    expect(shouldProxyPath("/api-console")).toBe(false);
    expect(shouldProxyPath("/api-console/")).toBe(false);
  });

  it("leaves application pages to Next.js", () => {
    expect(shouldProxyPath("/")).toBe(false);
    expect(shouldProxyPath("/login")).toBe(false);
    expect(shouldProxyPath("/signUp")).toBe(false);
    expect(shouldProxyPath("/tasks/1")).toBe(false);
  });
});
