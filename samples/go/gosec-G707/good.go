package sample

import (
	"net/http"
	"net/mail"
	"net/smtp"
)

// Notify parses the address first, so only one well-formed mailbox gets through.
func Notify(r *http.Request) error {
	to, err := mail.ParseAddress(r.FormValue("email"))
	if err != nil {
		return err
	}
	msg := []byte("Subject: Welcome\r\n\r\nThanks for signing up.\r\n")
	return smtp.SendMail("mail.internal:25", nil, "noreply@example.com", []string{to.Address}, msg)
}
