package mailer

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"log"
	"net/http"
	"time"
)

// Message adalah email yang akan dikirim.
type Message struct {
	To      string
	Subject string
	HTML    string
	Text    string
}

// Mailer mengirim email transaksional (misalnya kode OTP).
type Mailer interface {
	Send(ctx context.Context, msg Message) error
}

// ---------- Resend ----------

const defaultResendEndpoint = "https://api.resend.com/emails"

type resendMailer struct {
	apiKey   string
	from     string
	endpoint string
	client   *http.Client
}

// NewResendMailer membuat mailer yang mengirim lewat Resend HTTP API.
// endpoint boleh kosong (memakai API resmi); diisi hanya untuk pengujian.
func NewResendMailer(apiKey, from, endpoint string) Mailer {
	if endpoint == "" {
		endpoint = defaultResendEndpoint
	}
	return &resendMailer{
		apiKey:   apiKey,
		from:     from,
		endpoint: endpoint,
		client:   &http.Client{Timeout: 10 * time.Second},
	}
}

type resendRequest struct {
	From    string   `json:"from"`
	To      []string `json:"to"`
	Subject string   `json:"subject"`
	HTML    string   `json:"html,omitempty"`
	Text    string   `json:"text,omitempty"`
}

func (m *resendMailer) Send(ctx context.Context, msg Message) error {
	body, err := json.Marshal(resendRequest{
		From:    m.from,
		To:      []string{msg.To},
		Subject: msg.Subject,
		HTML:    msg.HTML,
		Text:    msg.Text,
	})
	if err != nil {
		return fmt.Errorf("gagal menyusun payload email: %w", err)
	}

	req, err := http.NewRequestWithContext(ctx, http.MethodPost, m.endpoint, bytes.NewReader(body))
	if err != nil {
		return fmt.Errorf("gagal membuat request email: %w", err)
	}
	req.Header.Set("Authorization", "Bearer "+m.apiKey)
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("User-Agent", "umkmin-backend/1.0")

	resp, err := m.client.Do(req)
	if err != nil {
		return fmt.Errorf("gagal menghubungi Resend: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		detail, _ := io.ReadAll(io.LimitReader(resp.Body, 1024))
		return fmt.Errorf("resend menolak email (HTTP %d): %s", resp.StatusCode, string(detail))
	}
	return nil
}

// ---------- Log (development) ----------

type logMailer struct{}

// NewLogMailer membuat mailer untuk development yang hanya mencetak email ke log.
func NewLogMailer() Mailer {
	return logMailer{}
}

func (logMailer) Send(_ context.Context, msg Message) error {
	log.Printf("[DEV MAIL] To: %s | Subject: %s\n%s\n", msg.To, msg.Subject, msg.Text)
	return nil
}
