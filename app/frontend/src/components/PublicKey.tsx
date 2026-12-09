import { Terminal } from "lucide-react";
import { CopyButton } from "@/components/ui/misc";

/** The key's line for an authorized_keys file: the public key with the entry's name as its comment. */
export const authorizedKeysLine = (publicKey: string, name: string) => `${publicKey} ${name.replace(/\s+/g, "-")}`.trim();

/** The command that installs the public key for the account that signs in on a Linux or Unix server. */
const installCommand = (publicKey: string, name: string) =>
  `mkdir -p ~/.ssh && chmod 700 ~/.ssh && echo '${authorizedKeysLine(publicKey, name)}' >> ~/.ssh/authorized_keys && chmod 600 ~/.ssh/authorized_keys`;

/** What a key is (none of this is secret), with the public key and how to put it on a server. */
export function PublicKeyBox({ name, type, bits, fingerprint, publicKey }: { name: string; type: string; bits: number; fingerprint: string; publicKey: string }) {
  return (
    <div className="space-y-3 text-sm">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
        <span>
          <span className="text-subtle">Type</span> <span className="font-mono text-fg">{keyLabel(type, bits)}</span>
        </span>
        <span className="flex min-w-0 items-center gap-1">
          <span className="text-subtle">Fingerprint</span> <span className="break-all font-mono text-fg">{fingerprint}</span>
          <CopyButton value={fingerprint} label="Copy the fingerprint" />
        </span>
      </div>
      {publicKey && (
        <>
          <div>
            <p className="label">Public key</p>
            <div className="flex items-start gap-2">
              <code className="max-h-24 flex-1 overflow-auto break-all rounded-md border border-border bg-surface-2 px-3 py-2 font-mono text-xs">{authorizedKeysLine(publicKey, name)}</code>
              <CopyButton value={authorizedKeysLine(publicKey, name)} label="Copy the public key" className="mt-1.5" />
            </div>
          </div>
          <div>
            <p className="label">Install it on a server</p>
            <div className="flex items-start gap-2">
              <code className="max-h-24 flex-1 overflow-auto break-all rounded-md border border-border bg-surface-2 px-3 py-2 font-mono text-xs">
                <Terminal className="mr-1.5 mb-0.5 inline h-3 w-3 text-subtle" />
                {installCommand(publicKey, name)}
              </code>
              <CopyButton value={installCommand(publicKey, name)} label="Copy the install command" className="mt-1.5" />
            </div>
            <p className="mt-1 text-2xs text-subtle">Run it on the server, signed in as the account that should accept this key.</p>
          </div>
        </>
      )}
    </div>
  );
}

/** "Ed25519", "RSA 4096", "ECDSA 256" for an SSH key type name and size. */
export function keyLabel(type: string, bits: number): string {
  const name = type === "ssh-ed25519" ? "Ed25519" : type === "ssh-rsa" ? "RSA" : type.startsWith("ecdsa-") ? "ECDSA" : type === "unknown" ? "Unreadable key" : type;
  return type === "ssh-ed25519" || !bits ? name : `${name} ${bits}`;
}
