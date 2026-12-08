package sample

import (
	"net/http"
	"net/smtp"
)

// Notify mails whoever the request names. CRLF in it adds recipients or headers.
func Notify(r *http.Request) error {
	to := r.FormValue("email")
	msg := []byte("Subject: Welcome\r\n\r\nThanks for signing up.\r\n")
	return smtp.SendMail("mail.internal:25", nil, "noreply@example.com", []string{to}, msg)
}
