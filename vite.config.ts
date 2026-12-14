import { reactRouter } from "@react-router/dev/vite";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ mode }) => {
  // Server-only settings (SEVENT_*) from `.env` for `npm run dev`; real environment variables win.
  // `npm run start` and Docker read them from the process environment instead.
  for (const [key, value] of Object.entries(loadEnv(mode, process.cwd(), "SEVENT_"))) {
    process.env[key] ??= value;
  }
  return {
    plugins: [tailwindcss(), reactRouter()],
    resolve: {
      tsconfigPaths: true,
    },
  };
});
