const DISPOSABLE = new Set([
  "mailinator.com",
  "guerrillamail.com",
  "guerrillamailblock.com",
  "sharklasers.com",
  "grr.la",
  "10minutemail.com",
  "10minutemail.net",
  "tempmail.com",
  "temp-mail.org",
  "tempmailo.com",
  "yopmail.com",
  "yopmail.fr",
  "trashmail.com",
  "trashmail.de",
  "dispostable.com",
  "getnada.com",
  "nada.email",
  "maildrop.cc",
  "fakeinbox.com",
  "throwawaymail.com",
  "mohmal.com",
  "emailondeck.com",
  "mailnesia.com",
  "mintemail.com",
  "tempail.com",
  "discard.email",
  "discardmail.com",
  "mailcatch.com",
  "spamgourmet.com",
  "mytemp.email",
  "tmpmail.org",
  "tmpmail.net",
  "moakt.com",
  "inboxkitten.com",
  "getairmail.com",
  "burnermail.io",
  "guerrillamail.info",
  "guerrillamail.biz",
  "guerrillamail.de",
  "guerrillamail.net",
  "guerrillamail.org",
  "pokemail.net",
  "spam4.me",
  "mailnull.com",
  "mailforspam.com",
]);

const FAKE_LOCAL = new Set([
  "test",
  "testing",
  "fake",
  "asdf",
  "asdfasdf",
  "qwerty",
  "foo",
  "bar",
  "nobody",
  "no-reply",
  "noreply",
  "example",
  "null",
  "void",
]);

const FAKE_DOMAIN = new Set([
  "example.com",
  "example.org",
  "example.net",
  "test.com",
  "test.test",
  "mail.test",
  "localhost",
  "invalid",
]);

export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

/** Returns a user-facing reason, or null when the address is acceptable. */
export function emailProblem(value: string): string | null {
  const email = normalizeEmail(value);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    return "Enter a real email address.";
  }
  const [local, domain] = email.split("@");
  if (!local || !domain) return "Enter a real email address.";
  if (FAKE_LOCAL.has(local) || FAKE_DOMAIN.has(domain) || DISPOSABLE.has(domain)) {
    return "That looks like a test or disposable address.";
  }
  if (domain.endsWith(".test") || domain.endsWith(".invalid") || domain.endsWith(".localhost")) {
    return "That looks like a test or disposable address.";
  }
  return null;
}
