#!/usr/bin/env node
/**
 * Wake-on-LAN Client with HMAC Authentication
 * Sends authenticated wake requests to wake.menac.com.mx
 */

import crypto from "crypto";
import https from "https";

// Configuration - can be overridden by environment variables
const CONFIG = {
  WAKE_SECRET: process.env.WAKE_SECRET || "4b999f23b5483688632369183152a5d8c6343d250df4c724e74b8b22348b3502",
  CF_CLIENT_ID: process.env.CF_CLIENT_ID || "42f861032a315c280912f42c4ceff302.access",
  CF_CLIENT_SECRET: process.env.CF_CLIENT_SECRET || "06da9cdf3b82681b27f4bade8da2bd35f6824f65282d121144f895367cc86b76",
  ENDPOINT: process.env.WAKE_ENDPOINT || "wake.menac.com.mx",
  PATH: process.env.WAKE_PATH || "/wake",
};

/**
 * Generate HMAC signature for the request
 */
function generateSignature(timestamp) {
  const method = "POST";
  const path = CONFIG.PATH;
  const body = "";
  const payload = `${timestamp}\n${method}\n${path}\n${body}`;
  
  const hmac = crypto.createHmac("sha256", CONFIG.WAKE_SECRET);
  hmac.update(payload);
  return `sha256=${hmac.digest("hex")}`;
}

/**
 * Send wake request
 */
async function sendWake(local = false) {
  const timestamp = Math.floor(Date.now() / 1000);
  const signature = generateSignature(timestamp);
  
  const headers = {
    "X-Wake-Timestamp": timestamp.toString(),
    "X-Wake-Signature": signature,
  };

  if (local) {
    console.log("Sending wake request to local endpoint...");
    const http = await import("http");
    const req = http.default.request({
      hostname: "localhost",
      port: 8787,
      path: CONFIG.PATH,
      method: "POST",
      headers,
    }, handleResponse);
    req.on("error", handleError);
    req.end();
  } else {
    console.log("Sending wake request to remote endpoint (via Cloudflare)...");
    headers["CF-Access-Client-Id"] = CONFIG.CF_CLIENT_ID;
    headers["CF-Access-Client-Secret"] = CONFIG.CF_CLIENT_SECRET;
    
    const req = https.request({
      hostname: CONFIG.ENDPOINT,
      port: 443,
      path: CONFIG.PATH,
      method: "POST",
      headers,
    }, handleResponse);
    req.on("error", handleError);
    req.end();
  }
}

function handleResponse(res) {
  let data = "";
  res.on("data", chunk => data += chunk);
  res.on("end", () => {
    console.log(`Status: ${res.statusCode}`);
    if (data) console.log(`Response: ${data}`);
    
    if (res.statusCode !== 200) {
      console.error(`\n❌ Wake request failed with status ${res.statusCode}`);
      process.exit(1);
    }
  });
}

function handleError(error) {
  console.error(`❌ Request failed: ${error.message}`);
  process.exit(1);
}

// Parse command line arguments
const args = process.argv.slice(2);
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
  process.exit(0);
}

sendWake(mode === "local");
