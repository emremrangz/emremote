import { useState } from "react";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";
import { ApiError, errorMessage, post } from "@/lib/api";

export interface GeneratedKey {
  private_key: string;
  type: string;
  bits: number;
  fingerprint: string;
  public_key: string;
}

const CHOICES = [
  { value: "ed25519", label: "Ed25519 (recommended)" },
  { value: "rsa", label: "RSA 4096 (older servers)" },
  { value: "ecdsa", label: "ECDSA P-256" },
];

/** Makes a new SSH key pair on the server. The private key comes back once and is saved only when the entry is saved. */
export function KeyGenerator({ comment, onGenerated }: { comment: string; onGenerated: (key: GeneratedKey) => void }) {
  const [kind, setKind] = useState("ed25519");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const generate = async () => {
    setBusy(true);
    setError("");
    try {
      onGenerated(await post<GeneratedKey>("/api/vault/generate-key", { type: kind, comment: comment.trim() }));
    } catch (e) {
      setError(e instanceof ApiError && e.status === 429 ? "Other keys are being generated. Try again in a moment." : errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="mt-2">
      <p className="mb-1.5 text-xs text-subtle">Or make a new key pair here:</p>
      <div className="flex flex-wrap items-center gap-2">
        <Select className="input w-56" value={kind} onChange={(e) => setKind(e.target.value)} aria-label="Key type">
          {CHOICES.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </Select>
        <Button icon={<Sparkles className="h-3.5 w-3.5" />} onClick={generate} loading={busy}>
          Generate key pair
        </Button>
      </div>
      {error && <p className="mt-1.5 text-xs text-danger">{error}</p>}
    </div>
  );
}
