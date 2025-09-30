// ファイル構造・命名問題の統一化ユーティリティ
// Phase 0.7: ファイル構造・命名の緊急修正

// ファイル命名の統一化
export const NAMING_CONVENTIONS = {
  // コンポーネント: PascalCase
  COMPONENT: /^[A-Z][a-zA-Z0-9]*$/,
  
  // フック: camelCase with 'use' prefix
  HOOK: /^use[A-Z][a-zA-Z0-9]*$/,
  
  // ユーティリティ: camelCase
  UTILITY: /^[a-z][a-zA-Z0-9]*$/,
  
  // 型定義: PascalCase
  TYPE: /^[A-Z][a-zA-Z0-9]*$/,
  
  // 定数: UPPER_SNAKE_CASE
  CONSTANT: /^[A-Z][A-Z0-9_]*$/,
  
  // ファイル: kebab-case
  FILE: /^[a-z][a-z0-9-]*$/,
} as const;

// ディレクトリ構造の標準化
export const DIRECTORY_STRUCTURE = {
  COMPONENTS: 'src/components',
  HOOKS: 'src/hooks',
  LIB: 'src/lib',
  TYPES: 'src/types',
  STORE: 'src/store',
  APP: 'src/app',
  API: 'src/app/api',
  UI: 'src/components/ui',
} as const;

// インポート文の整理
export interface ImportConfig {
  type: 'external' | 'internal' | 'relative';
  path: string;
  imports: string[];
  defaultImport?: string;
}

export function organizeImports(imports: ImportConfig[]): string {
  const externalImports: ImportConfig[] = [];
  const internalImports: ImportConfig[] = [];
  const relativeImports: ImportConfig[] = [];

  imports.forEach(imp => {
    switch (imp.type) {
      case 'external':
        externalImports.push(imp);
        break;
      case 'internal':
        internalImports.push(imp);
        break;
      case 'relative':
        relativeImports.push(imp);
        break;
    }
  });

  const generateImportStatement = (imp: ImportConfig): string => {
    const { path, imports, defaultImport } = imp;
    
    if (defaultImport && imports.length === 0) {
      return `import ${defaultImport} from '${path}';`;
    }
    
    if (defaultImport && imports.length > 0) {
      return `import ${defaultImport}, { ${imports.join(', ')} } from '${path}';`;
    }
    
    if (imports.length > 0) {
      return `import { ${imports.join(', ')} } from '${path}';`;
    }
    
    return `import '${path}';`;
  };

  const sections = [
    ...externalImports.map(generateImportStatement),
    ...(externalImports.length > 0 && (internalImports.length > 0 || relativeImports.length > 0) ? [''] : []),
    ...internalImports.map(generateImportStatement),
    ...(internalImports.length > 0 && relativeImports.length > 0 ? [''] : []),
    ...relativeImports.map(generateImportStatement),
  ];

  return sections.join('\n');
}

// エクスポート文の整理
export interface ExportConfig {
  type: 'default' | 'named' | 're-export';
  name?: string;
  path?: string;
  exports?: string[];
}

export function organizeExports(exports: ExportConfig[]): string {
  const defaultExports: ExportConfig[] = [];
  const namedExports: ExportConfig[] = [];
  const reExports: ExportConfig[] = [];

  exports.forEach(exp => {
    switch (exp.type) {
      case 'default':
        defaultExports.push(exp);
        break;
      case 'named':
        namedExports.push(exp);
        break;
      case 're-export':
        reExports.push(exp);
        break;
    }
  });

  const generateExportStatement = (exp: ExportConfig): string => {
    const { name, path, exports } = exp;
    
    if (exp.type === 're-export' && path) {
      if (exports && exports.length > 0) {
        return `export { ${exports.join(', ')} } from '${path}';`;
      }
      return `export * from '${path}';`;
    }
    
    if (exp.type === 'default' && name) {
      return `export default ${name};`;
    }
    
    if (exp.type === 'named' && exports && exports.length > 0) {
      return `export { ${exports.join(', ')} };`;
    }
    
    return '';
  };

  const sections = [
    ...reExports.map(generateExportStatement),
    ...(reExports.length > 0 && (namedExports.length > 0 || defaultExports.length > 0) ? [''] : []),
    ...namedExports.map(generateExportStatement),
    ...(namedExports.length > 0 && defaultExports.length > 0 ? [''] : []),
    ...defaultExports.map(generateExportStatement),
  ];

  return sections.join('\n');
}

// ファイル命名の検証
export function validateFileName(fileName: string, type: keyof typeof NAMING_CONVENTIONS): boolean {
  const pattern = NAMING_CONVENTIONS[type];
  return pattern.test(fileName);
}

// ディレクトリ構造の検証
export function validateDirectoryStructure(path: string): boolean {
  const validPaths = Object.values(DIRECTORY_STRUCTURE);
  return validPaths.some(validPath => path.startsWith(validPath));
}

// インデックスファイルの生成
export function generateIndexFile(exports: string[]): string {
  return exports
    .map(exp => `export * from './${exp}';`)
    .join('\n');
}

// バレルエクスポートの生成
export function generateBarrelExport(modules: string[]): string {
  const imports = modules.map(module => `export * from './${module}';`);
  return imports.join('\n');
}
