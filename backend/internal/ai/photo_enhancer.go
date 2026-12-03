package ai

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"mime/multipart"
	"net/http"
	"strings"
	"time"
)

// Error dari photo-enhancer yang perlu ditangani berbeda oleh service.
var (
	ErrEnhancerBusy        = errors.New("AI foto sedang memproses permintaan lain")
	ErrEnhancerBadImage    = errors.New("gambar tidak dapat diproses AI")
	ErrEnhancerUnavailable = errors.New("layanan AI foto tidak tersedia")
)

// EnhancerAssets berisi path aset relatif terhadap photo-enhancer.
type EnhancerAssets struct {
	OriginalURL string  `json:"original_url"`
	ProductURL  string  `json:"product_url"`
	MaskURL     string  `json:"mask_url"`
	PreviewURL  *string `json:"preview_url"`
}

// EnhancerResult adalah respons POST /api/photo-enhancer/process.
type EnhancerResult struct {
	JobID      string          `json:"job_id"`
	Assets     EnhancerAssets  `json:"assets"`
	Settings   json.RawMessage `json:"settings"`
	TotalTimeS float64         `json:"total_time_s"`
}

// PhotoEnhancer adalah klien service ai/photo-enhancer.
type PhotoEnhancer interface {
	Process(ctx context.Context, image []byte, filename, theme string) (*EnhancerResult, error)
	Download(ctx context.Context, assetPath string) ([]byte, error)
	DeleteJob(ctx context.Context, jobID string) error
}

type photoEnhancerClient struct {
	baseURL string
	client  *http.Client
}

// NewPhotoEnhancerClient membuat klien untuk service photo-enhancer internal.
func NewPhotoEnhancerClient(baseURL string) PhotoEnhancer {
	return &photoEnhancerClient{
		baseURL: strings.TrimRight(baseURL, "/"),
		// VM 2 vCPU bisa memerlukan beberapa detik per foto; beri batas longgar.
		client: &http.Client{Timeout: 90 * time.Second},
	}
}

func (c *photoEnhancerClient) Process(ctx context.Context, image []byte, filename, theme string) (*EnhancerResult, error) {
	var body bytes.Buffer
	w := multipart.NewWriter(&body)

	part, err := w.CreateFormFile("file", filename)
	if err != nil {
		return nil, err
	}
	if _, err := part.Write(image); err != nil {
		return nil, err
	}
	_ = w.WriteField("theme", theme)
	_ = w.WriteField("auto_align", "true")
	// Preview = foto studio jadi yang dirender server, siap dipakai tanpa editor FE.
	_ = w.WriteField("include_preview", "true")
	if err := w.Close(); err != nil {
		return nil, err
	}

	req, err := http.NewRequestWithContext(ctx, http.MethodPost, c.baseURL+"/api/photo-enhancer/process", &body)
	if err != nil {
		return nil, err
	}
	req.Header.Set("Content-Type", w.FormDataContentType())

	resp, err := c.client.Do(req)
	if err != nil {
		return nil, fmt.Errorf("%w: %v", ErrEnhancerUnavailable, err)
	}
	defer resp.Body.Close()

	respBody, _ := io.ReadAll(io.LimitReader(resp.Body, 1<<20))
	switch {
	case resp.StatusCode == http.StatusOK:
	case resp.StatusCode == http.StatusServiceUnavailable:
		return nil, ErrEnhancerBusy
	case resp.StatusCode == http.StatusRequestEntityTooLarge,
		resp.StatusCode == http.StatusUnsupportedMediaType,
		resp.StatusCode == http.StatusUnprocessableEntity:
		return nil, fmt.Errorf("%w: %s", ErrEnhancerBadImage, enhancerDetail(respBody))
	default:
		return nil, fmt.Errorf("%w: HTTP %d: %s", ErrEnhancerUnavailable, resp.StatusCode, enhancerDetail(respBody))
	}

	var result EnhancerResult
	if err := json.Unmarshal(respBody, &result); err != nil {
		return nil, fmt.Errorf("%w: respons tidak valid: %v", ErrEnhancerUnavailable, err)
	}
	if result.JobID == "" || result.Assets.ProductURL == "" {
		return nil, fmt.Errorf("%w: respons tidak lengkap", ErrEnhancerUnavailable)
	}
	return &result, nil
}

func (c *photoEnhancerClient) Download(ctx context.Context, assetPath string) ([]byte, error) {
	if !strings.HasPrefix(assetPath, "/assets/") {
		return nil, fmt.Errorf("path aset tidak valid: %q", assetPath)
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, c.baseURL+assetPath, nil)
	if err != nil {
		return nil, err
	}
	resp, err := c.client.Do(req)
	if err != nil {
		return nil, fmt.Errorf("%w: %v", ErrEnhancerUnavailable, err)
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("%w: gagal mengunduh %s (HTTP %d)", ErrEnhancerUnavailable, assetPath, resp.StatusCode)
	}
	return io.ReadAll(io.LimitReader(resp.Body, 30<<20))
}

func (c *photoEnhancerClient) DeleteJob(ctx context.Context, jobID string) error {
	req, err := http.NewRequestWithContext(ctx, http.MethodDelete, c.baseURL+"/api/photo-enhancer/jobs/"+jobID, nil)
	if err != nil {
		return err
	}
	resp, err := c.client.Do(req)
	if err != nil {
		return err
	}
	resp.Body.Close()
	if resp.StatusCode != http.StatusOK && resp.StatusCode != http.StatusNotFound {
		return fmt.Errorf("gagal menghapus job %s (HTTP %d)", jobID, resp.StatusCode)
	}
	return nil
}

func enhancerDetail(body []byte) string {
	var payload struct {
		Detail any `json:"detail"`
	}
	if json.Unmarshal(body, &payload) == nil && payload.Detail != nil {
		return fmt.Sprint(payload.Detail)
	}
	return truncate(string(body), 200)
}
