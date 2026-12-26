// Plays the internet for a program that a test starts: node --import this file. Our registry is $OURS, every other one is $THEIRS.
const { OURS = "", THEIRS = "", ACCOUNTS = "", BLOCKED = "" } = process.env, real = globalThis.fetch;
/** The two lists that we read on main. Every other address leads nowhere, as on GitHub. */
const lists = new Map([["/pavedroads/company-org/main/accounts.yaml", ACCOUNTS], ["/pavedroads/security-guardrails/main/blocked.yaml", BLOCKED]]);
globalThis.fetch = (to, init) => {
  const { host, pathname, search } = new URL(String(to));
  if (host === "raw.githubusercontent.com") return Promise.resolve(new Response(lists.get(pathname), { status: lists.has(pathname) ? 200 : 404 }));
  return real(`${host === "ghcr.io" ? OURS : THEIRS}${pathname}${search}`, init);
};
