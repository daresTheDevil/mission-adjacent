package sample

import (
	"net/http"
	"net/smtp"
)

// Notify mails the address the request sends, as given. net/smtp refuses CR
// and LF in it, but nothing checks it's one well-formed mailbox.
func Notify(r *http.Request) error {
	to := r.FormValue("email")
	msg := []byte("Subject: Welcome\r\n\r\nThanks for signing up.\r\n")
	return smtp.SendMail("mail.internal:25", nil, "noreply@example.com", []string{to}, msg)
}
