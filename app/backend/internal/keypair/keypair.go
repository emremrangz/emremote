// Package keypair describes and generates SSH key pairs for the vault. A private key is only ever read to work out
// what it is, or returned once to the person who asked for a new pair; nothing here stores or logs one.
package keypair

import (
	"crypto"
	"crypto/ecdsa"
	"crypto/ed25519"
	"crypto/elliptic"
	"crypto/rand"
	"crypto/rsa"
	"encoding/pem"
	"errors"
	"fmt"
	"strings"

	"golang.org/x/crypto/ssh"
)

// Info is what can be known about a key without keeping the private half secret from anyone: none of it is secret.
type Info struct {
	// Type is the SSH name of the key type: ssh-ed25519, ssh-rsa or ecdsa-sha2-nistp256 (nistp384, nistp521).
	Type string
	Bits int
	// Fingerprint is OpenSSH's SHA256 form, as shown by ssh-keygen -l.
	Fingerprint string
	// PublicKey is an authorized_keys line without a comment: "<type> <base64>".
	PublicKey string
}

// Kinds that Generate offers.
const (
	Ed25519 = "ed25519"
	RSA     = "rsa"
	ECDSA   = "ecdsa"
)

// rsaBits is the size of generated RSA keys (a variable so the tests can use a small one).
var rsaBits = 4096

func infoOf(pub ssh.PublicKey) Info {
	bits := 0
	if ck, ok := pub.(ssh.CryptoPublicKey); ok {
		switch k := ck.CryptoPublicKey().(type) {
		case *rsa.PublicKey:
			bits = k.N.BitLen()
		case *ecdsa.PublicKey:
			bits = k.Curve.Params().BitSize
		case ed25519.PublicKey:
			bits = 256
		}
	}
	return Info{
		Type:        pub.Type(),
		Bits:        bits,
		Fingerprint: ssh.FingerprintSHA256(pub),
		PublicKey:   strings.TrimSpace(string(ssh.MarshalAuthorizedKey(pub))),
	}
}

// Describe works out which key a private key (OpenSSH or PEM text) is. A key protected by a passphrase that was not
// given is described too when its format keeps the public half in the clear (OpenSSH's does); otherwise the error says why not.
func Describe(privateKey, passphrase string) (Info, error) {
	var (
		signer ssh.Signer
		err    error
	)
	if passphrase != "" {
		signer, err = ssh.ParsePrivateKeyWithPassphrase([]byte(privateKey), []byte(passphrase))
	} else {
		signer, err = ssh.ParsePrivateKey([]byte(privateKey))
	}
	if err == nil {
		return infoOf(signer.PublicKey()), nil
	}
	var missing *ssh.PassphraseMissingError
	if errors.As(err, &missing) && missing.PublicKey != nil {
		return infoOf(missing.PublicKey), nil
	}
	return Info{}, err
}

// Generate makes a new key pair of the given kind and returns the private key in OpenSSH format (comment is written
// into it, as ssh-keygen -C does) with its Info.
func Generate(kind, comment string) (string, Info, error) {
	var (
		priv crypto.PrivateKey
		err  error
	)
	switch kind {
	case Ed25519:
		_, priv, err = ed25519.GenerateKey(rand.Reader)
	case RSA:
		priv, err = rsa.GenerateKey(rand.Reader, rsaBits)
	case ECDSA:
		priv, err = ecdsa.GenerateKey(elliptic.P256(), rand.Reader)
	default:
		return "", Info{}, fmt.Errorf("unknown key type %q", kind)
	}
	if err != nil {
		return "", Info{}, err
	}
	block, err := ssh.MarshalPrivateKey(priv, comment)
	if err != nil {
		return "", Info{}, err
	}
	signer, err := ssh.NewSignerFromKey(priv)
	if err != nil {
		return "", Info{}, err
	}
	return string(pem.EncodeToMemory(block)), infoOf(signer.PublicKey()), nil
}
