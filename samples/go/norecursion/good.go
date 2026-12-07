package sample

// Fact loops, so its stack use is fixed.
func Fact(n int) int {
	result := 1
	for i := n; i > 1; i-- {
		result *= i
	}
	return result
}

// Worker runs one job, then hands the next to a new goroutine. A goroutine
// starts on its own stack, so this one doesn't grow.
type Worker struct{ jobs chan func() }

// Run does one job and starts itself again for the next.
func (w *Worker) Run() {
	job, ok := <-w.jobs
	if !ok {
		return
	}
	job()
	go w.Run()
}
