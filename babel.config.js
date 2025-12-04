module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    // Importante: o plugin do reanimated deve ser o ÚLTIMO da lista
    plugins: ['react-native-reanimated/plugin'],
  };
};