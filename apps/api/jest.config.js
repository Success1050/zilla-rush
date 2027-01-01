process.env.DATABASE_URL = process.env.TEST_DATABASE_URL || "postgresql://zilla@127.0.0.1:5434/zilla_test?schema=public";
process.env.NODE_ENV = "test";
module.exports = { testEnvironment: "node", testRegex: "test/.*\\.e2e\\.ts$", transform: { "^.+\\.ts$": "ts-jest" }, testTimeout: 20000 };
