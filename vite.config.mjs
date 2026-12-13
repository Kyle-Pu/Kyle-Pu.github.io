import { defineConfig, transformWithOxc } from 'vite';
import react from '@vitejs/plugin-react';

function craCompatPlugin() {
  return {
    name: 'cra-compat',
    enforce: 'pre',
    async transform(code, id) {
      if (!id.includes('/src/') || !id.endsWith('.js')) return null;

      let result = code;
      if (code.includes('require(')) {
        const imports = [];
        const seen = new Map();
        const replaced = code.replace(
          /require\(\s*(['"])(\.[^'"]+)\1\s*\)/g,
          (_, quote, assetPath) => {
            let varName = seen.get(assetPath);
            if (!varName) {
              varName = `__vite_asset_${imports.length}`;
              seen.set(assetPath, varName);
              imports.push(`import ${varName} from ${quote}${assetPath}${quote};`);
            }
            return varName;
          }
        );

        if (imports.length > 0) {
          result = `${imports.join('\n')}\n${replaced}`;
        }
      }

      return transformWithOxc(result, id, {
        lang: 'jsx',
        jsx: { runtime: 'automatic' },
      });
    },
  };
}

export default defineConfig({
  plugins: [craCompatPlugin(), react()],
  optimizeDeps: {
    rolldownOptions: {
      moduleTypes: {
        '.js': 'jsx',
      },
    },
  },
  server: {
    port: 3000,
  },
  build: {
    outDir: 'build',
  },
});
