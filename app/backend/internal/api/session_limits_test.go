package api

import (
	"testing"
	"time"
)

func TestValidateSessionLimits(t *testing.T) {
	ok := savedSessionLimits{IdleMinutes: 120, TTLMinutes: 720}
	if msg := validateSessionLimits(ok); msg != "" {
		t.Fatalf("valid values rejected: %s", msg)
	}
	bad := []savedSessionLimits{
		{IdleMinutes: 1, TTLMinutes: 720},
		{IdleMinutes: 120, TTLMinutes: 10},
		{IdleMinutes: 600, TTLMinutes: 300},
		{IdleMinutes: 20000, TTLMinutes: 720},
	}
	for i, v := range bad {
		if validateSessionLimits(v) == "" {
			t.Errorf("case %d accepted: %+v", i, v)
		}
	}
}

func TestLimitsFromSaved(t *testing.T) {
	l := limitsFromSaved(savedSessionLimits{IdleMinutes: 30, TTLMinutes: 480})
	if l.Idle != 30*time.Minute || l.TTL != 8*time.Hour {
		t.Fatalf("%+v", l)
	}
}

func TestRenewedExpiry(t *testing.T) {
	created := time.Date(2026, 12, 1, 8, 0, 0, 0, time.UTC)
	ttl := 12 * time.Hour
	// A sign-in in use is renewed to a full "longest sign-in" from now.
	now := created.Add(11 * time.Hour)
	if got := renewedExpiry(created, now, ttl); !got.Equal(now.Add(ttl)) {
		t.Fatalf("renewed to %v, want %v", got, now.Add(ttl))
	}
	// It is never renewed past seven days after signing in.
	now = created.Add(6*24*time.Hour + 20*time.Hour)
	if got := renewedExpiry(created, now, ttl); !got.Equal(created.Add(7 * 24 * time.Hour)) {
		t.Fatalf("renewed to %v, want the seven day limit", got)
	}
	// A longer "longest sign-in" setting wins over the seven days.
	if got := renewedExpiry(created, created.Add(29*24*time.Hour), 30*24*time.Hour); !got.Equal(created.Add(30 * 24 * time.Hour)) {
		t.Fatalf("renewed to %v, want the setting's limit", got)
	}
}
