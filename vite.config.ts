import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { crx, type ManifestV3Export } from "@crxjs/vite-plugin";
import manifest from "./manifest.json";
import tailwindcss from "@tailwindcss/vite";

// Firefox has no extension service workers and needs an id to keep storage across updates.
const firefoxManifest = {
  ...manifest,
  background: { scripts: [manifest.background.service_worker], type: "module" },
  browser_specific_settings: {
    gecko: {
      id: "excalisave@callmegautam.github.io",
      strict_min_version: "140.0",
      data_collection_permissions: {
        required: ["none"],
        optional: ["authenticationInfo", "websiteContent"],
      },
    },
  },
};

export default defineConfig(({ mode }) => {
  const isFirefox = mode === "firefox";
  return {
    plugins: [
      react(),
      crx({
        manifest: (isFirefox ? firefoxManifest : manifest) as ManifestV3Export,
        browser: isFirefox ? "firefox" : "chrome",
      }),
      tailwindcss(),
    ],
    build: { outDir: isFirefox ? "dist-firefox" : "dist" },
  };
});
