export default {
  testEnvironment: 'jsdom',
  setupFilesAfterEnv: ['<rootDir>/src/test/setup.js'],
  moduleNameMapper: {
    '\\.(css|less|scss|sass)$': '<rootDir>/src/test/mocks/styleMock.js',
    '\\.(gif|ttf|eot|svg|png|jpg|jpeg|webp)$': '<rootDir>/src/test/mocks/fileMock.js',
  },
  transform: {
    '^.+\\.[jt]sx?$': 'babel-jest',
  },
  testMatch: [
    '<rootDir>/src/**/*.test.{js,jsx}',
    '<rootDir>/tests/**/*.test.{js,jsx}',
    '<rootDir>/api/**/*.test.js',
  ],
  collectCoverageFrom: [
    'src/**/*.{js,jsx}',
    'api/**/*.js',
    '!src/main.jsx',
    '!src/test/**',
    '!src/**/*.test.{js,jsx}',
  ],
  clearMocks: true,
  restoreMocks: true,
};
