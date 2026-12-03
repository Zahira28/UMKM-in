package mailer

import (
	"fmt"
	"html"
)

// OTPMessage menyusun email berisi kode verifikasi OTP.
func OTPMessage(to, fullName, code string, validMinutes int) Message {
	name := fullName
	if name == "" {
		name = "Sobat UMKM"
	}

	text := fmt.Sprintf(
		"Halo %s,\n\nKode verifikasi akun UMKM-in Anda: %s\n\nKode berlaku selama %d menit. Jangan berikan kode ini kepada siapa pun.\n\nJika Anda tidak merasa mendaftar di UMKM-in, abaikan email ini.\n\nSalam,\nTim UMKM-in",
		name, code, validMinutes,
	)

	htmlBody := fmt.Sprintf(`<!DOCTYPE html>
<html lang="id">
<body style="margin:0;padding:24px;background:#f5f5f4;font-family:Arial,Helvetica,sans-serif;color:#1c1917;">
  <table role="presentation" width="100%%" cellpadding="0" cellspacing="0">
    <tr><td align="center">
      <table role="presentation" width="100%%" style="max-width:480px;background:#ffffff;border-radius:12px;padding:32px;" cellpadding="0" cellspacing="0">
        <tr><td>
          <p style="margin:0 0 4px;font-size:20px;font-weight:bold;">UMKM-in</p>
          <p style="margin:0 0 24px;font-size:14px;color:#57534e;">Verifikasi akun Anda</p>
          <p style="margin:0 0 16px;font-size:15px;">Halo %s,</p>
          <p style="margin:0 0 16px;font-size:15px;">Masukkan kode berikut untuk menyelesaikan pendaftaran:</p>
          <p style="margin:0 0 16px;font-size:32px;font-weight:bold;letter-spacing:8px;text-align:center;background:#f5f5f4;border-radius:8px;padding:16px;">%s</p>
          <p style="margin:0 0 16px;font-size:14px;color:#57534e;">Kode berlaku selama %d menit. Jangan berikan kode ini kepada siapa pun.</p>
          <p style="margin:0;font-size:13px;color:#a8a29e;">Jika Anda tidak merasa mendaftar di UMKM-in, abaikan email ini.</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`, html.EscapeString(name), html.EscapeString(code), validMinutes)

	return Message{
		To:      to,
		Subject: fmt.Sprintf("%s adalah kode verifikasi UMKM-in Anda", code),
		HTML:    htmlBody,
		Text:    text,
	}
}
