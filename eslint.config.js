import globals from "globals";
import js from "@eslint/js";
import lit from "eslint-plugin-lit";
export default [
  js.configs.recommended,
  {
    plugins: {
      lit: lit,
    },
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
      globals: {
        ...globals.browser,
        ...globals.es2024,
      },
    },
    rules: {
      "no-console": [
        "error",
        {
          allow: ["warn", "error", "info"],
        },
      ],
    },
  },
];
