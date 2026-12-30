package api

import (
	"testing"
	"time"
)

func TestAccessSessionLimits(t *testing.T) {
	now := time.Now()
	idle := &sshAccess{created: now.Add(-20 * time.Minute), lastUsed: now.Add(-11 * time.Minute)}
	old := &sshAccess{created: now.Add(-61 * time.Minute), lastUsed: now}
	fresh := &sshAccess{created: now.Add(-20 * time.Minute), lastUsed: now.Add(-time.Minute)}
	if !idle.overdue(now) || !old.overdue(now) || fresh.overdue(now) {
		t.Fatalf("idle %v, old %v, fresh %v", idle.overdue(now), old.overdue(now), fresh.overdue(now))
	}
	// A transfer that takes longer than the limits is not cut off.
	for _, a := range []*sshAccess{idle, old} {
		first, second := a.hold(), a.hold()
		if a.overdue(now) {
			t.Fatal("closed during a transfer")
		}
		first()
		first() // releasing twice counts once
		if a.overdue(now) {
			t.Fatal("closed while the second transfer was running")
		}
		second()
	}
	if idle.overdue(time.Now()) {
		t.Fatal("the end of a transfer counts as use")
	}
	if !old.overdue(time.Now()) {
		t.Fatal("the total limit applies again after the transfer")
	}
}
