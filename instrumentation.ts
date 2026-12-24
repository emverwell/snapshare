export async function register() {
  // Next calls register() for every runtime, and bundles this file for each.
  // The OpenTelemetry setup uses Node's http/net modules, so it's imported
  // conditionally to keep it out of the edge bundle altogether.
  if (process.env.NEXT_RUNTIME === "nodejs") {
    await import("./instrumentation-node");
  }
}
