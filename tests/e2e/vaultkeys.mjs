// SSH keys in the vault, in a real browser: the SSH keys tab, generating a key pair in the form, the key's type and
// fingerprint in the list, copying the public key, the details and the edit dialog. Run with: tests/stack.sh vaultkeys
import { chromium } from "playwright";

const U = process.env.EMREMOTE_URL;
const b = await chromium.launch({ args: [`--ignore-certificate-errors-spki-list=${process.env.CA_SPKI}`] });
const c = await b.newContext({ viewport: { width: 1400, height: 1000 }, ignoreHTTPSErrors: true, colorScheme: "dark" });
await c.grantPermissions(["clipboard-read", "clipboard-write"], { origin: U });
const p = await c.newPage();
p.on("pageerror", (e) => console.log("PAGEERR", e.message.slice(0, 300)));
let ok = 0, bad = 0;
const chk = (n, v, extra = "") => { v ? ok++ : bad++; console.log(v ? "PASS" : "FAIL", n, extra); };
const clip = () => p.evaluate(() => navigator.clipboard.readText());

await p.goto(U);
await p.getByLabel("Username").fill("admin");
await p.keyboard.press("Enter");
await p.getByLabel("Password").fill(process.env.ADMIN_PASSWORD);
await p.keyboard.press("Enter");
await p.getByRole("link", { name: "Statistics" }).waitFor({ timeout: 20000 });

const name = `ui-key-${Date.now().toString(36)}`;
await p.goto(`${U}/vault`);
await p.getByRole("tab", { name: /SSH keys/ }).click();
const existing = await p.evaluate(async () => (await (await fetch("/api/vault")).json()).filter((e) => e.kind === "ssh_key").length);
if (existing === 0) chk("the SSH keys tab explains that there are no keys yet", await p.getByText("No SSH keys yet").isVisible());
await p.screenshot({ path: "/s/shots/keys-empty.png" });

await p.getByRole("button", { name: "New SSH key" }).first().click();
const d = p.getByRole("dialog");
await d.getByLabel("Name", { exact: true }).fill(name);
chk("the form starts as an SSH key", await d.getByText("Private key").first().isVisible());
await d.getByRole("button", { name: "Generate key pair" }).click();
await d.getByText("New key pair.").waitFor({ timeout: 20000 });
const shown = await d.locator("code").first().innerText().catch(() => "");
const fp = (await d.getByText(/^SHA256:/).first().innerText()).trim();
const pub = (await d.locator("code", { hasText: /^ssh-ed25519 / }).first().innerText()).trim();
chk("a new Ed25519 key pair shows its fingerprint and public key", /^SHA256:[A-Za-z0-9+/]{43}$/.test(fp) && pub.startsWith("ssh-ed25519 ") && pub.endsWith(name), `${fp} | ${pub.slice(0, 40)}…`);
chk("the install command contains the public key", (await d.locator("code", { hasText: /authorized_keys/ }).first().innerText()).includes(pub.split(" ")[1]));
await p.screenshot({ path: "/s/shots/keys-form.png" });
await d.getByRole("button", { name: "Create entry" }).click();
await d.waitFor({ state: "detached" });

// The list
const row = p.locator("li", { hasText: name });
await row.waitFor({ timeout: 10000 });
chk("the key is listed with its type and fingerprint", (await row.innerText()).includes("Ed25519") && (await row.innerText()).includes(fp));
chk("the SSH keys tab counts the keys", /SSH keys\s*\d+/.test(await p.getByRole("tab", { name: /SSH keys/ }).innerText()));
await row.getByRole("button", { name: `Copy the public key of ${name}` }).click();
await p.waitForTimeout(300);
chk("the public key can be copied without a reason", (await clip()) === pub);
chk("a key has no password button", (await row.getByRole("button", { name: /Copy the password/ }).count()) === 0);
await p.screenshot({ path: "/s/shots/keys-list.png" });

// The entries tab shows it too, and the search finds it by fingerprint.
await p.getByRole("tab", { name: /Entries/ }).click();
await p.getByLabel("Search the vault").fill(fp.slice(7, 20));
chk("the search finds a key by its fingerprint", await p.locator("li", { hasText: name }).isVisible());
await p.getByLabel("Search the vault").fill("");

// Details
await p.getByRole("tab", { name: /SSH keys/ }).click();
await p.locator("li", { hasText: name }).getByRole("button", { name: name }).first().click();
const det = p.getByRole("dialog");
await det.getByRole("heading", { name: "SSH key" }).waitFor();
chk("the details show the fingerprint and the public key", (await det.innerText()).includes(fp) && (await det.innerText()).includes(pub.split(" ")[1]));
chk("a key has no password-change section", (await det.getByText("Password changes").count()) === 0);
await p.screenshot({ path: "/s/shots/keys-details.png" });
await p.keyboard.press("Escape");

// Editing shows the stored key
await p.locator("li", { hasText: name }).getByRole("button", { name: `More for ${name}` }).click();
await p.getByRole("menuitem", { name: "Edit" }).click();
await p.getByText("The stored key.").waitFor();
chk("editing shows the stored key's fingerprint", (await p.getByRole("dialog").innerText()).includes(fp));
await p.keyboard.press("Escape");

// Clean up
await p.locator("li", { hasText: name }).getByRole("button", { name: `More for ${name}` }).click();
await p.getByRole("menuitem", { name: "Delete" }).click();
await p.getByRole("dialog").getByRole("textbox").fill(name);
await p.getByRole("dialog").getByRole("button", { name: /Delete/ }).click();
await p.locator("li", { hasText: name }).waitFor({ state: "detached" });
chk("the key can be deleted", true);

console.log(`${ok} passed, ${bad} failed`);
await b.close();
