import type { KnipConfig } from 'knip';

const config: KnipConfig = {
  // Files to exclude from Knip analysis
  ignore: [
    'src/types/ApiResponse.ts',
    'src/models/Schema.ts',
    'src/components/icons/**',
    'src/components/ui/**',
    'src/components/user/**',
    'src/components/admin/**',
    'src/assets/**',
    'src/features/counter/**',
    'public/**',
    'src/features/notification/slices/**',
    'src/features/calendar/types/**',
    'src/validations/EventValidation.ts',
  ],
  // Dependencies to ignore during analysis
  ignoreDependencies: ['semantic-release'],
  // Include custom Playwright test file suffixes
  playwright: {
    entry: ['tests/**/*.@(integ|e2e).ts'],
  },
  compilers: {
    css: (text: string) => [...text.matchAll(/(?<=@)import[^;]+/gu)].join('\n'),
  },
  treatConfigHintsAsErrors: true,
};

export default config;
