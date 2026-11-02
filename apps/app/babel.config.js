module.exports = function (api) {
  api.cache(true);
  // pnpm은 babel-preset-expo를 앱 node_modules에 링크하지 않으므로 expo 기준으로 찾는다.
  const preset = require.resolve('babel-preset-expo', {
    paths: [require.resolve('expo/package.json')],
  });
  return { presets: [preset] };
};
