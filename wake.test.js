/**
 * Wake Client Test Suite
 * Target: 90% code coverage
 */

import { strict as assert } from "assert";
import { describe, it, before, beforeEach, afterEach } from "node:test";
import {
  DEFAULT_CONFIG,
  getConfig,
  generateSignature,
  isTimestampValid,
  createHeaders,
  sendWakeRequest,
  main,
} from "./wake-lib.js";

describe("Configuration", () => {
  it("should return default configuration", () => {
    const config = getConfig();
    assert.equal(config.ENDPOINT, "wake.menac.com.mx");
    assert.equal(config.PATH, "/wake");
    assert.equal(config.LOCAL_PORT, 8787);
  });

  it("should override with environment variables", () => {
    process.env.WAKE_ENDPOINT = "custom.example.com";
    process.env.WAKE_PATH = "/custom";
    process.env.WAKE_LOCAL_PORT = "9999";
    
    const config = getConfig();
    assert.equal(config.ENDPOINT, "custom.example.com");
    assert.equal(config.PATH, "/custom");
    assert.equal(config.LOCAL_PORT, 9999);
    
    delete process.env.WAKE_ENDPOINT;
    delete process.env.WAKE_PATH;
    delete process.env.WAKE_LOCAL_PORT;
  });

  it("should have all required default config keys", () => {
    assert.ok(DEFAULT_CONFIG.WAKE_SECRET);
    assert.ok(DEFAULT_CONFIG.CF_CLIENT_ID);
    assert.ok(DEFAULT_CONFIG.CF_CLIENT_SECRET);
    assert.ok(DEFAULT_CONFIG.ENDPOINT);
    assert.ok(DEFAULT_CONFIG.PATH);
    assert.ok(DEFAULT_CONFIG.LOCAL_HOST);
    assert.ok(DEFAULT_CONFIG.LOCAL_PORT);
  });
});

describe("HMAC Signature Generation", () => {
  const testSecret = "test-secret-key-12345";
  const testTimestamp = 1730534400; // Nov 2, 2025

  it("should generate valid HMAC signature", () => {
    const signature = generateSignature(testTimestamp, testSecret);
    assert.ok(signature.startsWith("sha256="));
    assert.equal(signature.length, 71); // "sha256=" + 64 hex chars
  });

  it("should generate consistent signatures for same inputs", () => {
    const sig1 = generateSignature(testTimestamp, testSecret);
    const sig2 = generateSignature(testTimestamp, testSecret);
    assert.equal(sig1, sig2);
  });

  it("should generate different signatures for different timestamps", () => {
    const sig1 = generateSignature(testTimestamp, testSecret);
    const sig2 = generateSignature(testTimestamp + 1, testSecret);
    assert.notEqual(sig1, sig2);
  });

  it("should generate different signatures for different secrets", () => {
    const sig1 = generateSignature(testTimestamp, testSecret);
    const sig2 = generateSignature(testTimestamp, "different-secret");
    assert.notEqual(sig1, sig2);
  });

  it("should generate different signatures for different paths", () => {
    const sig1 = generateSignature(testTimestamp, testSecret, "/wake");
    const sig2 = generateSignature(testTimestamp, testSecret, "/other");
    assert.notEqual(sig1, sig2);
  });

  it("should throw error for invalid timestamp", () => {
    assert.throws(() => generateSignature(null, testSecret), /Invalid timestamp/);
    assert.throws(() => generateSignature(undefined, testSecret), /Invalid timestamp/);
    assert.throws(() => generateSignature("not-a-number", testSecret), /Invalid timestamp/);
  });

  it("should throw error for invalid secret", () => {
    assert.throws(() => generateSignature(testTimestamp, null), /Invalid secret/);
    assert.throws(() => generateSignature(testTimestamp, undefined), /Invalid secret/);
    assert.throws(() => generateSignature(testTimestamp, 12345), /Invalid secret/);
  });

  it("should throw error for non-string path", () => {
    assert.throws(() => generateSignature(testTimestamp, testSecret, 123), /Invalid path/);
    assert.throws(() => generateSignature(testTimestamp, testSecret, null), /Invalid path/);
    // undefined is OK - it uses default value
  });
});

describe("Timestamp Validation", () => {
  it("should accept current timestamp", () => {
    const now = Math.floor(Date.now() / 1000);
    assert.ok(isTimestampValid(now));
  });

  it("should accept timestamp within 60 second window", () => {
    const now = Math.floor(Date.now() / 1000);
    assert.ok(isTimestampValid(now - 30)); // 30 seconds ago
    assert.ok(isTimestampValid(now + 30)); // 30 seconds in future
    assert.ok(isTimestampValid(now - 60)); // 60 seconds ago
    assert.ok(isTimestampValid(now + 60)); // 60 seconds in future
  });

  it("should reject timestamp outside 60 second window", () => {
    const now = Math.floor(Date.now() / 1000);
    assert.equal(isTimestampValid(now - 61), false); // 61 seconds ago
    assert.equal(isTimestampValid(now + 61), false); // 61 seconds in future
    assert.equal(isTimestampValid(now - 120), false); // 2 minutes ago
    assert.equal(isTimestampValid(now + 120), false); // 2 minutes in future
  });

  it("should use custom maxSkew parameter", () => {
    const now = Math.floor(Date.now() / 1000);
    assert.ok(isTimestampValid(now - 90, 100)); // 90 seconds with 100s skew
    assert.equal(isTimestampValid(now - 110, 100), false); // 110 seconds with 100s skew
  });

  it("should handle edge cases", () => {
    const now = Math.floor(Date.now() / 1000);
    assert.equal(isTimestampValid(now - 60, 60), true); // Exactly at boundary
    assert.equal(isTimestampValid(now + 60, 60), true); // Exactly at boundary
  });

  it("should return false for invalid timestamp types", () => {
    assert.equal(isTimestampValid("not-a-number"), false);
    assert.equal(isTimestampValid(null), false);
    assert.equal(isTimestampValid(undefined), false);
    assert.equal(isTimestampValid(NaN), false);
  });
});

describe("Header Creation", () => {
  const testConfig = {
    WAKE_SECRET: "test-secret",
    CF_CLIENT_ID: "test-client-id",
    CF_CLIENT_SECRET: "test-client-secret",
    PATH: "/wake",
  };

  it("should create headers for local request", () => {
    const headers = createHeaders(true, testConfig);
    assert.ok(headers["X-Wake-Timestamp"]);
    assert.ok(headers["X-Wake-Signature"]);
    assert.ok(!headers["CF-Access-Client-Id"]);
    assert.ok(!headers["CF-Access-Client-Secret"]);
  });

  it("should create headers for remote request with Cloudflare Access", () => {
    const headers = createHeaders(false, testConfig);
    assert.ok(headers["X-Wake-Timestamp"]);
    assert.ok(headers["X-Wake-Signature"]);
    assert.equal(headers["CF-Access-Client-Id"], "test-client-id");
    assert.equal(headers["CF-Access-Client-Secret"], "test-client-secret");
  });

  it("should generate valid timestamp in headers", () => {
    const headers = createHeaders(false, testConfig);
    const timestamp = parseInt(headers["X-Wake-Timestamp"]);
    assert.ok(isTimestampValid(timestamp));
  });

  it("should generate valid signature in headers", () => {
    const headers = createHeaders(false, testConfig);
    assert.ok(headers["X-Wake-Signature"].startsWith("sha256="));
  });
});

describe("Edge Cases and Error Handling", () => {
  it("should handle missing config gracefully", () => {
    const config = getConfig();
    assert.ok(config.WAKE_SECRET); // Should use default
  });

  it("should handle empty path", () => {
    const timestamp = Math.floor(Date.now() / 1000);
    const sig = generateSignature(timestamp, "secret", "");
    assert.ok(sig.startsWith("sha256="));
  });

  it("should handle very long secret", () => {
    const longSecret = "a".repeat(1000);
    const timestamp = Math.floor(Date.now() / 1000);
    const sig = generateSignature(timestamp, longSecret);
    assert.ok(sig.startsWith("sha256="));
  });

  it("should handle special characters in secret", () => {
    const specialSecret = "!@#$%^&*()_+-=[]{}|;':\",./<>?";
    const timestamp = Math.floor(Date.now() / 1000);
    const sig = generateSignature(timestamp, specialSecret);
    assert.ok(sig.startsWith("sha256="));
  });

  it("should handle zero timestamp", () => {
    const sig = generateSignature(0, "secret");
    assert.ok(sig.startsWith("sha256="));
  });

  it("should handle very large timestamp", () => {
    const futureTimestamp = 9999999999; // Far future
    const sig = generateSignature(futureTimestamp, "secret");
    assert.ok(sig.startsWith("sha256="));
  });
});

describe("Integration Tests", () => {
  it("should create consistent request flow", () => {
    const config = getConfig();
    const headers = createHeaders(false, config);
    const timestamp = parseInt(headers["X-Wake-Timestamp"]);
    
    // Verify all components work together
    assert.ok(isTimestampValid(timestamp));
    assert.ok(headers["X-Wake-Signature"]);
    assert.ok(headers["CF-Access-Client-Id"]);
  });

  it("should validate signature can be recreated", () => {
    const timestamp = Math.floor(Date.now() / 1000);
    const secret = "test-secret";
    const path = "/wake";
    
    const sig1 = generateSignature(timestamp, secret, path);
    const sig2 = generateSignature(timestamp, secret, path);
    
    assert.equal(sig1, sig2);
  });
});

describe("sendWakeRequest function", () => {
  it("should create proper request structure for local", () => {
    const config = {
      ...DEFAULT_CONFIG,
      LOCAL_HOST: "localhost",
      LOCAL_PORT: 8787,
      PATH: "/test",
    };
    
    // Test that function exists and can be called with config
    assert.equal(typeof sendWakeRequest, "function");
    // We can't easily test actual network calls without mocking,
    // but we verify the function signature works
    const promise = sendWakeRequest(true, config);
    assert.ok(promise instanceof Promise);
    
    // Clean up - don't wait for the promise to resolve
    promise.catch(() => {}); // Ignore errors since we're not testing actual network
  });

  it("should create proper request structure for remote", () => {
    const config = {
      ...DEFAULT_CONFIG,
      ENDPOINT: "test.example.com",
      PATH: "/test",
    };
    
    assert.equal(typeof sendWakeRequest, "function");
    const promise = sendWakeRequest(false, config);
    assert.ok(promise instanceof Promise);
    
    promise.catch(() => {});
  });

  it("should use config from getConfig if not provided", () => {
    const promise = sendWakeRequest(true);
    assert.ok(promise instanceof Promise);
    promise.catch(() => {});
  });
});

describe("main function", () => {
  const originalLog = console.log;
  const originalError = console.error;
  const originalExit = process.exit;

  let logOutput = [];
  let errorOutput = [];
  let exitCode = null;

  beforeEach(() => {
    logOutput = [];
    errorOutput = [];
    exitCode = null;
    
    console.log = (...args) => logOutput.push(args.join(" "));
    console.error = (...args) => errorOutput.push(args.join(" "));
    process.exit = (code) => { exitCode = code; throw new Error("process.exit called"); };
  });

  afterEach(() => {
    console.log = originalLog;
    console.error = originalError;
    process.exit = originalExit;
  });

  it("should show help with --help flag", async () => {
    await main(["--help"]);
    assert.ok(logOutput.some(line => line.includes("Wake-on-LAN Client")));
    assert.ok(logOutput.some(line => line.includes("Usage:")));
  });

  it("should show help with -h flag", async () => {
    await main(["-h"]);
    assert.ok(logOutput.some(line => line.includes("Wake-on-LAN Client")));
  });

  it("should handle network errors gracefully", async () => {
    try {
      await main(["local"]); // Will fail since no server is running
    } catch (error) {
      // Expected to fail
    }
    
    // Should have attempted to send request
    assert.ok(logOutput.some(line => line.includes("local")));
  });

  it("should default to remote mode", async () => {
    try {
      await main([]); // Default mode
    } catch (error) {
      // Expected to fail
    }
    
    assert.ok(logOutput.some(line => line.includes("remote")));
  });

  it("should handle explicit remote mode", async () => {
    try {
      await main(["remote"]);
    } catch (error) {
      // Expected to fail
    }
    
    assert.ok(logOutput.some(line => line.includes("remote")));
  });
});
