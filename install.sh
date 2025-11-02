#!/bin/bash
# Wake-on-LAN Client Installer
# Supports: macOS, Linux, WSL2

set -e

echo "=========================================="
echo "Wake-on-LAN Client Installer"
echo "=========================================="
echo ""

# Detect OS
OS="unknown"
if [[ "$OSTYPE" == "darwin"* ]]; then
    OS="mac"
elif [[ "$OSTYPE" == "linux-gnu"* ]]; then
    if grep -qi microsoft /proc/version 2>/dev/null; then
        OS="wsl"
    else
        OS="linux"
    fi
fi

echo "Detected OS: $OS"
echo ""

# Check for Node.js
if ! command -v node &> /dev/null; then
    echo "❌ Node.js not found!"
    echo ""
    if [[ "$OS" == "mac" ]]; then
        echo "Installing Node.js via Homebrew..."
        if ! command -v brew &> /dev/null; then
            echo "Installing Homebrew first..."
            /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
        fi
        brew install node
    else
        echo "Please install Node.js first:"
        echo "  Ubuntu/Debian: sudo apt install nodejs npm"
        echo "  Fedora/RHEL:   sudo dnf install nodejs npm"
        echo "  Or visit: https://nodejs.org/"
        exit 1
    fi
else
    echo "✅ Node.js found: $(node --version)"
fi

# Make wake.js executable
chmod +x wake.js

echo ""
echo "Installing wake command..."

# Determine shell config file
SHELL_CONFIG=""
if [[ "$SHELL" == *"zsh"* ]]; then
    SHELL_CONFIG="$HOME/.zshrc"
elif [[ "$SHELL" == *"bash"* ]]; then
    if [[ "$OS" == "mac" ]]; then
        SHELL_CONFIG="$HOME/.bash_profile"
    else
        SHELL_CONFIG="$HOME/.bashrc"
    fi
fi

if [[ -z "$SHELL_CONFIG" ]]; then
    echo "⚠️  Could not detect shell config file"
    echo "Please add this to your shell config manually:"
    echo "  alias wake='node $(pwd)/wake.js'"
else
    # Check if alias already exists
    if grep -q "alias wake=" "$SHELL_CONFIG" 2>/dev/null; then
        echo "⚠️  Wake alias already exists in $SHELL_CONFIG"
        echo "Updating to new location..."
        # Remove old aliases
        if [[ "$OS" == "mac" ]]; then
            sed -i '' '/alias wake=/d' "$SHELL_CONFIG"
        else
            sed -i '/alias wake=/d' "$SHELL_CONFIG"
        fi
    fi
    
    # Add new alias
    echo "" >> "$SHELL_CONFIG"
    echo "# Wake-on-LAN client (installed $(date))" >> "$SHELL_CONFIG"
    echo "alias wake='node $(pwd)/wake.js'" >> "$SHELL_CONFIG"
    echo "alias wake-help='node $(pwd)/wake.js --help'" >> "$SHELL_CONFIG"
    
    echo "✅ Added 'wake' alias to $SHELL_CONFIG"
fi

echo ""
echo "=========================================="
echo "✅ Installation Complete!"
echo "=========================================="
echo ""
echo "To use immediately, run:"
echo "  source $SHELL_CONFIG"
echo ""
echo "Then try:"
echo "  wake              # Wake your machine remotely"
echo "  wake-help         # Show help"
echo ""
echo "Files installed:"
echo "  $(pwd)/wake.js"
echo ""
