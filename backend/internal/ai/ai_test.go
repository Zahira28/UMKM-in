package ai

import (
	"context"
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestCaptionSystemPromptLoaded(t *testing.T) {
	if strings.HasPrefix(captionSystemPrompt, "<!--") {
		t.Error("komentar HTML di awal prompt harus dibuang")
	}
	if !strings.Contains(captionSystemPrompt, "AI Product Description Editor") {
		t.Error("prompt v2 tidak ter-embed dengan benar")
	}
}

func TestParseCaptionJSON(t *testing.T) {
	t.Run("rapikan hashtag", func(t *testing.T) {
		raw := "```json\n{\"description\":\" Kue enak. \",\"hashtags\":[\"KueGulaAren\",\"#Kue Gula\",\"#kuegulaaren\",\"\",\"#A\",\"#B\",\"#C\",\"#D\",\"#E\",\"#F\"]}\n```"
		res, err := parseCaptionJSON(raw)
		if err != nil {
			t.Fatalf("seharusnya valid: %v", err)
		}
		if res.Description != "Kue enak." {
			t.Errorf("deskripsi tidak di-trim: %q", res.Description)
		}
		if len(res.Hashtags) != 7 {
			t.Fatalf("hashtag harus dibatasi 7, got %d: %v", len(res.Hashtags), res.Hashtags)
		}
		if res.Hashtags[0] != "#KueGulaAren" || res.Hashtags[1] != "#KueGula" {
			t.Errorf("hashtag tidak dirapikan: %v", res.Hashtags)
		}
		for _, h := range res.Hashtags[2:] {
			if strings.EqualFold(h, "#kuegulaaren") {
				t.Errorf("hashtag duplikat (beda huruf besar) harus dibuang: %v", res.Hashtags)
			}
		}
	})

	t.Run("tolak output tidak valid", func(t *testing.T) {
		for _, raw := range []string{"bukan json", `{"description":"","hashtags":[]}`} {
			if _, err := parseCaptionJSON(raw); err == nil {
				t.Errorf("seharusnya error untuk %q", raw)
			}
		}
	})
}

func TestGeminiClient_ImproveDescription(t *testing.T) {
	var gotPath, gotKey string
	var gotReq map[string]any
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		gotPath = r.URL.Path
		gotKey = r.Header.Get("x-goog-api-key")
		_ = json.NewDecoder(r.Body).Decode(&gotReq)
		_, _ = io.WriteString(w, `{"candidates":[{"content":{"parts":[
			{"text":"memikirkan...","thought":true},
			{"text":"{\"description\":\"Cookies gula aren yang renyah.\",\"hashtags\":[\"#CookiesGulaAren\",\"#KueKering\",\"#CookiesRenyah\"]}"}
		]}}]}`)
	}))
	defer server.Close()

	client := NewGeminiCaptionGenerator("key-123", "gemini-test", server.URL)
	res, err := client.ImproveDescription(context.Background(), CaptionInput{
		Name: "Cookies Gula Aren", Category: "Makanan", Price: 35000, Description: "cookies pake gula aren, renyah",
	})
	if err != nil {
		t.Fatalf("seharusnya berhasil: %v", err)
	}
	if gotPath != "/models/gemini-test:generateContent" || gotKey != "key-123" {
		t.Errorf("request salah: path=%q key=%q", gotPath, gotKey)
	}
	cfg := gotReq["generationConfig"].(map[string]any)
	if cfg["responseMimeType"] != "application/json" {
		t.Errorf("responseMimeType harus application/json: %v", cfg)
	}
	if res.Description != "Cookies gula aren yang renyah." || len(res.Hashtags) != 3 {
		t.Errorf("hasil salah (bagian thought harus diabaikan): %+v", res)
	}
}

func TestGeminiClient_HTTPError(t *testing.T) {
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusTooManyRequests)
		_, _ = io.WriteString(w, `{"error":{"message":"quota"}}`)
	}))
	defer server.Close()

	_, err := NewGeminiCaptionGenerator("k", "m", server.URL).ImproveDescription(context.Background(), CaptionInput{Name: "x", Description: "y"})
	if !errors.Is(err, ErrAIUnavailable) {
		t.Fatalf("diharapkan ErrAIUnavailable, got %v", err)
	}
}

func TestPhotoEnhancerClient(t *testing.T) {
	var deleted string
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		switch {
		case r.Method == http.MethodPost && r.URL.Path == "/api/photo-enhancer/process":
			if err := r.ParseMultipartForm(1 << 20); err != nil {
				t.Errorf("multipart tidak valid: %v", err)
			}
			if r.FormValue("theme") != "sage" || r.FormValue("include_preview") != "true" {
				t.Errorf("field form salah: theme=%q include_preview=%q", r.FormValue("theme"), r.FormValue("include_preview"))
			}
			_, _ = io.WriteString(w, `{"success":true,"job_id":"0123456789abcdef0123456789abcdef","assets":{"original_url":"/assets/j/original.jpg","product_url":"/assets/j/product.png","mask_url":"/assets/j/mask.png","preview_url":"/assets/j/preview.jpg"},"settings":{"schema_version":"1.0"},"total_time_s":2.5}`)
		case r.Method == http.MethodGet && r.URL.Path == "/assets/j/product.png":
			_, _ = io.WriteString(w, "PNGDATA")
		case r.Method == http.MethodDelete:
			deleted = r.URL.Path
		default:
			http.NotFound(w, r)
		}
	}))
	defer server.Close()

	c := NewPhotoEnhancerClient(server.URL)
	ctx := context.Background()

	res, err := c.Process(ctx, []byte("img"), "upload.jpg", "sage")
	if err != nil {
		t.Fatalf("process gagal: %v", err)
	}
	if res.JobID == "" || res.Assets.PreviewURL == nil || string(res.Settings) != `{"schema_version":"1.0"}` {
		t.Errorf("respons tidak ter-parse dengan benar: %+v", res)
	}

	data, err := c.Download(ctx, "/assets/j/product.png")
	if err != nil || string(data) != "PNGDATA" {
		t.Errorf("download salah: %q, %v", data, err)
	}
	if _, err := c.Download(ctx, "http://evil.example/x"); err == nil {
		t.Error("path aset di luar /assets/ harus ditolak")
	}

	if err := c.DeleteJob(ctx, res.JobID); err != nil || !strings.HasSuffix(deleted, res.JobID) {
		t.Errorf("delete job salah: path=%q err=%v", deleted, err)
	}
}

func TestPhotoEnhancerClient_ErrorMapping(t *testing.T) {
	cases := map[int]error{
		http.StatusServiceUnavailable:  ErrEnhancerBusy,
		http.StatusUnprocessableEntity: ErrEnhancerBadImage,
		http.StatusInternalServerError: ErrEnhancerUnavailable,
	}
	for status, want := range cases {
		server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			w.WriteHeader(status)
			_, _ = io.WriteString(w, `{"detail":"x"}`)
		}))
		_, err := NewPhotoEnhancerClient(server.URL).Process(context.Background(), []byte("i"), "a.jpg", "beige")
		server.Close()
		if !errors.Is(err, want) {
			t.Errorf("HTTP %d: diharapkan %v, got %v", status, want, err)
		}
	}
}
