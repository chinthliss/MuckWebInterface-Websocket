import {resolve} from 'node:path';
import {defineConfig} from 'vitest/config';
import dts from 'unplugin-dts/vite';
// https://vitejs.dev/guide/build.html#library-mode

export default defineConfig({
    build: {
        target: 'es2022',
        lib: {
            entry: resolve(import.meta.dirname, 'src/index.ts'),
            formats: ['es'],
            fileName: 'index'
        },
        copyPublicDir: false,
        emptyOutDir: true,
        sourcemap: true,
        rolldownOptions: {
            // Dependencies that shouldn't be bundled
            external: ['axios']
        }
    },
    plugins: [dts({
        bundleTypes: true
    })],
    test: {
        include: [resolve(import.meta.dirname, 'test/*.ts')]
    },
    server: {
        port: 5175,
        watch: {
            usePolling: true
        }
    }
});