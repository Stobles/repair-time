// @ts-check
import { defineConfig, envField } from "astro/config";

import react from "@astrojs/react";
import node from "@astrojs/node";
import sitemap from "@astrojs/sitemap";
import tailwindcss from "@tailwindcss/vite";
import { loadEnv } from "vite";
import { createDirectusAssetFetch } from "./src/shared/lib/directus/retryAssetDownloads.mjs";

const site = "https://vremya-remont.ru/";

/** @type {URL | undefined} */
let directusAssetsUrl;
/** @type {(() => void) | undefined} */
let restoreBuildFetch;

/** @type {import("astro").AstroIntegration} */
const directusImages = {
  name: "directus-images",
  hooks: {
    "astro:config:setup": ({ config, command, updateConfig }) => {
      const mode = config.vite.mode ?? (command === "dev" ? "development" : "production");
      const directusUrl = loadEnv(mode, config.vite.envDir ?? ".", "DIRECTUS_URL").DIRECTUS_URL?.trim();
      directusAssetsUrl = directusUrl ? new URL(directusUrl) : undefined;
      if (!directusAssetsUrl) return;

      directusAssetsUrl.pathname = `${directusAssetsUrl.pathname.replace(/\/$/, "")}/assets/`;
      updateConfig({
        image: {
          remotePatterns: [{
            protocol: directusAssetsUrl.protocol.slice(0, -1),
            hostname: directusAssetsUrl.hostname,
            port: directusAssetsUrl.port,
            pathname: `${directusAssetsUrl.pathname}*`,
          }],
        },
      });
    },
    "astro:build:start": ({ logger }) => {
      if (!directusAssetsUrl) return;

      // Astro's static image optimizer downloads originals through global fetch.
      const originalFetch = globalThis.fetch;
      const assetFetch = createDirectusAssetFetch(originalFetch, directusAssetsUrl, logger);
      globalThis.fetch = assetFetch;
      restoreBuildFetch = () => {
        if (globalThis.fetch === assetFetch) globalThis.fetch = originalFetch;
      };
    },
    "astro:build:done": () => {
      restoreBuildFetch?.();
      restoreBuildFetch = undefined;
    },
  },
};

export default defineConfig({
  output: "static",

  integrations: [
    react(),
    directusImages,
    sitemap({ filter: (page) => page === site }),
  ],

  adapter: node({ mode: "standalone" }),

  site,

  security: {
    allowedDomains: [
      { hostname: "localhost", protocol: "http" },
      { hostname: "127.0.0.1", protocol: "http" },
      { hostname: new URL(site).hostname, protocol: "https" },
      { hostname: `www.${new URL(site).hostname}`, protocol: "https" },
    ],
  },

  env: {
    schema: {
      DIRECTUS_URL: envField.string({
        context: "server",
        access: "secret",
        optional: true,
      }),

      DIRECTUS_PUBLIC_URL: envField.string({
        context: "server",
        access: "public",
        optional: true,
      }),

      DIRECTUS_TOKEN: envField.string({
        context: "server",
        access: "secret",
        optional: true,
      }),

      DIRECTUS_CALLBACK_TOKEN: envField.string({
        context: "server",
        access: "secret",
        optional: true,
      }),
    },
  },

  vite: {
    plugins: [tailwindcss()],
  },
});
