# UwU Cat Café - FiveM Tablet Menu System

[![Version](https://img.shields.io/badge/version-1.0.3-blue.svg)](https://github.com/Tommysek)
[![FiveM](https://img.shields.io/badge/FiveM-Compatible-green.svg)](https://fivem.net)

> **Note:** This script is in Czech language because the author is Czech! 🇨🇿

## 📋 Description

UwU Cat Café is an interactive tablet menu system for FiveM roleplay servers. Players can browse the food and drink menu, place orders, and send them directly to café staff. Staff can manage orders through a dedicated panel with persistent JSON storage.

## ✨ Features

- 📱 **Interactive Tablet UI** - Beautiful dark-themed tablet interface
- 🍜 **Full Menu** - Drinks, food, mochi, and noodles with emoji icons
- 🛒 **Shopping Cart** - Add/remove items with quantity controls
- 📦 **Order System** - Send orders to staff with JSON persistence
- 👨‍🍳 **Staff Panel** - Manage orders with "Complete" and "Cancel" buttons
- 🎯 **Eye Target** - ox_target integration for customer and staff interactions
- 💾 **JSON Storage** - Orders persist across server restarts
- 🔒 **Job Restricted** - Staff features only for `catcafe` job

## 🚀 Installation

1. Download the resource
2. Place it in your `resources/[assets]/` folder
3. Add to your `server.cfg`:
```cfg
ensure catcafeUI
```

## 📦 Dependencies

- [ox_target](https://github.com/overextended/ox_target) - Eye target system
- [qb-core](https://github.com/qbcore-framework/qb-core) - Framework (QBCore)
- [ox_lib](https://github.com/overextended/ox_lib) - Library

## 🎮 Usage

### For Customers:
- Approach the café counter
- Press `ALT` and select "Prohlédnout menu"
- Browse menu and add items to cart
- Fill in name and table number
- Submit order

### For Staff:
- Go to kitchen and use eye target "Zobrazit objednávky"
- Or use command `/catcafepanel`
- View active orders
- Mark as "Vybaveno" (Complete) or "Storno" (Cancel)

## 📝 Commands

| Command | Description | Permission |
|---------|-------------|------------|
| `/catcafepanel` | Open staff orders panel | `catcafe` job |
| `/catcafeorders` | List orders in console | `catcafe` job |
| `/catcafeclear` | Clear all orders | Admin only |
| `/uwucafe` | Test command (dev) | Anyone |

## 🗂️ File Structure

```
catcafeUI/
├── fxmanifest.lua    # Resource manifest
├── client.lua        # Client-side logic
├── server.lua        # Server-side logic
├── index.html        # UI HTML
├── style.css         # UI Styling
├── app.js            # UI Logic
└── README.md         # This file
```

## ⚙️ Configuration

Edit `client.lua` to change locations:
```lua
local cafeLocations = {
    vector3(-583.94, -1061.04, 22.34),  -- Main counter
    vector3(-571.5829, -1067.4259, 26.6805),  -- VIP area
}
```

## 🎨 UI Preview

- Dark purple theme with pink accents
- Tablet-style interface
- Emoji icons for all menu items
- Responsive grid layout

## 👤 Author

- **FXR** - Developer
- GitHub: [https://github.com/Tommysek](https://github.com/Tommysek)

## 📄 License

This project is open source. Feel free to modify and improve!

## 🙏 Credits

- Built for UwU Cat Café in Los Santos
- FiveM NUI technology
- QBCore framework

---

**Made with ❤️ by a Czech developer!** 🇨🇿
