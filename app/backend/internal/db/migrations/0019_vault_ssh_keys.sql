-- SSH keys in the vault show what they are without anyone having to reveal them: the type, size, fingerprint and
-- public key are not secret. They are worked out when a private key is saved, and for entries from before this
-- migration once the vault is unlocked.
ALTER TABLE credentials
    ADD COLUMN key_type        text NOT NULL DEFAULT '' CHECK (char_length(key_type) <= 64),
    ADD COLUMN key_bits        int  NOT NULL DEFAULT 0,
    ADD COLUMN key_fingerprint text NOT NULL DEFAULT '' CHECK (char_length(key_fingerprint) <= 128),
    ADD COLUMN public_key      text NOT NULL DEFAULT '' CHECK (char_length(public_key) <= 4096);
