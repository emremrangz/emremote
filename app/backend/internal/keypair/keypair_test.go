package keypair

import (
	"crypto/rand"
	"crypto/rsa"
	"crypto/x509"
	"encoding/pem"
	"strings"
	"testing"

	"golang.org/x/crypto/ssh"
)

func TestGenerateAndDescribeAgree(t *testing.T) {
	rsaBits = 2048 // a full-size RSA key takes seconds to make
	cases := []struct {
		kind, typ string
		bits      int
	}{
		{Ed25519, "ssh-ed25519", 256},
		{ECDSA, "ecdsa-sha2-nistp256", 256},
		{RSA, "ssh-rsa", 2048},
	}
	for _, c := range cases {
		pemText, info, err := Generate(c.kind, "test key")
		if err != nil {
			t.Fatalf("%s: %v", c.kind, err)
		}
		if info.Type != c.typ || info.Bits != c.bits || !strings.HasPrefix(info.Fingerprint, "SHA256:") || !strings.HasPrefix(info.PublicKey, c.typ+" ") {
			t.Fatalf("%s: info %+v", c.kind, info)
		}
		if !strings.Contains(pemText, "BEGIN OPENSSH PRIVATE KEY") {
			t.Fatalf("%s: not an OpenSSH private key", c.kind)
		}
		back, err := Describe(pemText, "")
		if err != nil || back != info {
			t.Fatalf("%s: described %+v (%v), generated %+v", c.kind, back, err, info)
		}
		// The public key is what ssh itself would show: it parses and has the same fingerprint.
		pub, _, _, _, err := ssh.ParseAuthorizedKey([]byte(info.PublicKey))
		if err != nil || ssh.FingerprintSHA256(pub) != info.Fingerprint {
			t.Fatalf("%s: public key %q: %v", c.kind, info.PublicKey, err)
		}
	}
}

func TestGenerateRefusesUnknownKinds(t *testing.T) {
	if _, _, err := Generate("dsa", ""); err == nil {
		t.Fatal("an unknown kind was accepted")
	}
}

func TestDescribeKeyWithPassphrase(t *testing.T) {
	_, info, err := Generate(Ed25519, "")
	if err != nil {
		t.Fatal(err)
	}
	// Make a protected copy of a key we know.
	plain, _, err := Generate(Ed25519, "")
	if err != nil {
		t.Fatal(err)
	}
	raw, err := ssh.ParseRawPrivateKey([]byte(plain))
	if err != nil {
		t.Fatal(err)
	}
	block, err := ssh.MarshalPrivateKeyWithPassphrase(raw, "", []byte("open sesame"))
	if err != nil {
		t.Fatal(err)
	}
	protected := string(pem.EncodeToMemory(block))
	want, err := Describe(plain, "")
	if err != nil {
		t.Fatal(err)
	}
	with, err := Describe(protected, "open sesame")
	if err != nil || with != want {
		t.Fatalf("with the passphrase: %+v, %v", with, err)
	}
	// OpenSSH keeps the public half readable, so the key is described without the passphrase too.
	without, err := Describe(protected, "")
	if err != nil || without != want {
		t.Fatalf("without the passphrase: %+v, %v", without, err)
	}
	if _, err := Describe(protected, "wrong"); err == nil {
		t.Fatal("a wrong passphrase was accepted")
	}
	if with == info {
		t.Fatal("two keys with the same fingerprint")
	}
}

func TestDescribeOldPEMAndGarbage(t *testing.T) {
	k, err := rsa.GenerateKey(rand.Reader, 2048)
	if err != nil {
		t.Fatal(err)
	}
	old := string(pem.EncodeToMemory(&pem.Block{Type: "RSA PRIVATE KEY", Bytes: x509.MarshalPKCS1PrivateKey(k)}))
	info, err := Describe(old, "")
	if err != nil || info.Type != "ssh-rsa" || info.Bits != 2048 {
		t.Fatalf("old PEM format: %+v, %v", info, err)
	}
	for _, bad := range []string{"", "not a key", "-----BEGIN OPENSSH PRIVATE KEY-----\nAAAA\n-----END OPENSSH PRIVATE KEY-----"} {
		if _, err := Describe(bad, ""); err == nil {
			t.Fatalf("%q was accepted", bad)
		}
	}
}
