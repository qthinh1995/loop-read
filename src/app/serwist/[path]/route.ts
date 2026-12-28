import { randomUUID } from "node:crypto";
import { createSerwistRoute } from "@serwist/turbopack";

export const { dynamic, dynamicParams, revalidate, generateStaticParams, GET } = createSerwistRoute({
  swSrc: "src/app/sw.ts",
  useNativeEsbuild: true,
  additionalPrecacheEntries: [{ url: "/offline", revision: randomUUID() }],
  globPatterns: [".next/static/**/*.{js,css,woff,woff2,png,svg,ico}", "public/icons/**/*"],
  esbuildOptions: { sourcemap: false },
});
