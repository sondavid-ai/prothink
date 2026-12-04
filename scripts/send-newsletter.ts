import "dotenv/config";
import { emailProblem, normalizeEmail } from "../src/lib/email-guard";
import { sendBroadcast, sendTestDigest } from "../src/lib/resend-mail";

async function main(): Promise<void> {
  const testAt = process.argv.indexOf("--test");
  if (testAt !== -1) {
    const to = normalizeEmail(process.argv[testAt + 1] || "");
    const problem = emailProblem(to);
    if (problem) throw new Error(problem);
    const result = await sendTestDigest(to);
    if (result.error) throw new Error(result.error);
    console.log(`Test sent: ${result.id}`);
    return;
  }
  if (process.argv.includes("--broadcast")) {
    const result = await sendBroadcast();
    if (result.error) throw new Error(result.error);
    console.log(`Broadcast sent: ${result.id}`);
    return;
  }
  console.log("Usage: npm run newsletter -- --test you@example.com");
  console.log("       npm run newsletter -- --broadcast");
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
