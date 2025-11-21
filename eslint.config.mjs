import { dirname } from "path";
import { fileURLToPath } from "url";

import { fixupConfigRules } from "@eslint/compat";
import { FlatCompat } from "@eslint/eslintrc";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const compat = new FlatCompat({
  baseDirectory: __dirname,
});

const eslintConfig = [
  ...fixupConfigRules(
    compat.extends("next/core-web-vitals", "next/typescript")
  ),
  {
    ignores: [
      ".next/**",
      "node_modules/**",
      "public/**",
      "dist/**",
      "build/**",
      "backups/**",
      "scripts/**",
      "next-env.d.ts",
    ],
  },
  {
    rules: {
      // 本番環境でのconsole抑制
      "no-console": process.env.NODE_ENV === 'production' ? 'error' : 'warn',
      "no-debugger": process.env.NODE_ENV === 'production' ? 'error' : 'warn',
      
      // 未使用変数の警告
      "@typescript-eslint/no-unused-vars": ['error', { 
        argsIgnorePattern: '^_',
        varsIgnorePattern: '^_',
        caughtErrorsIgnorePattern: '^_'
      }],
      
      // インポートの整理（一時的に無効化）
      // "import/order": ['error', {
      //   groups: [
      //     'builtin',
      //     'external',
      //     'internal',
      //     'parent',
      //     'sibling',
      //     'index'
      //   ],
      //   'newlines-between': 'always',
      //   alphabetize: {
      //     order: 'asc',
      //     caseInsensitive: true
      //   }
      // }],
      
      // React関連の最適化
      "react/jsx-key": 'error',
      "react/no-array-index-key": 'warn',
      "react-hooks/exhaustive-deps": 'warn',
      
      // アクセシビリティ
      "jsx-a11y/alt-text": 'error',
      "jsx-a11y/aria-props": 'error',
      "jsx-a11y/aria-proptypes": 'error',
      "jsx-a11y/aria-unsupported-elements": 'error',
      "jsx-a11y/role-has-required-aria-props": 'error',
      "jsx-a11y/role-supports-aria-props": 'error',
      
      // Next.jsの自動生成ファイルでのtriple-slash-referenceを許可
      "@typescript-eslint/triple-slash-reference": ['error', { path: 'never', types: 'always', lib: 'always' }],
    },
  },
];

export default eslintConfig;
