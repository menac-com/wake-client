# Wake-on-LAN Client

Simple client to wake your machine from anywhere using secure HMAC authentication.

## ✨ Features

- 🔒 **Secure HMAC-SHA256 authentication** with timestamp validation
- 🌐 **Works from anywhere** via Cloudflare Tunnel
- 🚀 **One-line install** on Mac, Linux, or WSL2
- 📦 **No dependencies** except Node.js
- 🔑 **Environment variable support** for custom configs

## 🚀 Quick Start

### Install

```bash
git clone <your-repo-url> wake-client
cd wake-client
chmod +x install.sh
./install.sh
source ~/.zshrc  # or ~/.bashrc or ~/.bash_profile
```

### Use

```bash
wake              # Wake your machine remotely
wake local        # Test locally (if on the same network)
wake-help         # Show help
```

## 📋 Requirements

- **Node.js** 16+ (installer will help you install it on Mac)
- Internet connection
- The HMAC secret (pre-configured for your setup)

## 🔧 Installation Details

The installer will:
1. Check for Node.js (and help install on Mac if missing)
2. Make the wake script executable
3. Add `wake` alias to your shell config
4. Verify everything works

### Manual Installation

If you prefer manual setup:

```bash
# 1. Clone or download this repository
cd wake-client

# 2. Make executable
chmod +x wake.js

# 3. Add to your shell config (~/.zshrc, ~/.bashrc, or ~/.bash_profile):
alias wake='node /path/to/wake-client/wake.js'
alias wake-help='node /path/to/wake-client/wake.js --help'

# 4. Reload shell
source ~/.zshrc  # or your shell config file
```

## 🎯 Usage Examples

### Basic Wake
```bash
wake
```

### Test Locally
```bash
wake local
```

### Custom Configuration
```bash
# Use custom secret
WAKE_SECRET="your-secret-here" wake

# Use custom endpoint
WAKE_ENDPOINT="custom.domain.com" WAKE_PATH="/custom-path" wake
```

## 🔒 Security

This client uses **HMAC-SHA256** authentication with the following security features:

- ✅ Cryptographic signature of each request
- ✅ Timestamp validation (±60 second window)
- ✅ Prevents replay attacks
- ✅ No credentials stored in transit
- ✅ Cloudflare Tunnel encryption

### Secret Management

The HMAC secret is embedded in the client for convenience. For additional security:

1. **Environment Variable**: Set `WAKE_SECRET` environment variable
2. **Config File**: Create a `.env` file (not tracked in git)
3. **Keychain**: Use your system's keychain/credential manager

## 🌍 Platform Support

| Platform | Status | Notes |
|----------|--------|-------|
| macOS (Intel/Apple Silicon) | ✅ Tested | Installer includes Homebrew setup |
| Linux (Ubuntu/Debian) | ✅ Tested | Use apt to install Node.js |
| WSL2 | ✅ Tested | Works in Ubuntu on Windows |
| Windows | ⚠️ Manual | Install Node.js, run `node wake.js` |

## 📝 Configuration

Default configuration (can be overridden with environment variables):

```javascript
WAKE_SECRET        = "<your-hmac-secret>"
CF_CLIENT_ID       = "<your-cloudflare-client-id>"
CF_CLIENT_SECRET   = "<your-cloudflare-client-secret>"
WAKE_ENDPOINT      = "wake.menac.com.mx"
WAKE_PATH          = "/wake"
```

## 🐛 Troubleshooting

### Command not found: wake
```bash
# Reload your shell config
source ~/.zshrc  # or ~/.bashrc

# Or restart your terminal
```

### Status 401 Unauthorized
- Check that WAKE_SECRET matches the server
- Verify system clock is accurate (timestamp validation)

### Status 302 Redirect
- Cloudflare Access policy may need adjustment
- Check CF_CLIENT_ID and CF_CLIENT_SECRET

### Connection timeout
- Check internet connection
- Verify endpoint is reachable: `curl https://wake.menac.com.mx/wake`

## 📚 Advanced

### Add to PATH (Alternative to alias)

```bash
# Copy to a bin directory
sudo cp wake.js /usr/local/bin/wake
sudo chmod +x /usr/local/bin/wake
```

### Using from Scripts

```javascript
// In Node.js scripts
import { exec } from 'child_process';

exec('wake', (error, stdout, stderr) => {
  if (error) {
    console.error(`Error: ${error.message}`);
    return;
  }
  console.log(stdout);
});
```

```bash
# In shell scripts
#!/bin/bash
if wake; then
  echo "Wake request sent successfully"
else
  echo "Wake request failed"
  exit 1
fi
```

## 🔄 Updates

To update to the latest version:

```bash
cd wake-client
git pull
./install.sh  # Re-run installer if needed
```

## 📦 Files

- `wake.js` - Main client script
- `install.sh` - Installation script
- `README.md` - This file

## 🤝 Contributing

This is a personal project, but suggestions are welcome!

## 📄 License

MIT License - Feel free to use and modify

## 🎯 System Architecture

```
Your Mac/Linux
    │
    │ wake command
    ↓
wake.js (HMAC signature)
    │
    │ HTTPS + Cloudflare Access
    ↓
Cloudflare Tunnel
    │
    │ Encrypted tunnel
    ↓
wake-relay.js (Workstation - localhost:8787)
    │ HMAC verification
    ↓
wakeonlan command
    │
    │ Magic packet
    ↓
Target Machine (MAC: 08:BF:B8:3F:C0:11)
```

---

**Created:** November 2, 2025  
**Endpoint:** wake.menac.com.mx  
**Security:** HMAC-SHA256 + Timestamp validation
