import { defineConfig } from "orval";

/**
 * Generates a typed TS client from the BFF's OpenAPI 3.1 spec.
 *
 * 1. Produce the spec:    pnpm bff:openapi   (writes apps/bff/openapi.yaml)
 * 2. Generate the client: pnpm gen:api       (writes src/generated/**)
 *
 * Uses the dependency-light `fetch` client with credentialed requests so the
 * browser carries only the BFF's httpOnly session cookie. Relative base URL →
 * the dev vite proxy / nginx forwards /api to the BFF.
 */
export default defineConfig({
  masterplane: {
    input: {
      target: "../../apps/bff/openapi.yaml",
    },
    output: {
      mode: "single",
      target: "./src/generated/masterplane.ts",
      schemas: "./src/generated/models",
      client: "fetch",
      baseUrl: "",
      clean: true,
      override: {
        requestOptions: { credentials: "include" },
      },
    },
  },
});
