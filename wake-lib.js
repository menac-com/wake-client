/**
 * Wake-on-LAN Client Library with HMAC Authentication
 * Core functions for sending authenticated wake requests
 */

import crypto from "crypto";
import https from "https";

// Default configuration - can be overridden
export const DEFAULT_CONFIG = {
  WAKE_SECRET: "4b999f23b5483688632369183152a5d8c6343d250df4c724e74b8b22348b3502",
  CF_CLIENT_ID: "42f861032a315c280912f42c4ceff302.access",
  CF_CLIENT_SECRET: "06da9cdf3b82681b27f4bade8da2bd35f6824f65282d121144f895367cc86b76",
  ENDPOINT: "wake.menac.com.mx",
  PATH: "/wake",
  LOCAL_HOST: "localhost",
  LOCAL_PORT: 8787,
};

/**
 * Get configuration from environment or defaults
 */
export function getConfig() {
  return {
    WAKE_SECRET: process.env.WAKE_SECRET || DEFAULT_CONFIG.WAKE_SECRET,
    CF_CLIENT_ID: process.env.CF_CLIENT_ID || DEFAULT_CONFIG.CF_CLIENT_ID,
    CF_CLIENT_SECRET: process.env.CF_CLIENT_SECRET || DEFAULT_CONFIG.CF_CLIENT_SECRET,
    ENDPOINT: process.env.WAKE_ENDPOINT || DEFAULT_CONFIG.ENDPOINT,
    PATH: process.env.WAKE_PATH || DEFAULT_CONFIG.PATH,
    LOCAL_HOST: process.env.WAKE_LOCAL_HOST || DEFAULT_CONFIG.LOCAL_HOST,
    LOCAL_PORT: process.env.WAKE_LOCAL_PORT ? parseInt(process.env.WAKE_LOCAL_PORT, 10) : DEFAULT_CONFIG.LOCAL_PORT,
  };
}

/**
 * Generate HMAC signature for the request
 * @param {number} timestamp - Unix timestamp in seconds
 * @param {string} secret - HMAC secret key
 * @param {string} path - Request path
 * @returns {string} HMAC signature in format "sha256=<hex>"
 */
export function generateSignature(timestamp, secret, path = "/wake") {
  if (typeof timestamp !== "number" || isNaN(timestamp)) {
    throw new Error("Invalid timestamp");
  }
  if (typeof secret !== "string" || secret.length === 0) {
    throw new Error("Invalid secret");
  }
  if (typeof path !== "string") {
    throw new Error("Invalid path");
  }

  const method = "POST";
  const body = "";
  const payload = `${timestamp}\n${method}\n${path}\n${body}`;
  
  const hmac = crypto.createHmac("sha256", secret);
  hmac.update(payload);
  return `sha256=${hmac.digest("hex")}`;
}

/**
 * Validate if timestamp is within acceptable range
 * @param {number} timestamp - Unix timestamp in seconds
 * @param {number} maxAge - Maximum age in seconds (default: 60)
 * @returns {boolean} True if timestamp is valid
 */
export function isTimestampValid(timestamp, maxAge = 60) {
  if (typeof timestamp !== "number" || isNaN(timestamp)) {
    return false;
  }
  const now = Math.floor(Date.now() / 1000);
  const age = Math.abs(now - timestamp);
  return age <= maxAge;
}

/**
 * Create headers for wake request
 * @param {boolean} local - True for local request (no CF headers), false for remote
 * @param {Object} config - Configuration object
 * @returns {Object} Headers object
 */
export function createHeaders(local = false, config = null) {
  const cfg = config || getConfig();
  const timestamp = Math.floor(Date.now() / 1000);
  const signature = generateSignature(timestamp, cfg.WAKE_SECRET, cfg.PATH);
  
  const headers = {
    "X-Wake-Timestamp": timestamp.toString(),
    "X-Wake-Signature": signature,
  };

  if (!local) {
    headers["CF-Access-Client-Id"] = cfg.CF_CLIENT_ID;
    headers["CF-Access-Client-Secret"] = cfg.CF_CLIENT_SECRET;
  }

  return headers;
}

/**
 * Send wake request
 * @param {boolean} local - Send to local endpoint
 * @param {Object} config - Configuration object
 * @returns {Promise<{statusCode: number, data: string}>}
 */
export async function sendWakeRequest(local = false, config = null) {
  const cfg = config || getConfig();
  const headers = createHeaders(local, cfg);

  return new Promise((resolve, reject) => {
    const handleResponse = (res) => {
      let data = "";
      res.on("data", chunk => data += chunk);
      res.on("end", () => {
        resolve({ statusCode: res.statusCode, data });
      });
    };

    const handleError = (error) => {
      reject(error);
    };

    if (local) {
      import("http").then(http => {
        const req = http.default.request({
          hostname: cfg.LOCAL_HOST,
          port: cfg.LOCAL_PORT,
          path: cfg.PATH,
          method: "POST",
          headers,
        }, handleResponse);
        req.on("error", handleError);
        req.end();
      }).catch(reject);
    } else {
      const req = https.request({
        hostname: cfg.ENDPOINT,
        port: 443,
        path: cfg.PATH,
        method: "POST",
        headers,
      }, handleResponse);
      req.on("error", handleError);
      req.end();
    }
  });
}

/**
 * Main function for CLI usage
 * @param {string[]} args - Command line arguments
 */
export async function main(args = []) {
  const mode = args[0] || "remote";

  if (mode === "--help" || mode === "-h") {
    console.log(`
Wake-on-LAN Client

Usage:
  wake [mode]

Modes:
  remote    Send wake request via internet (default)
  local     Send wake request to localhost (testing)
  --help    Show this help message

Environment Variables:
  WAKE_SECRET        HMAC secret key
  CF_CLIENT_ID       Cloudflare Access client ID
  CF_CLIENT_SECRET   Cloudflare Access client secret
  WAKE_ENDPOINT      Target hostname (default: wake.menac.com.mx)
  WAKE_PATH          Target path (default: /wake)

Examples:
  wake              # Wake remotely
  wake remote       # Wake remotely (explicit)
  wake local        # Test locally
`);
    return;
  }

  try {
    console.log(`Sending wake request to ${mode === "local" ? "local" : "remote"} endpoint...`);
    const result = await sendWakeRequest(mode === "local");
    console.log(`Status: ${result.statusCode}`);
    if (result.data) console.log(`Response: ${result.data}`);
    
    if (result.statusCode !== 200) {
      console.error(`\n❌ Wake request failed with status ${result.statusCode}`);
      process.exit(1);
    }
  } catch (error) {
    console.error(`❌ Request failed: ${error.message}`);
    process.exit(1);
  }
}
