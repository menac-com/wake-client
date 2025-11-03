#!/bin/bash
#
# Remote Installation Script for Wake Client on Mac
# Run this on your Mac (iTerm) to install the wake client
#
set -e

echo "🚀 Installing Wake-on-LAN Client..."
echo ""

# Check if running on macOS
if [[ "$(uname)" != "Darwin" ]]; then
    echo "❌ This script is for macOS only"
    exit 1
fi

# Clone repository
INSTALL_DIR="$HOME/wake-client"
if [ -d "$INSTALL_DIR" ]; then
    echo "📂 Directory $INSTALL_DIR already exists"
    read -p "   Remove and reinstall? (y/N) " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        rm -rf "$INSTALL_DIR"
    else
        echo "❌ Installation cancelled"
        exit 1
    fi
fi

echo "📥 Cloning repository..."
git clone https://github.com/menac-com/wake-client.git "$INSTALL_DIR"

cd "$INSTALL_DIR"

# Run the installer
echo "📦 Running installer..."
chmod +x install.sh
./install.sh

echo ""
echo "✅ Installation complete!"
echo ""
echo "📋 Next steps:"
echo "   1. The installer may have added ~/bin to your PATH"
echo "   2. Restart your terminal or run: source ~/.zshrc"
echo "   3. Test with: wake --help"
echo ""
echo "🎯 Usage:"
echo "   wake        # Wake workstation remotely"
echo "   wake local  # Test locally (same network)"
echo ""
echo "🔐 Security: All requests use HMAC-SHA256 authentication"
echo "   Endpoint: https://wake.menac.com.mx/wake"
echo ""
