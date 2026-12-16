import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier/flat";

const forbiddenPatterns = (layers) =>
  layers.flatMap((layer) => [
    {
      group: [`@/${layer}`, `@/${layer}/**`, `**/${layer}`, `**/${layer}/**`],
      message: `Architecture boundary violation: this layer must not import from "${layer}". See docs/ARCHITECTURE.md section 3.`,
    },
  ]);

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  prettier,
  {
    files: ["src/app/api/**/*.ts"],
    ignores: ["src/app/api/chat/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        { patterns: forbiddenPatterns(["repositories", "db", "agent"]) },
      ],
    },
  },
  {
    files: ["src/app/api/chat/**/*.ts"],
    rules: {
      "no-restricted-imports": ["error", { patterns: forbiddenPatterns(["repositories", "db"]) }],
    },
  },
  {
    files: ["src/components/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        { patterns: forbiddenPatterns(["services", "repositories", "db", "agent"]) },
      ],
    },
  },
  {
    files: ["src/agent/**/*.ts"],
    rules: {
      "no-restricted-imports": ["error", { patterns: forbiddenPatterns(["repositories", "db"]) }],
    },
  },
  {
    files: ["src/services/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        { patterns: forbiddenPatterns(["agent", "app", "components"]) },
      ],
    },
  },
  {
    files: ["src/repositories/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        { patterns: forbiddenPatterns(["services", "agent", "app", "components"]) },
      ],
    },
  },
  {
    files: ["src/db/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: forbiddenPatterns([
            "services",
            "repositories",
            "agent",
            "app",
            "components",
            "validation",
          ]),
        },
      ],
    },
  },
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts", "drizzle/**"]),
]);
