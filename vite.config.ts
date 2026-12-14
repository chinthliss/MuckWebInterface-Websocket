import {resolve} from 'path';
import {defineConfig} from 'vitest/config';
import dts from 'unplugin-dts/vite';
// https://vitejs.dev/guide/build.html#library-mode

export default defineConfig({
    build: {
        lib: {
            entry: resolve(import.meta.dirname, 'src/index.ts'),
            name: 'muckwebinterface-websocket',
            fileName: 'muckwebinterface-websocket',
        },
        copyPublicDir: false,
        emptyOutDir: true,
        sourcemap: true,
        rollupOptions: {
            // Dependencies that shouldn't be bundled
            external: ['axios'],
            output: {
                // For UMD - expected globals
                globals: {
                    axios: 'axios',
                },
                // Flag that we're using the default export and then some extra ones
                exports: 'named'
            }
        }
    },
    plugins: [dts({ bundleTypes: true })],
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