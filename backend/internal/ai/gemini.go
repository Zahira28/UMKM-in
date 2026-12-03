package ai

import (
	"bytes"
	"context"
	_ "embed"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"strings"
	"time"
)

//go:embed prompts/caption_system_v2.md
var captionSystemPromptFile string

// captionSystemPrompt adalah prompt v2 tanpa blok komentar HTML di awal file.
var captionSystemPrompt = stripLeadingComment(captionSystemPromptFile)

func stripLeadingComment(s string) string {
	s = strings.TrimSpace(s)
	if strings.HasPrefix(s, "<!--") {
		if end := strings.Index(s, "-->"); end >= 0 {
			s = s[end+len("-->"):]
		}
	}
	return strings.TrimSpace(s)
}

// ErrAIUnavailable menandakan layanan AI eksternal gagal atau tidak dapat dihubungi.
var ErrAIUnavailable = errors.New("layanan AI tidak tersedia")

// CaptionInput mengikuti kontrak input prompt caption v2.
type CaptionInput struct {
	Name        string  `json:"name"`
	Category    string  `json:"category"`
	Price       float64 `json:"price"`
	Description string  `json:"description"`
}

// CaptionResult mengikuti kontrak output prompt caption v2.
type CaptionResult struct {
	Description string   `json:"description"`
	Hashtags    []string `json:"hashtags"`
}

// CaptionGenerator memperbaiki deskripsi produk dan membuat hashtag.
type CaptionGenerator interface {
	ImproveDescription(ctx context.Context, input CaptionInput) (*CaptionResult, error)
}

const defaultGeminiBaseURL = "https://generativelanguage.googleapis.com/v1beta"

type geminiClient struct {
	apiKey  string
	model   string
	baseURL string
	client  *http.Client
}

// NewGeminiCaptionGenerator membuat generator caption memakai Gemini API.
// baseURL boleh kosong (memakai API resmi); diisi hanya untuk pengujian.
func NewGeminiCaptionGenerator(apiKey, model, baseURL string) CaptionGenerator {
	if baseURL == "" {
		baseURL = defaultGeminiBaseURL
	}
	return &geminiClient{
		apiKey:  apiKey,
		model:   model,
		baseURL: strings.TrimRight(baseURL, "/"),
		client:  &http.Client{Timeout: 45 * time.Second},
	}
}

type geminiPart struct {
	Text    string `json:"text,omitempty"`
	Thought bool   `json:"thought,omitempty"`
}

type geminiContent struct {
	Role  string       `json:"role,omitempty"`
	Parts []geminiPart `json:"parts"`
}

type geminiRequest struct {
	SystemInstruction geminiContent   `json:"systemInstruction"`
	Contents          []geminiContent `json:"contents"`
	GenerationConfig  map[string]any  `json:"generationConfig"`
}

type geminiResponse struct {
	Candidates []struct {
		Content      geminiContent `json:"content"`
		FinishReason string        `json:"finishReason"`
	} `json:"candidates"`
	PromptFeedback struct {
		BlockReason string `json:"blockReason"`
	} `json:"promptFeedback"`
}

func (g *geminiClient) ImproveDescription(ctx context.Context, input CaptionInput) (*CaptionResult, error) {
	userJSON, err := json.Marshal(input)
	if err != nil {
		return nil, fmt.Errorf("gagal menyusun input caption: %w", err)
	}

	// Konfigurasi mengikuti ai/caption/prompts/prompt_config.md (v2).
	reqBody := geminiRequest{
		SystemInstruction: geminiContent{Parts: []geminiPart{{Text: captionSystemPrompt}}},
		Contents:          []geminiContent{{Role: "user", Parts: []geminiPart{{Text: string(userJSON)}}}},
		GenerationConfig: map[string]any{
			"temperature":      1.0,
			"maxOutputTokens":  2048,
			"responseMimeType": "application/json",
			"thinkingConfig":   map[string]any{"thinkingLevel": "medium"},
		},
	}

	// Satu kali coba ulang bila output model bukan JSON yang valid.
	var lastErr error
	for range 2 {
		result, err := g.generate(ctx, reqBody)
		if err == nil {
			return result, nil
		}
		lastErr = err
		if errors.Is(err, ErrAIUnavailable) || ctx.Err() != nil {
			break
		}
	}
	return nil, lastErr
}

func (g *geminiClient) generate(ctx context.Context, reqBody geminiRequest) (*CaptionResult, error) {
	payload, err := json.Marshal(reqBody)
	if err != nil {
		return nil, fmt.Errorf("gagal menyusun request Gemini: %w", err)
	}

	url := fmt.Sprintf("%s/models/%s:generateContent", g.baseURL, g.model)
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, url, bytes.NewReader(payload))
	if err != nil {
		return nil, fmt.Errorf("gagal membuat request Gemini: %w", err)
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("x-goog-api-key", g.apiKey)

	resp, err := g.client.Do(req)
	if err != nil {
		return nil, fmt.Errorf("%w: %v", ErrAIUnavailable, err)
	}
	defer resp.Body.Close()

	body, err := io.ReadAll(io.LimitReader(resp.Body, 1<<20))
	if err != nil {
		return nil, fmt.Errorf("%w: gagal membaca respons Gemini: %v", ErrAIUnavailable, err)
	}
	if resp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("%w: Gemini HTTP %d: %s", ErrAIUnavailable, resp.StatusCode, truncate(string(body), 300))
	}

	var parsed geminiResponse
	if err := json.Unmarshal(body, &parsed); err != nil {
		return nil, fmt.Errorf("respons Gemini tidak valid: %w", err)
	}
	if parsed.PromptFeedback.BlockReason != "" {
		return nil, fmt.Errorf("%w: permintaan diblokir Gemini (%s)", ErrAIUnavailable, parsed.PromptFeedback.BlockReason)
	}
	if len(parsed.Candidates) == 0 {
		return nil, errors.New("Gemini tidak mengembalikan kandidat jawaban")
	}

	var text strings.Builder
	for _, part := range parsed.Candidates[0].Content.Parts {
		if !part.Thought {
			text.WriteString(part.Text)
		}
	}

	return parseCaptionJSON(text.String())
}

// parseCaptionJSON memvalidasi dan merapikan output JSON dari model.
func parseCaptionJSON(raw string) (*CaptionResult, error) {
	raw = strings.TrimSpace(raw)
	raw = strings.TrimPrefix(raw, "```json")
	raw = strings.TrimPrefix(raw, "```")
	raw = strings.TrimSuffix(raw, "```")

	var result CaptionResult
	if err := json.Unmarshal([]byte(strings.TrimSpace(raw)), &result); err != nil {
		return nil, fmt.Errorf("output model bukan JSON valid: %w", err)
	}

	result.Description = strings.TrimSpace(result.Description)
	if result.Description == "" {
		return nil, errors.New("output model tidak berisi deskripsi")
	}

	hashtags := make([]string, 0, len(result.Hashtags))
	seen := make(map[string]bool)
	for _, h := range result.Hashtags {
		h = strings.Join(strings.Fields(h), "")
		if h == "" || h == "#" {
			continue
		}
		if !strings.HasPrefix(h, "#") {
			h = "#" + h
		}
		key := strings.ToLower(h)
		if seen[key] {
			continue
		}
		seen[key] = true
		hashtags = append(hashtags, h)
		if len(hashtags) == 7 {
			break
		}
	}
	result.Hashtags = hashtags

	return &result, nil
}

func truncate(s string, n int) string {
	if len(s) <= n {
		return s
	}
	return s[:n] + "..."
}
