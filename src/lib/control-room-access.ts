/** Browser-local prototype gate. Production sharing must verify access on a server. */
export async function hashControlPasscode(passcode: string, salt: string) {
  if (passcode.length < 6 || passcode.length > 100) throw Error("Use a passcode of 6–100 characters.");
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${salt}:${passcode}`));
  return Array.from(new Uint8Array(digest), value => value.toString(16).padStart(2, "0")).join("");
}

/** Short, readable code for the crew link; cryptographic randomness avoids predictable codes. */
export function generateControlPasscode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from(crypto.getRandomValues(new Uint8Array(6)), byte => alphabet[byte % alphabet.length]).join("");
}
