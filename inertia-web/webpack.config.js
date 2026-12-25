const path = require('path');

const devOnlyConfig = {
  devtool: 'source-map',
};

const isDevelopment = (mode) => mode === 'development';

const getModeConfig = (mode) => {
  return isDevelopment(mode) ? devOnlyConfig : {};
};

module.exports = (env, argv) => ({
  entry: './src/index.tsx',
  output: {
    path: path.resolve(__dirname, 'dist'),
    filename: './bundle.js',
    publicPath: '/',
    // The font preloads in index.html depend on these names.
    assetModuleFilename: '[name][ext]',
  },
  module: {
    rules: [
      {
        test: /\.tsx?$/,
        use: 'ts-loader',
        exclude: /node_modules/,
      },
      {
        test: /\.(sa|sc|c)ss$/i,
        use: [
          'style-loader',
          'css-loader',
          { loader: 'sass-loader', options: { api: 'modern' } },
        ],
      },
      {
        test: /\.svg$/,
        include: /@material-symbols/,
        use: path.resolve(__dirname, 'svg-icon-loader.mjs'),
      },
    ],
  },
  resolve: {
    extensions: ['.tsx', '.ts', '.jsx', '.js', '.css'],
  },
  experiments: {
    syncWebAssembly: true,
    asyncWebAssembly: true,
  },
  devServer: {
    historyApiFallback: true,
    proxy: [
      {
        context: ['/backend'],
        target: process.env.BACKEND_URL ?? 'http://localhost:8001',
        pathRewrite: { '^/backend': '' },
        ws: true,
      },
    ],
  },
  ...getModeConfig(argv.mode),
});
