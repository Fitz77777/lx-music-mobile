module.exports = {
  dependencies: {
    // iOS 仍使用 UIVisualEffectView；Android 已用半透明 tint 替代，不再链接原生模糊库
    '@react-native-community/blur': {
      platforms: {
        android: null,
      },
    },
  },
}
