import path from "node:path";
import { defineConfig } from "vitest/config";

const testDatabaseUrl =
  process.env.TEST_DATABASE_URL ??
  "postgresql://postgres:postgres@localhost:5433/pick_me_vintage_test";

const shared = {
  resolve: {
    tsconfigPaths: true,
    alias: {
      // `server-only` throws outside the React server runtime; tests run in plain Node.
      "server-only": path.resolve("tests/support/empty.ts"),
    },
  },
};

export default defineConfig({
  test: {
    projects: [
      {
        ...shared,
        test: {
          name: "unit",
          environment: "node",
          include: ["tests/unit/**/*.test.ts"],
        },
      },
      {
        ...shared,
        test: {
          name: "integration",
          environment: "node",
          include: ["tests/integration/**/*.test.ts"],
          globalSetup: ["tests/support/integration-setup.ts"],
          env: {
            DATABASE_URL: testDatabaseUrl,
            EMAIL_PROVIDER: "console",
            PAYMENT_PROVIDER: "mock",
            STRIPE_SECRET_KEY: "sk_test_integration_dummy",
            STRIPE_WEBHOOK_SECRET: "whsec_integration_test_secret",
            STORAGE_LOCAL_DIR: "./storage-test",
          },
          // One shared database: run files one after another.
          fileParallelism: false,
          testTimeout: 30_000,
          hookTimeout: 60_000,
        },
      },
    ],
  },
});
