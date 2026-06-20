// Learn more: https://docs.expo.dev/guides/customizing-metro/
const { getDefaultConfig } = require("expo/metro-config");

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

// expo-sqlite on web is backed by a wa-sqlite WASM module loaded in a worker.
// Metro must treat .wasm as a bundled asset...
config.resolver.assetExts.push("wasm");

// ...and the worker's OPFS-backed storage wants these isolation headers in the
// browser. Harmless for native; required for the web SQLite worker.
config.server = config.server ?? {};
config.server.enhanceMiddleware = (middleware) => {
  return (req, res, next) => {
    res.setHeader("Cross-Origin-Opener-Policy", "same-origin");
    res.setHeader("Cross-Origin-Embedder-Policy", "require-corp");
    return middleware(req, res, next);
  };
};

module.exports = config;
