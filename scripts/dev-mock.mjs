// `npm run dev:mock`: the fake backend and the app, without a database.
import { createServer } from "vite";
import { PORT, startMockSupabase } from "./mock-supabase.mjs";

try {
  await startMockSupabase();
} catch (error) {
  if (error.code !== "EADDRINUSE") throw error;
  console.error(`Port ${PORT} is in use. Is mock mode already running?`);
  process.exit(1);
}

// "mock" mode makes Vite read .env.mock. Options such as --port pass through.
const port = process.argv.indexOf("--port");
const vite = await createServer({
  mode: "mock",
  server: port > -1 ? { port: Number(process.argv[port + 1]) } : {},
});
await vite.listen();
console.log("Mock mode: made-up data, no database.");
vite.printUrls();
