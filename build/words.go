package main

import (
	"fmt"
	"os"
	"path/filepath"
	"strings"
)

const highFrequencyMark = "<!-- high-frequency -->\n"

type Word struct {
	Slug            string
	Title           string
	Markdown        string
	IsHighFrequency bool
}

func loadWords(directory string) ([]Word, error) {
	paths, err := filepath.Glob(filepath.Join(directory, "*.md"))
	if err != nil {
		return nil, err
	}

	var words []Word
	for _, path := range paths {
		content, err := os.ReadFile(path)
		if err != nil {
			return nil, err
		}
		markdown, isHighFrequency := strings.CutPrefix(string(content), highFrequencyMark)
		if strings.Contains(markdown, "<!--") {
			return nil, fmt.Errorf("%s has an unknown comment, only %q on the first line is allowed", path, strings.TrimSpace(highFrequencyMark))
		}
		firstLine, _, _ := strings.Cut(markdown, "\n")
		slug := strings.TrimSuffix(filepath.Base(path), ".md")
		words = append(words, Word{
			Slug:            slug,
			Title:           strings.TrimPrefix(firstLine, "### "),
			Markdown:        markdown,
			IsHighFrequency: isHighFrequency,
		})
	}
	if len(words) == 0 {
		return nil, fmt.Errorf("no word files found in %s", directory)
	}
	return words, nil
}

func splitByFrequency(words []Word) (highFrequency, others []Word) {
	for _, word := range words {
		if word.IsHighFrequency {
			highFrequency = append(highFrequency, word)
		} else {
			others = append(others, word)
		}
	}
	return highFrequency, others
}
