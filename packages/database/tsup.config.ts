import { defineConfig } from 'tsup'

export default defineConfig({
  entry: ['src/migrate.ts', 'src/seed.ts'],
  format: ['esm'],
  clean: true,
  sourcemap: true,
  noExternal: ['@dshhub/catalog', '@dshhub/contracts'],
})
