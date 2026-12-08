package sample

// The key is in the source, so everyone with the repo has it.
const apiToken = "f62e5bcda4fae4f82370da0c6f20697b8f8447ef"

// AuthHeader sends the token from the source.
func AuthHeader() string {
	return "Bearer " + apiToken
}
