import { dirname } from "path";
import { fileURLToPath } from "url";
import { FlatCompat } from "@eslint/eslintrc";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const compat = new FlatCompat({
  baseDirectory: __dirname,
});

const eslintConfig = [
  {
    ignores: [
      ".next/**",
      "node_modules/**",
      "public/sanctuary/vendor/**",
      "public/monaco/**",
      "public/pdfjs/**",
      "public/pdf.worker.min.mjs",
      ".claude/**",
      "partjava-backend/**",
      "partjava-ai/**",
      "scripts/convert_java.js",
      "public/sanctuary/js/**",
    ],
  },
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  {
    files: [
      "**/*.cjs",
      "next.config.js",
      "tailwind.config.js",
      "ecosystem.config.js",
      "scripts/*.js",
    ],
    rules: {
      "@typescript-eslint/no-require-imports": "off",
    },
  },
];

export default eslintConfig;
