import { describe, expect, it } from "vitest";
import { apiUrl, ConfigError, dataMode } from "./config.server";

describe("dataMode", () => {
  it("follows SEVENT_DATA_MODE when set", () => {
    expect(dataMode({ SEVENT_DATA_MODE: "mock", SEVENT_API_URL: "http://api:8080/api" })).toBe(
      "mock",
    );
    expect(dataMode({ SEVENT_DATA_MODE: " API " })).toBe("api");
  });

  it("uses the API when only SEVENT_API_URL is configured", () => {
    expect(dataMode({ SEVENT_API_URL: "http://api:8080/api" })).toBe("api");
    expect(dataMode({})).toBe("mock");
    expect(dataMode({ NODE_ENV: "development" })).toBe("mock");
  });

  it("refuses to fall back to mock in production (issue #25)", () => {
    expect(() => dataMode({ NODE_ENV: "production" })).toThrow(ConfigError);
    expect(() => dataMode({ NODE_ENV: "production", SEVENT_API_URL: "  " })).toThrow(
      /SEVENT_API_URL/,
    );
    expect(dataMode({ NODE_ENV: "production", SEVENT_DATA_MODE: "mock" })).toBe("mock");
    expect(dataMode({ NODE_ENV: "production", SEVENT_API_URL: "http://api:8080/api" })).toBe("api");
  });

  it("rejects unknown modes", () => {
    expect(() => dataMode({ SEVENT_DATA_MODE: "live" })).toThrow(ConfigError);
  });
});

describe("apiUrl", () => {
  it("keeps the /api prefix and drops trailing slashes", () => {
    expect(apiUrl({ SEVENT_API_URL: "http://api:8080/api/" })).toBe("http://api:8080/api");
    expect(apiUrl({ SEVENT_API_URL: "https://sevent.example.com/api" })).toBe(
      "https://sevent.example.com/api",
    );
  });

  it("explains missing or invalid values", () => {
    expect(() => apiUrl({})).toThrow(/SEVENT_API_URL/);
    expect(() => apiUrl({ SEVENT_API_URL: "localhost:8080" })).toThrow(ConfigError);
    expect(() => apiUrl({ SEVENT_API_URL: "ftp://api/api" })).toThrow(ConfigError);
  });
});
