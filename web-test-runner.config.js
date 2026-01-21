export default {
  files: 'test/**/*.test.js',
  nodeResolve: true,
  testFramework: {
    config: {
      ui: 'bdd',
      timeout: '5000',
    },
  },
  coverageConfig: {
    report: true,
    reportDir: 'coverage',
    include: ['src/**/*.js'],
  },
};
