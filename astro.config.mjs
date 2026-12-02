// @ts-check
import { defineConfig, envField } from "astro/config";

import react from "@astrojs/react";
import node from "@astrojs/node";
import sitemap from "@astrojs/sitemap";
import tailwindcss from "@tailwindcss/vite";
import { loadEnv } from "vite";

const site = "https://vremya-remont.ru/";

/** @type {import("astro").AstroIntegration} */
const directusImages = {
  name: "directus-images",
  hooks: {
    "astro:config:setup": ({ config, command, updateConfig }) => {
      const mode = config.vite.mode ?? (command === "dev" ? "development" : "production");
      const directusUrl = loadEnv(mode, config.vite.envDir ?? ".", "DIRECTUS_URL").DIRECTUS_URL?.trim();
      if (!directusUrl) return;

      const directus = new URL(directusUrl);
      updateConfig({
        image: {
          remotePatterns: [{
            protocol: directus.protocol.slice(0, -1),
            hostname: directus.hostname,
            port: directus.port,
            pathname: `${directus.pathname.replace(/\/$/, "")}/assets/*`,
          }],
        },
      });
    },
  },
};

export default defineConfig({
  output: "static",

  integrations: [
    react(),
    directusImages,
    sitemap({ filter: (page) => !/^\/ui-kit\/?$/.test(new URL(page).pathname) }),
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
