# Setting Up Wake Client on Your Mac

## Quick Setup (3 steps)

### 1. Copy the repository to your Mac

```bash
# Option A: If you have git access to this machine
scp -r sabas@workstation:~/wake-client ~/wake-client

# Option B: Create a GitHub/GitLab repo and clone
# (see instructions below)

# Option C: Manual copy
# Just copy these files to your Mac:
#   - wake.js
#   - install.sh  
#   - README.md
#   - package.json
```

### 2. Run the installer

```bash
cd ~/wake-client
chmod +x install.sh
./install.sh
```

The installer will:
- Check if Node.js is installed (and help install it on Mac)
- Add `wake` command to your shell
- Set everything up automatically

### 3. Use it!

```bash
source ~/.zshrc  # or ~/.bash_profile on Mac
wake              # Wake your machine!
```

## Creating a GitHub Repository (Recommended)

### From your WSL2/workstation:

```bash
cd ~/wake-client

# Create GitHub repo (via GitHub CLI or web interface)
gh repo create wake-client --private --source=. --remote=origin --push

# Or manually:
# 1. Go to github.com and create new private repository
# 2. Then run:
git remote add origin git@github.com:YOUR-USERNAME/wake-client.git
git branch -M main
git push -u origin main
```

### Then on your Mac:

```bash
# Clone the repository
git clone git@github.com:YOUR-USERNAME/wake-client.git
cd wake-client

# Run installer
./install.sh

# Done!
```

## What Gets Installed on Mac

- ✅ Node.js (via Homebrew if not present)
- ✅ `wake` command alias in your shell config
- ✅ All necessary scripts in `~/wake-client/`

## Testing

After installation, test it:

```bash
wake              # Should wake your machine
wake-help         # Show help
```

Expected output:
```
Sending wake request to remote endpoint (via Cloudflare)...
Status: 200
Response: Magic packet sent ✅
```

## Troubleshooting on Mac

### Homebrew not installed
The installer will offer to install it. If you prefer manual:
```bash
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
```

### Command not found: wake
```bash
# Reload shell config
source ~/.zshrc        # if using zsh (default on modern macOS)
source ~/.bash_profile # if using bash
```

### Permission denied
```bash
chmod +x ~/wake-client/install.sh
chmod +x ~/wake-client/wake.js
```

## Security Note

The HMAC secret is embedded in `wake.js`. This is fine for a private repository or personal use. For additional security:

1. **Use environment variables:**
   ```bash
   export WAKE_SECRET="your-secret-here"
   wake
   ```

2. **Create a config file** (not tracked in git):
   ```bash
   echo 'export WAKE_SECRET="your-secret"' > ~/.wake-config
   echo 'source ~/.wake-config' >> ~/.zshrc
   ```

## Files You Need

Minimum required files for manual setup:
- `wake.js` - The main client script
- `install.sh` - Installation script (optional, but recommended)

That's it! Just these two files will work.

## Alternative: Quick One-File Setup

If you just want the command without git:

```bash
# On Mac, create the script
curl https://your-server/wake.js -o ~/wake.js
chmod +x ~/wake.js

# Add to shell config
echo "alias wake='node ~/wake.js'" >> ~/.zshrc
source ~/.zshrc

# Use it
wake
```

---

**Your setup is complete when you can run `wake` from your Mac terminal and see:**
```
Status: 200
Response: Magic packet sent ✅
```
