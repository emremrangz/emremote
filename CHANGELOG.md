# Changelog

## 0.1.25 (2026-12-31)

- **Files: the open folder stays after a pause.** The SSH access behind the file browser closes after 10 minutes without
  use. The next upload then failed and the file browser started again in the home folder. It now reopens the access by
  itself and carries on: uploads, downloads, new folders and copies between servers continue in the folder that was open.
  A failed upload has a **Retry** button, and the same file can be chosen twice in a row.
- **Files: long transfers are no longer cut off.** An upload, download or copy that took longer than 10 minutes (or
  crossed the one-hour limit of the access) was closed in the middle. The limits now wait for a running transfer.
- **Fewer unexpected sign-in screens.**
  - A request the server could not check (the database was busy or restarting) was answered like an ended sign-in, which
    signed the browser out and closed its remote sessions. It is now answered as a temporary problem.
  - A refresh while the server did not answer showed the sign-in screen although the sign-in was still valid. The page now
    says so and opens by itself when the server is back.
  - The browser's cookie could end after 12 hours while the sign-in had been renewed by an open remote session.
- **Vault: copying is easier to find.** The list and the details of an entry have clear **Username** and **Password** copy
  buttons. When a password cannot be copied (the entry is connect only, needs a check-out or an approval, or you may only
  use it), a locked button says why and leads to the setting or the check-out, instead of the button being missing.
  Copying also works from dialogs in browsers that refuse direct clipboard access, and says so when it does not.
- **Vault: tidier list.** Name, strength and status share one line, addresses are small copy buttons below it, and the
  actions line up on the right.
- **Disconnect has a new icon** (a pulled plug instead of a power symbol, which looked like shutting the computer down).
- Dependency updates: Go 1.26.12, x/crypto 0.60.0, x/net 0.63.0, go-nfs-client 0.0.1, and frontend packages (Radix dialog
  and dropdown menu, react-query, react-router, fonts, postcss, typescript-eslint).

## 0.1.24 (2026-12-09)

- **SSH keys in the vault.** A new **SSH keys** tab lists every key with its type, size and fingerprint and has a
  **Public key** button; the entry's details show the public key and the command that installs it on a server (none of
  it is secret, so no reason is asked). **Generate key pair** in the form makes an Ed25519, RSA 4096 or ECDSA key on the
  server and returns it once, to be saved with the entry. Keys saved by earlier versions are described once the vault is
  unlocked. See [docs/VAULT.md](docs/VAULT.md#ssh-keys).
- **A sign-in is no longer cut off while a remote session is in use.** The longest-sign-in limit (12 hours by default)
  ended the sign-in and every remote session of it even when someone was working in one. A sign-in with a remote
  session open is now renewed every minute, for up to 7 days after signing in (or the setting, if longer), and the
  browser's cookie follows.
- **Reconnecting after a dropped connection now works for longer.** A network error while reconnecting was treated as a
  refusal, and the retries lasted about nine seconds. RDP and VNC sessions now retry for about a minute, which covers
  Wi-Fi roaming and a VPN reconnecting.
- **Security: built with Go 1.26.11.** Earlier builds contained a vulnerability in Go's `net/http` (GO-2026-6859).
- **WebSocket library moved to the fix for GO-2026-6278** (a weak random mask key in gorilla/websocket). Only programs that
  connect as a WebSocket *client* are affected and emremote never does, but the vulnerability scan flagged it. The fix is
  a commit after 1.5.3 because the library has no newer release.
- Dependency updates: pgx 5.13.0, sftp 1.13.13, x/crypto 0.59.0, Node 22.23.5, and frontend packages (react-query,
  react-router, vite, postcss, autoprefixer, typescript-eslint).

## 0.1.23 (2026-11-19)

- **Right-click in RDP no longer asks for clipboard access, and no longer waits.** Since 0.1.22 a right click asked
  Chrome for clipboard access and waited up to eight seconds for the answer. The remote menu that opened then closed
  Chrome's question unanswered, and after a few of those Chrome blocked the clipboard for the whole site by itself, which
  also broke right-click paste in the SSH terminal. A right click now reads this computer's clipboard only when access is
  already allowed; the session's **Clipboard** panel has an **Allow clipboard access** button and explains how to undo a
  block.
- **Right-click in the SSH terminal works without clipboard access.** Where the browser refuses to let the page read the
  clipboard, right-click opens the browser's own menu, whose Paste needs no permission, instead of only showing a hint.
- **Pasting the same text again in RDP is reliable.** Ctrl+V and ⌘V sent the text to the remote clipboard on every
  paste. Each update makes Windows replace its clipboard, and a paste that arrived meanwhile pasted nothing. Text the
  remote clipboard already holds is no longer sent again, and new text gets a little more time (0.5 s) before the
  remote paste shortcut.

## 0.1.22 (2026-11-18)

- **Mac: ⌘ no longer presses the Windows key in RDP sessions.** ⌘ was sent as the Windows key the moment it went down,
  so ⌘V, ⌘C or ⌘Tab let Windows see the key go down and up alone and open the Start menu. ⌘ now waits for the next key:
  ⌘V, ⌘C and other shortcuts become Ctrl shortcuts, ⌘ alone does nothing (the toolbar has the Windows key).
- **Text copied on this computer reaches the remote clipboard more reliably.** In Chrome and Edge (once clipboard access
  is allowed) the remote clipboard follows this computer's every few seconds, so right-click → Paste on the remote side
  uses what was just copied in another window. A right click waits until the remote clipboard has the text, including
  while the browser asks for permission. Safari and Firefox now read the clipboard on a right click too, after their own
  Paste confirmation.
- **Hidden toolbar:** a small arrow stays at the top. Pointing at it shows the toolbar until the pointer leaves; clicking
  it brings the toolbar back.
- **New session** (workspace) lists devices with their operating system or distribution logo, favorites, groups and
  tags, one button per connection method, a filter by group, and search by tag or group.
- **Workspace tabs redesigned:** flat tabs with the device's logo, name and protocol, a thin accent on the active tab, a
  small state dot only when a session is not connected, drag to reorder, and a compact layout switch.
- **Connections reconnect after a drop.** When the network drops for a moment, RDP and VNC sessions reconnect by
  themselves (up to three times; RDP returns to the same Windows session). Sessions ended on purpose are not retried.
- **Smoother pointer:** mouse movement is sent at most once per screen frame instead of on every event, which keeps
  sessions responsive with high-rate mice and on slower links.
- **Sharper VNC by default:** *Automatic* picture quality is now 8 with compression 2 instead of the VNC library's
  fallback of 5 and 3, which blurred text.

## 0.1.21 (2026-11-10)

- **New SSH terminal, drawn in the browser.** SSH sessions now open in a built-in terminal (xterm.js) carried by
  emremote's own SSH client instead of the gateway's terminal, which was drawn on the server and sent as pictures and did
  not support bracketed paste.
  - Typing, scrolling and large outputs are as quick as in a desktop SSH client.
  - Pasting a script into nano or vim keeps its indentation: a paste arrives as one bracketed paste instead of typed
    lines that the editor's auto-indent shifted.
  - Copy and paste like PuTTY and MobaXterm: selecting copies, right-click pastes (with text selected it only copies),
    middle click pastes, Ctrl+V / Shift+Insert paste, Ctrl+Shift+C copies, Ctrl+C stays the interrupt key.
  - Ctrl+Shift+F finds text, Ctrl +/- changes the text size, links are clickable, theme and font apply without
    reconnecting, and after the session ends the output stays readable (R or Enter reconnects).
  - A wrong or missing password is asked for in the browser (used once, not stored); a changed host key is refused
    before the terminal opens.
  - Recording, sharing (view only), files, snippets, the vault check-out, jump hosts and the activity log work as
    before. Set a connection's **Terminal** to **Gateway** to keep the old terminal for a device; Telnet is unchanged.
- **SSH recordings are text.** Sessions in the built-in terminal are recorded as asciicast v2 (output only, never the
  keyboard). The player redraws them sharply, plays at 1x to 8x, can skip long pauses and **finds** a word in what the
  session printed (jumping to that moment). They download as a text transcript or as a `.cast` file.
- **Recording player shows the pointer.** The mouse was always recorded, but on a large screen shown smaller it was a tiny
  arrow. The player now draws a halo around the pointer, a ring where each click happened (left, middle and right in
  different colors) and, if you switch it on, a short trail. The timeline shows how busy the pointer was and marks every
  click, with buttons to jump to the previous or next click, back and forward 10 seconds, and full screen. The two pointer
  choices are remembered in the browser. Recordings over 200 MB play without the highlight.
- Recordings are downloaded once for playback instead of streamed, so playback starts when the file has arrived (the
  progress is shown).

## 0.1.20 (2026-11-10)

- **Security updates of dependencies.** The database driver (pgx 5.12.0) fixes two high-severity issues; emremote does not
  use the affected features (simple-protocol batches, `require_auth` and `channel_binding` settings), so this is
  preventive.
- Build images updated to Go 1.26.10 and Node 22.23.4; SFTP library 1.13.12 and several frontend packages (react-query,
  react-router, autoprefixer, postcss, typescript-eslint) updated to their latest patch and minor versions.

## 0.1.19 (2026-10-29)

- **Quick copy in the vault list:** each entry has copy buttons for the username, the password (or token) and the
  addresses of the devices that use it. Copying a shared entry's secret asks for a reason, like Show, and is written to
  the activity log; the last reason is offered again for the next copy.
- **"Remember me" is removed** from the sign-in screen, from Settings → Sign-in sessions and from the environment
  (`EMREMOTE_REMEMBER_DAYS` is no longer read). Every sign-in follows the normal sign-in limits.

## 0.1.18 (2026-10-29)

- **Vault for privileged accounts.** Credentials became the **Vault** (sidebar): sign-ins, SSH keys, API tokens and
  secure notes, with folders, tags, a web address and a description.
  - **Show and copy with a reason**, written to the activity log (never the values); values hide again after 30 seconds.
    Entries can be **connect only**. Saved credentials from earlier versions start as connect only.
  - **One-time codes:** store the secret of a two-factor sign-in and the vault shows the current 6-digit code.
  - **Check-out:** shared entries can be used by one person at a time, for a limited time, with a reason. Sessions, files
    and system information need the check-out too. Expired check-outs are checked in and the holder's sessions end.
  - **Approval:** members request access, another administrator approves or rejects it (Vault → Requests, with a count in
    the sidebar). **Break-glass** gives emergency access without approval, flagged in the activity log.
  - **Sharing:** administrators give members or teams "use" (connect without seeing) or "use and show" access per entry.
  - **Password rotation on Linux and Unix** over SSH, on request, on a schedule or after every check-in: `passwd` as the
    account itself, or `chpasswd` as root or through sudo. The new password is confirmed by signing in with it.
  - **History** of every value (show an older one, make it current) and a **Health** report (weak, reused, overdue and
    old passwords, failed rotations).
  - **Password policy** for generated and rotated passwords under Settings → Access.
- Documentation: session recording is no longer listed as missing (docs/LIMITATIONS.md, docs/ARCHITECTURE.md,
  docs/SECURITY.md).

## 0.1.17 (2026-10-24)

- **Settings is organized in tabs:** Appearance (theme and terminal), Account (password, two-factor, signed-in browsers),
  Access (allowed target networks, jump hosts, sign-in limits; administrators), Recording (administrators) and System
  (active remote sessions, system information). The recording card is split into sections.
- **Add and edit device dialog** is more compact: the location is one row (city, latitude, longitude) with the map one click
  away, and the edit dialog fits the window without scrolling.
- **Recordings on a network share, set up in Settings.** Choose an SMB or NFS share (server, share or export, folder,
  user and password) under Session recording, with a Test connection button. Finished recordings are copied to the share by
  emremote's own SMB and NFS clients (nothing is mounted, no `.env` or compose changes); playback, download and deletion
  work from the share, and a share that is down only delays the copy. The `EMREMOTE_RECORDINGS_*` values in
  `.env` that 0.1.14 documented are removed, because the share is now set in Settings.

## 0.1.16 (2026-10-24)

- GitHub Actions updated: checkout, setup-go and setup-node v7; Docker setup-qemu, setup-buildx and login v4; metadata v6;
  build-push v7.
- Dependency updates: React Query 5.104.5 and typescript-eslint 8.72.

## 0.1.15 (2026-10-24)

- **Recordings download as MP4.** The Download button of a recording offers a video (MP4) made in the browser, besides the
  raw `.guac` file.
- Dependency updates: golang.org/x/crypto 0.58.0 (with x/sync, x/sys, x/text) and the minor and patch updates of the
  Radix dialog and dropdown menu, React Query, PostCSS and Vitest.

## 0.1.14 (2026-10-23)

- **Session recording** (Settings > Session recording, off by default): record the screen of SSH, Telnet, RDP and VNC sessions
  and play them back in the browser under **Recordings** (seek, pause, raw download). Choose to record every connection or
  only chosen devices, which protocols, per-device exceptions ("always" or "never"), how long to keep recordings and a size
  limit. Recorded sessions show a REC mark in the toolbar. The keyboard is never recorded. Recordings are stored in a Docker
  volume (`recordings`) or, with three values in `.env`, on an NFS or SMB share (docs/RECORDING.md). Administrators see
  everything; everyone else sees only their own recordings. Viewing and deleting are in the activity log.
- **Add device dialog** is wider and roomier; the location is a full-width section with search, labelled latitude and
  longitude fields and an always visible map.
- **Tags** open a dropdown of the existing tags (filtered as you type, keyboard friendly).
- **Device page:** Details sit under Connection methods (no empty right column); Wake, Quick view, Connect and Edit device
  are the same color, size and shape.
- **Terminal themes:** 27 themes (Monokai, Gruvbox, Tokyo Night, Catppuccin, GitHub, Material, Rosé Pine, Everforest,
  Night Owl, Ayu, Zenburn, Tango, Amber, Paper and more). The Settings preview now shows what a real session does: the
  prompt and typed commands use the theme's text color, and the 16 colors appear where remote programs use them.

## 0.1.13 (2026-10-22)

- **A device in several groups:** a device can belong to more than one group (the first is its main group). Every group
  counts it, a group granted to a person reaches the devices in it, and deleting the main group leaves the next one in
  charge. JSON exports and imports keep all groups.
- **VMware ESXi** is a device kind of its own, with the VMware logo. It has no system overview (its shell is not a Linux
  shell), so that tab is hidden; files over SFTP and terminals work as for any SSH server.
- **Proxmox VE hosts** show the Proxmox logo and version instead of Debian (found by the "-pve" kernel and `pveversion`);
  hosts read earlier are read again once.

- **Device locations:** when adding or editing a device you can say where it is: search a city from a built-in list,
  click the map, or type coordinates. Nothing is sent to a map service.
- **Map on the Overview page:** the located devices on a world map; devices close to each other become one marker with a
  count, and a click lists them. Colours follow reachability. The outlines ship with the application (Natural Earth,
  public domain), so the map also works without internet access.
- **Clone a device:** "Clone device" (device page menu and the list's row menu) creates a new device of the same kind in
  the same group with the same tags and place, copies its connection methods and, when the original is yours (or shared and
  you are an administrator), the saved passwords and keys too. Pinned SSH host keys and RDP certificates are not copied; the
  clone records its own on the first connection. A member cloning a shared device never receives its saved passwords.
- Locations are part of the JSON export and import.

## 0.1.12 (2026-10-22)

- **Allowed target networks in Settings:** administrators add the public servers or networks emremote may connect to
  without editing `.env` or restarting (Settings, "Allowed target networks"; one address or network per line). `0.0.0.0` or
  `::` allows every address, after a warning. What is saved replaces `EMREMOTE_ALLOWED_TARGET_NETWORKS`; "Use the default"
  goes back to it.
- Link-local addresses (169.254.0.0/16, which includes the cloud metadata service) are now always refused, so a wide allowed
  list can never reach them. Loopback, multicast and emremote's own networks were and are refused too.
- `tests/stack.sh` starts the isolated test stack (the application, the test servers and a simulated switch) and runs the
  end-to-end suites.

## 0.1.11 (2026-10-21)

- **Right click in SSH and Telnet terminals:** with text selected it now only copies (and clears the selection) instead of
  copying and then pasting the text back into the shell; without a selection it pastes, as in PuTTY and Windows Terminal.
- **A sign-in that ended is noticed:** a tab that nobody touches used to keep showing the app after the server had
  ended the sign-in (idle timeout, longest sign-in, signed out elsewhere), while connections no longer worked until a
  refresh. The page now checks in the background every 30 seconds and when you come back to it, and goes to the
  sign-in screen with a note. The background check does not count as activity, so a forgotten tab still times out.
- **The sign-in screen says why you are there:** when a sign-in ended on the server it now says so ("Your sign-in ended (it
  timed out or was ended elsewhere)"), after a restart it says that, and when the browser sent no cookie at all there is no
  note. That makes it easy to tell a restart, a timeout and a browser that does not keep cookies apart.
- **Sign-in limits in Settings:** administrators choose how long an unused sign-in lasts, the longest sign-in and how
  long "remember me" keeps a browser signed in (Settings, "Sign-in sessions"). What is saved replaces the environment
  defaults; open remote sessions still count as activity.

## 0.1.10 (2026-10-18)

- **Sign-in screen:** a neofetch-style header with the emremote logo and facts about the installation (version,
  Docker or other runtime, container OS, architecture, Go version, uptime; `EMREMOTE_LOGIN_INFO=false` hides them).
  The login is typed line by line like in a terminal: login, Enter, password, Enter, then **remember me (yes/no)**.
- **Remember me:** a yes keeps the browser signed in for 30 days (`EMREMOTE_REMEMBER_DAYS`, `0` turns it off; at most
  7 days unused) with a cookie, so people do not have to sign in again all the time.
- The GitHub link sits in the title bar of the terminal window. The hints at the bottom now also show how to reset
  two-factor and how to update from the server.
- Removed code that nothing used (found with Knip and Go's deadcode); Knip now runs in CI so unused code is caught early.

## 0.1.9 (2026-10-17)

- **Update from the interface (optional):** the "Update available" notice opens a window with the release notes and, when the
  optional `updater` container is on (`COMPOSE_PROFILES=updater`), an **Update now** button. It backs up the database,
  downloads the new image, restarts, checks that it is healthy (and goes back to the old version if not), shows the
  progress, and reloads the page afterwards. See docs/DEPLOYMENT.md for what the updater can do and why it is off by default.
- Images carry their version in the `org.opencontainers.image.version` label.
- **Quick view:** next to Connect there is now a button (and a menu section) that opens the session in a large
  window on top of the current page, without leaving it or opening another browser window. Closing it
  ends the session; "Open in window" moves it to the workspace. Escape goes to the remote computer, not to
  the window.
- The Wake button is no longer shown for virtual machines and containers, which have no network card to wake.
- Closing a connected session tab in the workspace asks for confirmation in a dialog first.
- `emremote reset-2fa <user>` turns two-factor off from the server without changing the password.
- README: installing from the ZIP file, what to do when locked out, a clearer support section.
- The front end is checked with ESLint (`npm run lint`) in CI, next to the type check and the tests.
- npm packages: minor and patch updates.
- The buttons at the top of a device page (Wake, Quick view, Connect, Edit device) have the same size.

## 0.1.8 (2026-10-16)

- The check for a newer release (and the GitHub star count) now runs every hour instead of every 12 hours.

## 0.1.7 (2026-10-16)

- `scripts/update.sh` prints short progress lines; the details of git, the backup and docker appear only when
  a step fails.
- The star count and the "Update available" notice retry after 10 minutes when GitHub cannot be reached,
  instead of waiting 12 hours.
- Dependabot groups minor updates and skips major versions; the end-to-end suite runs in CI.

## 0.1.6 (2026-10-15)

- A Sponsor button in the top bar and a README section link to GitHub Sponsors (no bank details).
  `EMREMOTE_HIDE_SPONSOR=true` hides the button.

## 0.1.5 (2026-10-15)

- Removed the Donate button, its dialog, the `EMREMOTE_HIDE_DONATE` setting and the bank details from the
  README. Screenshots show the current interface.

## 0.1.4 (2026-10-15)

- **Switches, routers and firewalls:** "Network" is now a device kind in Add device (SSH or Telnet). Over
  SSH emremote reads the vendor, firmware, model, serial number, uptime, CPU and memory with a few fixed
  read-only `show` commands, and shows the vendor logo. Cisco IOS/IOS XE/NX-OS, Juniper Junos, MikroTik
  RouterOS, Huawei VRP and HPE/Aruba (ProCurve, AOS-CX) are recognised; other vendors still work for
  terminals. These devices have no Files tab. Checked with a simulated Cisco switch and sample output
  of the other vendors, not with real hardware of each brand.
- A new installation starts with three shared groups: Workstations, Servers and Network. Existing
  installations are not changed.
- GitHub button with the star count in the top bar and on the sign-in and setup screens.

## 0.1.3 (2026-10-15)

- The sidebar footer tells administrators when a newer release exists ("Update available") instead of
  repeating the gateway status, which is now the dot's tooltip. emremote checks GitHub's latest release
  every 12 hours; `EMREMOTE_UPDATE_CHECK=false` turns it off.

## 0.1.2 (2026-10-15)

- **Empty-database guard:** if a server that was set up before comes up with no accounts (usually a data
  folder that is not mounted), first-time setup is refused with an explanation instead of letting a stranger
  create a new administrator. `EMREMOTE_ALLOW_EMPTY_DATABASE=true` starts over on purpose.
- **Audit log retention:** `EMREMOTE_AUDIT_RETENTION_DAYS` and `EMREMOTE_AUDIT_MAX_ENTRIES` (default one
  million) remove old entries every six hours.
- **Secrets from files:** `EMREMOTE_ENCRYPTION_KEY_FILE`, `EMREMOTE_DATABASE_URL_FILE` and
  `EMREMOTE_SETUP_TOKEN_FILE` (Docker secrets).
- Donate button in the top bar, with a way to hide it.
- SSH connections: "Allow legacy algorithms" lets emremote's own SSH client (files, system overview, jump
  host, host key lookup) talk to old switches and routers; modern algorithms are still preferred.
- `scripts/update.sh`: backup, pull, restart and health check in one command, from any folder.
- Release images carry build provenance and an SBOM and are signed with cosign (keyless). CI runs
  govulncheck, `npm audit` for production dependencies and CodeQL, and Dependabot watches dependencies.

## 0.1.1 (2026-10-15)

- **Set up without a token:** the first page creates the administrator and signs in, in the same
  terminal-style window as the sign-in screen. Setup is limited to private-network addresses, or
  protected by an optional `EMREMOTE_SETUP_TOKEN`.
- **Published images and one-step install:** `docker compose pull && docker compose up -d`
  (amd64 and arm64, from the GitHub Container Registry on every `v*` tag), `scripts/install.sh` and
  `scripts/init-env.sh`, which also picks free ports when 80 and 443 are taken.
- **SSH key files:** choose or drop a `.pem`, `id_rsa` or `id_ed25519` file instead of pasting; keys are
  checked when saved (wrong passphrase, public key, PuTTY format are explained) and stored encrypted.
- Favicon uses the white terminal icon.
- **Donate button** in the top bar with support details; each person can hide it, and operators can
  remove it with `EMREMOTE_HIDE_DONATE=true`.

## Before the first tag

- **Session sharing:** a view-only link to a live session, with a viewer count, revocation and audit.
- **Wake-on-LAN:** MAC address per device (learned over SSH), Wake button, audited and rate limited.
- **RDP:** printing to PDF, microphone, RemoteApp, Hyper-V VMConnect (VM name or id).
- **SSH:** Backspace code and locale settings.
- **Workspace:** all sessions open as tabs in one window, with one, two (side by side or stacked) or
  four panes; hidden sessions stay connected and the keyboard follows the active pane.
- **Jump hosts:** reach devices that only a bastion can see (RDP, VNC, SSH, Telnet, files, system
  info), off by default and limited to `EMREMOTE_JUMP_TARGET_NETWORKS`. See docs/CONNECTIONS.md.
- **Two-factor authentication (TOTP)** with QR setup, recovery codes, a code line on the terminal-style
  login, administrator reset and CLI recovery.
- **Import and export** of devices (emremote JSON, CSV, OpenSSH config import) with preview and
  conflict handling; exports never contain secrets.
- **Command snippets** for terminal sessions: private, one-click insert, recent list, no keystroke
  recording.
- **Terminal appearance:** ten color themes, three fonts and a text size, per browser from the
  toolbar or per connection.
- Paste into RDP and VNC waits a little longer (350 ms) for the remote clipboard to update.
- **Multi-user:** a Users screen for accounts, teams, permissions and shared-inventory access
  (everything, selected devices and groups, or nothing). Members can keep a private inventory that
  starts empty. Per-user favorites and recent activity, per-user vault keys, administrator password
  reset, disable and delete (keeping or removing the user's inventory). Migration 0005 keeps all
  existing data as the shared inventory. See docs/USERS.md.
- **Clipboard that always works:** Ctrl+V / ⌘V / Shift+Insert paste local text into RDP, VNC and
  SSH/Telnet sessions without any browser permission (the text is synced, then the target's own
  paste shortcut is sent). Right-click paste uses the same text, and is refreshed from the local
  clipboard in Chromium where allowed. Remote copies reach the local clipboard, retried on the next
  gesture if the browser refuses. ⌘ shortcuts map to Ctrl on Windows/Linux. "Type it" types text
  key by key for sign-in screens. Dragging a selection under the toolbar no longer stops.
- **Context-aware session toolbar:** keys and shortcuts per target (Windows, macOS, Linux desktop,
  terminal); display settings only where they apply.
- **SFTP transfer** page: copy files and folders directly between two servers (SFTP or RDP transfer
  drives) with progress, cancel and skip/overwrite, audited as `file.copy`.
- **Quick connect** on Overview: connect to a host without adding it; nothing is saved unless
  "Save as a device" is ticked. The password is kept only in server memory for that browser session.
- **Statistics** page: favorites, recently added devices, and connection type, OS and reachability
  breakdowns (moved off Overview).
- Terminal-style sign-in screen (Enter moves from login to password, then signs in).
- English-only UI: dates and relative times always use English, whatever the browser language,
  browser-native (localized) form validation bubbles were replaced with in-app messages, and em dashes were removed.

## 0.1.0: first release

- Device inventory with groups, tags, favorites, notes, search/filter, table and card views.
- Browser-based RDP, VNC and SSH sessions through Apache Guacamole guacd 1.6.0 and the official
  guacamole-common-js client. No agent on target computers.
- Live resize (RDP display-update, SSH), VNC scale-to-fit, HiDPI modes, fullscreen with keyboard
  lock, clipboard panel, special keys, credential prompts.
- RDP certificate pinning (with downgrade protection) and SSH host key pinning.
- Encrypted credential storage (AES-256-GCM): per-connection secrets or reusable saved credentials.
- TCP reachability probes as a truthful device status.
- Local authentication: Argon2id, secure session cookies, CSRF protection, rate limiting, one-time
  setup token, CLI password reset.
- Audit log of authentication, inventory changes and remote sessions.
- Docker Compose deployment: Caddy (HTTPS), distroless non-root application image, internal-only
  database and gateway networks, health checks, backup and restore scripts.
