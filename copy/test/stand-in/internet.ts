// Plays the internet for a program that a test starts: node --import this file. Our registry is $OURS, every other one is $THEIRS.
const { OURS = "", THEIRS = "", ACCOUNTS = "", BLOCKED = "" } = process.env, real = globalThis.fetch;
globalThis.fetch = (to, init) => {
  const { host, pathname, search } = new URL(String(to));
  if (host === "raw.githubusercontent.com") return Promise.resolve(new Response(pathname.endsWith("/accounts.yaml") ? ACCOUNTS : BLOCKED));
  return real(`${host === "ghcr.io" ? OURS : THEIRS}${pathname}${search}`, init);
};
