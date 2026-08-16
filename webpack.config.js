const path = require('path');
const HtmlWebpackPlugin = require('html-webpack-plugin');
const MiniCssExtractPlugin = require('mini-css-extract-plugin');

module.exports = {
  entry: './src/js/app.js',
  output: {
    path: path.resolve(__dirname, 'dist'),
    filename: 'bundle.[contenthash].js',
    // Автоматически очищает старые файлы в dist перед каждой новой сборкой
    clean: true, 
  },
  module: {
    rules: [
      {
        test: /\.css$/i,
        // Использование MiniCssExtractPlugin для сборки стилей в отдельный файл
        use: [MiniCssExtractPlugin.loader, 'css-loader'],
      },
      {
        test: /\.(png|svg|jpg|jpeg|gif)$/i,
        // Современный способ обработки картинок без использования устаревших file-loader
        type: 'asset/resource',
        generator: {
          filename: 'assets/[hash][ext][query]'
        }
      },
    ],
  },
  plugins: [
    new HtmlWebpackPlugin({
      template: './src/index.html',
    }),
    new MiniCssExtractPlugin({
      filename: 'styles.[contenthash].css',
    }),
  ],
  devServer: {
    watchFiles: ['./src/**/*'],
    port: 8080,
    open: true,
    hot: true, // Включает Hot Module Replacement для быстрой отладки
  },
};
