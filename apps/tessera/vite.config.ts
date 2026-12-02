// TesseraUI 应用的前端：Vue 3 + Vite。网页版直接部署 dist/，桌面与手机版由 Tauri（src-tauri）加载同一份 dist/。
import { fileURLToPath, URL } from "node:url";
import vue from "@vitejs/plugin-vue";
import { readFileSync } from "node:fs";
import { defineConfig } from "vite";

const web = fileURLToPath(new URL("../../platforms/web/dist", import.meta.url));
const { version } = JSON.parse(readFileSync(new URL("src-tauri/tauri.conf.json", import.meta.url), "utf8"));

export default defineConfig({
  plugins: [vue()],
  define: { __APP_VERSION__: JSON.stringify(version) },
  // 相对路径：同一份产物既能放在网站的子目录，也能由 Tauri 从本地加载。
  base: "./",
  resolve: {
    alias: {
      // TesseraUI 的样式与运行时，和 LiquidUI 的 Vue 组件，都用仓库里构建好的 dist/。
      "@tessera": web,
      "liquid-ui": `${web}/liquid-ui.js`,
    },
    // liquid-ui.js 把 vue 留给使用方：只用应用这一份。
    dedupe: ["vue"],
  },
  server: { port: 5174, fs: { allow: ["../.."] } },
  // Tauri 在各平台的 WebView：Windows 的 WebView2、macOS 13.3+ 与 iOS 16.4+ 的 Safari、Android 的 Chromium。
  build: { outDir: "dist", target: ["es2022", "chrome111", "safari16.4"], chunkSizeWarningLimit: 1200 },
  clearScreen: false,
});
