package api

import (
	"context"
	"errors"
	"fmt"
	"testing"
	"time"

	"github.com/emremrangz/emremote/internal/store"
)

func TestSignInEnded(t *testing.T) {
	for _, err := range []error{errNoSession, errSessionExpired, store.ErrNotFound, fmt.Errorf("user: %w", store.ErrNotFound)} {
		if !signInEnded(err) {
			t.Errorf("%v must end the sign-in", err)
		}
	}
	// A cancelled request or a database problem says nothing about the sign-in.
	for _, err := range []error{context.Canceled, context.DeadlineExceeded, errors.New("connection refused")} {
		if signInEnded(err) {
			t.Errorf("%v must not sign anybody out", err)
		}
	}
}

func TestCookieOutlivesRenewals(t *testing.T) {
	created := time.Date(2026, 12, 1, 8, 0, 0, 0, time.UTC)
	for _, ttl := range []time.Duration{15 * time.Minute, 12 * time.Hour, 30 * 24 * time.Hour} {
		end := cookieExpiry(created, ttl)
		for _, after := range []time.Duration{0, 11 * time.Hour, 6 * 24 * time.Hour, 60 * 24 * time.Hour} {
			if renewed := renewedExpiry(created, created.Add(after), ttl); renewed.After(end) {
				t.Errorf("ttl %v: the sign-in can last until %v, the cookie only until %v", ttl, renewed, end)
			}
		}
	}
}
