package main

import (
	_ "embed"
	"fmt"
	"os"
	"path/filepath"
)

const outputDirectory = "site"

//go:embed assets/icon.png
var icon []byte

func main() {
	if err := run(); err != nil {
		fmt.Fprintln(os.Stderr, "error:", err)
		os.Exit(1)
	}
}

func run() error {
	words, err := loadWords("words")
	if err != nil {
		return err
	}
	if err := os.MkdirAll(outputDirectory, 0o755); err != nil {
		return err
	}
	highFrequency, others := splitByFrequency(words)
	pdfSections := []pdfSection{
		{name: "Hot Prospects", words: highFrequency},
		{name: "Others", words: others},
	}
	if err := writePDF(pdfSections, filepath.Join(outputDirectory, "gre-high-frequency-wordlist.pdf")); err != nil {
		return err
	}
	if err := os.WriteFile(filepath.Join(outputDirectory, "icon.png"), icon, 0o644); err != nil {
		return err
	}
	return writeSite(words, filepath.Join(outputDirectory, "index.html"))
}
