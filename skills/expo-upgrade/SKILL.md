# expo-upgrade Skill

This skill handles automatic dependency upgrades for your Expo project using [`@rnx-kit/expo-upgrader`](https://www.npmjs.com/package/@rnx-kit/expo-upgrader).

## 🎯 Purpose

Automatically upgrade your Expo SDK dependencies to the latest compatible versions with minimal configuration.

## 📦 Installation

Run this command once in your project root:

```bash
npm install @rnx-kit/expo-upgrader --save-dev
```

Then use it in your package.json scripts:

```json
{
  "scripts": {
    "upgrade-expo": "expo upgrade"
  }
}
```

## ⚙️ Configuration

The skill respects `.npmrc` for automated resolutions and uses Expo's upgrade system to handle SDK version compatibility.

## 📖 Usage

To upgrade Expo dependencies:

```bash
npx expo upgrade
# or using the installed script
npm run upgrade-expo
```

This will update all Expo packages to compatible versions based on your target SDK version.

## 🔗 Documentation

- [Expo Upgrade Official Docs](https://docs.expo.dev/workflow/upgrading/)
- [@rnx-kit/expo-upgrader](https://www.npmjs.com/package/@rnx-kit/expo-upgrader)
