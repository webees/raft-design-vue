import path from "node:path";
import { defineConfig } from "@rsbuild/core";
import { pluginVue } from "@rsbuild/plugin-vue";
import tailwindcss from "@tailwindcss/postcss";
import AutoImport from "unplugin-auto-import/rspack";
import Components from "unplugin-vue-components/rspack";
import { autoImportOptions } from "../../packages/ui/auto-imports.preset.ts";

const vueBuiltins = new Set(["Transition", "TransitionGroup", "KeepAlive", "Teleport", "Suspense"]);

export default defineConfig({
  plugins: [pluginVue()],
  tools: {
    rspack: {
      plugins: [
        AutoImport(autoImportOptions("../../packages/ui/src/auto-imports.d.ts")),
        Components({
          dts: "src/components.d.ts",
          resolvers: [
            (name) =>
              /^[A-Z]/.test(name) && !name.includes(".") && !vueBuiltins.has(name)
                ? { name, from: "@webees/raft-design-vue" }
                : undefined,
          ],
        }),
      ],
    },
    postcss: {
      postcssOptions: {
        plugins: [tailwindcss()],
      },
    },
  },
  source: {
    entry: {
      index: "./src/main.ts",
    },
  },
  html: {
    template: "./index.html",
  },
  resolve: {
    alias: {
      "@webees/raft-design-vue/styles.css": path.resolve(
        __dirname,
        "../../packages/ui/src/styles.css",
      ),
      "@webees/raft-design-vue": path.resolve(__dirname, "../../packages/ui/src/index.ts"),
    },
  },
  output: {
    distPath: {
      root: "./dist",
    },
  },
});
