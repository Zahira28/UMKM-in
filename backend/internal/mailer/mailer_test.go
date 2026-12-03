package mailer_test

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"backend/internal/mailer"
)

func TestResendMailer_Send(t *testing.T) {
	var gotAuth string
	var gotBody map[string]any

	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		gotAuth = r.Header.Get("Authorization")
		_ = json.NewDecoder(r.Body).Decode(&gotBody)
		w.WriteHeader(http.StatusOK)
		_, _ = w.Write([]byte(`{"id":"abc"}`))
	}))
	defer server.Close()

	m := mailer.NewResendMailer("re_test", "UMKM-in <noreply@umkmin.site>", server.URL)
	err := m.Send(context.Background(), mailer.OTPMessage("ayu@example.com", "Ayu", "123456", 10))
	if err != nil {
		t.Fatalf("seharusnya berhasil, got: %v", err)
	}

	if gotAuth != "Bearer re_test" {
		t.Errorf("header Authorization salah: %q", gotAuth)
	}
	if gotBody["from"] != "UMKM-in <noreply@umkmin.site>" {
		t.Errorf("from salah: %v", gotBody["from"])
	}
	to, _ := gotBody["to"].([]any)
	if len(to) != 1 || to[0] != "ayu@example.com" {
		t.Errorf("to salah: %v", gotBody["to"])
	}
	if !strings.Contains(gotBody["html"].(string), "123456") || !strings.Contains(gotBody["text"].(string), "123456") {
		t.Error("isi email harus memuat kode OTP")
	}
}

func TestResendMailer_SendError(t *testing.T) {
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusForbidden)
		_, _ = w.Write([]byte(`{"message":"domain is not verified"}`))
	}))
	defer server.Close()

	m := mailer.NewResendMailer("re_test", "noreply@umkmin.site", server.URL)
	err := m.Send(context.Background(), mailer.OTPMessage("ayu@example.com", "Ayu", "123456", 10))
	if err == nil || !strings.Contains(err.Error(), "403") {
		t.Fatalf("diharapkan error HTTP 403, got: %v", err)
	}
}

func TestOTPMessage_EscapesName(t *testing.T) {
	msg := mailer.OTPMessage("x@example.com", "<script>alert(1)</script>", "654321", 10)
	if strings.Contains(msg.HTML, "<script>") {
		t.Error("nama pengguna harus di-escape di HTML")
	}
	if !strings.Contains(msg.Subject, "654321") {
		t.Errorf("subject harus memuat kode: %q", msg.Subject)
	}
}
