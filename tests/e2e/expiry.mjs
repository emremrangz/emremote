// What happens after a pause, in a real browser: the file browser keeps its folder when its SSH access has expired, an
// answer of the server that is not about the sign-in does not lead to the sign-in screen, and the vault says why a
// secret cannot be copied. Run with: tests/stack.sh expiry
import { chromium } from "playwright";

const U = process.env.EMREMOTE_URL;
const b = await chromium.launch({ args: [`--ignore-certificate-errors-spki-list=${process.env.CA_SPKI}`] });
const c = await b.newContext({ viewport: { width: 1400, height: 950 }, ignoreHTTPSErrors: true, colorScheme: "dark" });
await c.grantPermissions(["clipboard-read", "clipboard-write"], { origin: U });
const p = await c.newPage();
p.setDefaultTimeout(15000);
p.on("pageerror", (e) => console.log("PAGEERR", e.message.slice(0, 300)));
let ok = 0, bad = 0;
const chk = (n, v, extra = "") => { v ? ok++ : bad++; console.log(v ? "PASS" : "FAIL", n, extra); };
const shot = (n) => p.screenshot({ path: `/s/shots/${n}.png` });
const api = (method, path, body) =>
  p.evaluate(async ([method, path, body]) => {
    const csrf = (await (await fetch("/api/auth/me")).json()).csrf_token;
    const r = await fetch(path, { method, headers: { "Content-Type": "application/json", "X-CSRF-Token": csrf }, body: body ? JSON.stringify(body) : undefined });
    return { status: r.status, data: await r.json().catch(() => null) };
  }, [method, path, body]);

await p.goto(U);
await p.getByLabel("Username").fill("admin");
await p.keyboard.press("Enter");
await p.getByLabel("Password").fill(process.env.ADMIN_PASSWORD);
await p.keyboard.press("Enter");
await p.getByRole("link", { name: "Statistics" }).waitFor({ timeout: 20000 });

const id = Date.now().toString(36);
const dev = (await api("POST", "/api/devices", { name: `expiry-${id}`, hostname: "", address: process.env.TARGET_HOST, os: "linux", device_type: "server", description: "", notes: "", tags: [], group_ids: [], favorite: false })).data;
const conn = (await api("POST", `/api/devices/${dev.id}/connections`, { name: "SSH", protocol: "ssh", port: 12222, username: "tester", domain: "", credential_id: null, settings: {}, secret: { mode: "set", password: process.env.TARGET_PASSWORD } })).data;

// ---- Files: the access expires while a folder is open ----
const accesses = [];
p.on("response", async (r) => {
  if (r.request().method() === "POST" && r.url().endsWith("/ssh-access") && r.status() === 201) accesses.push((await r.json()).id);
});
// Closing the access on the server is what the timeout does.
const expire = () => api("DELETE", `/api/ssh-access/${accesses.at(-1)}`);
const later = (ms) => p.evaluate((ms) => { const now = Date.now.bind(Date); Date.now = () => now() + ms; }, ms);
const file = (name, text = "hello") => ({ name, mimeType: "text/plain", buffer: Buffer.from(text) });
const picker = p.locator('input[type="file"]');
const inFolder = (name) => p.getByRole("button", { name, exact: true });

await p.goto(`${U}/devices/${dev.id}`);
await p.getByRole("tab", { name: "Files" }).click();
await p.getByRole("button", { name: "New folder" }).click();
await p.getByRole("dialog").getByRole("textbox").fill(`keep-${id}`);
await p.getByRole("dialog").getByRole("button", { name: "Create" }).click();
await inFolder(`keep-${id}`).last().click();
await p.getByText("This folder is empty").waitFor();
const folder = `keep-${id}`;
const stillThere = async () => (await p.getByTitle("Click to type a path").innerText()).includes(folder);

let opened = accesses.length; // the page opened some for the System tab and this one
await expire();
await picker.setInputFiles(file("first.txt"));
await inFolder("first.txt").waitFor().catch(() => undefined);
chk("an upload after the access expired goes to the open folder", (await stillThere()) && (await inFolder("first.txt").isVisible()));
chk("the access was reopened once", accesses.length === opened + 1, `${accesses.length - opened} times`);

opened = accesses.length;
await expire();
await later(20 * 60_000);
await picker.setInputFiles(file("second.txt"));
await inFolder("second.txt").waitFor().catch(() => undefined);
chk("the same after a long pause (checked before sending the file)", (await stillThere()) && (await inFolder("second.txt").isVisible()) && accesses.length === opened + 1, `${accesses.length - opened} times`);
await shot("expiry-files");

await expire();
await p.getByRole("button", { name: "New folder" }).click();
await p.getByRole("dialog").getByRole("textbox").fill("sub");
await p.getByRole("dialog").getByRole("button", { name: "Create" }).click();
await inFolder("sub").waitFor().catch(() => undefined);
chk("creating a folder works after the access expired", (await stillThere()) && (await inFolder("sub").isVisible()));

await expire();
await later(20 * 60_000);
const dl = p.waitForEvent("download");
await inFolder("first.txt").dblclick();
chk("a download works after the access expired", (await (await dl).suggestedFilename()) === "first.txt" && (await (await dl).failure()) === null);

await picker.setInputFiles(file("first.txt", "changed"));
await p.getByRole("button", { name: "Overwrite" }).click();
await p.getByRole("button", { name: "Overwrite" }).waitFor({ state: "detached" });
await picker.setInputFiles(file("first.txt", "changed again"));
await p.getByRole("button", { name: "Overwrite" }).waitFor();
chk("the same file can be chosen twice in a row", true);

// ---- The sign-in: "no answer" is not "signed out" ----
let refused = 0;
await p.route("**/api/auth/me", (r) => (refused++ < 2 ? r.fulfill({ status: 503, contentType: "application/json", body: '{"error":{"code":"temporarily_unavailable","message":"x"}}' }) : r.continue()));
await p.goto(`${U}/vault`);
await p.getByText("Trying again").waitFor();
chk("a refresh while the server does not answer waits instead of asking to sign in", (await p.getByLabel("Username").count()) === 0);
await p.getByRole("heading", { name: "Vault", exact: true }).waitFor();
chk("the page opens by itself when the server answers again", new URL(p.url()).pathname === "/vault");
await p.unroute("**/api/auth/me");

// ---- Vault: copying, and why it is not possible ----
const secret = `S3cret-${id}-value`;
const entry = (name, extra = {}) => ({ name, username: "root", domain: "", kind: "login", folder: "Servers", tags: ["lab"], url: "https://192.168.1.10", description: "", reveal_policy: "allowed", access_policy: "open", max_checkout_minutes: 60, break_glass: false, rotation_connection_id: "", rotate_after_checkin: false, rotation_interval_days: 0, secret: { mode: "set", password: secret }, ...extra });
const made = [];
for (const [name, extra] of [[`open-${id}`, {}], [`locked-${id}`, { reveal_policy: "never" }], [`gated-${id}`, { access_policy: "exclusive" }]]) {
  const r = await api("POST", "/api/credentials", entry(name, extra));
  made.push(r.data?.id);
}
await p.reload();
const row = (n) => p.locator("li", { hasText: `${n}-${id}` });
await row("open").waitFor();
await shot("expiry-vault");
await row("open").getByRole("button", { name: /^Copy the password/ }).click();
await p.getByRole("dialog").getByLabel(/^Reason/).fill("e2e check");
await shot("expiry-vault-copy");
await p.getByRole("dialog").getByRole("button", { name: "Copy", exact: true }).click();
await p.getByRole("dialog").waitFor({ state: "detached" });
await p.waitForTimeout(300);
chk("the password is copied from the list", (await p.evaluate(() => navigator.clipboard.readText())) === secret);
chk("a connect-only entry has no copy button but says why", (await row("locked").getByRole("button", { name: /^Copy the password/ }).count()) === 0);
await row("locked").getByRole("button", { name: /is locked$/ }).click();
await p.getByRole("dialog").getByText("connect only").waitFor();
await shot("expiry-vault-locked");
await p.getByRole("button", { name: "Edit entry" }).click();
await p.getByText("Allow showing and copying").waitFor();
chk("an administrator gets from there to the setting", true);
await p.keyboard.press("Escape");
await row("gated").getByRole("button", { name: /is locked$/ }).click();
chk("an entry that needs a check-out offers it", await p.getByRole("dialog").getByRole("button", { name: "Check out" }).isVisible());
await p.keyboard.press("Escape");
await row("open").getByRole("button", { name: `open-${id}` }).first().click();
await p.getByRole("dialog").getByRole("button", { name: "Copy the password" }).waitFor();
chk("the details can copy the password too", true);
await shot("expiry-vault-details");
await p.keyboard.press("Escape");
await p.setViewportSize({ width: 420, height: 850 });
await shot("expiry-vault-narrow");
await p.setViewportSize({ width: 1400, height: 950 });

// ---- The disconnect button ----
await p.goto(`${U}/connect/${conn.id}`);
await p.getByRole("button", { name: "Disconnect" }).waitFor();
await p.waitForTimeout(800);
await shot("expiry-session");
await p.getByRole("button", { name: "Disconnect" }).click();
await p.getByText("Session ended").waitFor();
await shot("expiry-session-ended");
chk("a session can be ended with the toolbar", true);

// Clean up
await p.goto(U);
await p.getByRole("link", { name: "Statistics" }).waitFor();
const acc = await api("POST", `/api/connections/${conn.id}/ssh-access`, {});
const home = (await api("GET", `/api/ssh-access/${acc.data.id}/files`)).data.path;
await api("POST", `/api/ssh-access/${acc.data.id}/files/delete`, { paths: [`${home}/${folder}`], recursive: true });
await api("DELETE", `/api/ssh-access/${acc.data.id}`);
for (const m of made) if (m) await api("DELETE", `/api/credentials/${m}`);
await api("DELETE", `/api/devices/${dev.id}`);

console.log(`${ok} passed, ${bad} failed`);
await b.close();
