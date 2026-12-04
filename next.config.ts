import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  webpack(config, { isServer, webpack }) {
    if (!isServer) {
      // The OCR worker requests this model by language code from its asset directory.
      config.module.rules.push({
        test: /[\\/]@tesseract\.js-data[\\/]eng[\\/]4\.0\.0_best_int[\\/]eng\.traineddata\.gz$/,
        resourceQuery: /quote-ocr/,
        type: "asset/resource",
        generator: { filename: "static/quote-ocr/[contenthash]/[name][ext]" },
      });
      // PptxGenJS only uses these imports in its Node file and URL handlers.
      config.plugins.push(new webpack.IgnorePlugin({
        resourceRegExp: /^node:(?:fs|https)$/,
        contextRegExp: /[\\/]pptxgenjs[\\/]dist$/,
      }));
    }
    return config;
  },
};

export default nextConfig;
