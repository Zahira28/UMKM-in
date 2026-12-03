package service_test

import (
	"bytes"
	"context"
	"errors"
	"image"
	"image/png"
	"io"
	"net/http"
	"strings"
	"testing"

	"backend/internal/service"
	"backend/pkg/apperror"

	"github.com/google/uuid"
)

type mockStorage struct {
	uploadedKey  string
	uploadedType string
	uploadedSize int64
	err          error
}

func (m *mockStorage) Upload(ctx context.Context, key string, body io.Reader, size int64, contentType string) (string, error) {
	if m.err != nil {
		return "", m.err
	}
	m.uploadedKey = key
	m.uploadedType = contentType
	m.uploadedSize = size
	return "https://cdn.example.com/" + key, nil
}

func (m *mockStorage) Delete(ctx context.Context, key string) error { return nil }

func samplePNG(t *testing.T) []byte {
	t.Helper()
	var buf bytes.Buffer
	if err := png.Encode(&buf, image.NewRGBA(image.Rect(0, 0, 4, 4))); err != nil {
		t.Fatalf("gagal membuat PNG contoh: %v", err)
	}
	return buf.Bytes()
}

func assertStatus(t *testing.T, err error, want int) {
	t.Helper()
	var appErr *apperror.AppError
	if !errors.As(err, &appErr) {
		t.Fatalf("diharapkan AppError status %d, got %v", want, err)
	}
	if appErr.StatusCode != want {
		t.Errorf("status diharapkan %d, got %d (%s)", want, appErr.StatusCode, appErr.Message)
	}
}

func TestUploadService_UploadImage(t *testing.T) {
	userID := uuid.New()
	ctx := context.Background()

	t.Run("success upload png", func(t *testing.T) {
		store := &mockStorage{}
		svc := service.NewUploadService(store)
		data := samplePNG(t)

		res, err := svc.UploadImage(ctx, userID, bytes.NewReader(data), int64(len(data)))
		if err != nil {
			t.Fatalf("upload seharusnya berhasil, got: %v", err)
		}
		if res.ContentType != "image/png" || store.uploadedType != "image/png" {
			t.Errorf("content type diharapkan image/png, got %q", res.ContentType)
		}
		if !strings.HasPrefix(store.uploadedKey, "uploads/"+userID.String()+"/") || !strings.HasSuffix(res.Filename, ".png") {
			t.Errorf("key/filename tidak sesuai: key=%q filename=%q", store.uploadedKey, res.Filename)
		}
		if res.FileSize != int64(len(data)) || res.URL != "https://cdn.example.com/"+store.uploadedKey {
			t.Errorf("response tidak sesuai: %+v", res)
		}
	})

	t.Run("reject non-image even with image extension", func(t *testing.T) {
		svc := service.NewUploadService(&mockStorage{})
		data := []byte("<html><script>alert(1)</script></html>")
		_, err := svc.UploadImage(ctx, userID, bytes.NewReader(data), int64(len(data)))
		assertStatus(t, err, http.StatusBadRequest)
	})

	t.Run("reject file larger than 5 MB", func(t *testing.T) {
		svc := service.NewUploadService(&mockStorage{})
		size := int64(service.MaxUploadSize + 1)
		_, err := svc.UploadImage(ctx, userID, bytes.NewReader(make([]byte, size)), size)
		assertStatus(t, err, http.StatusBadRequest)
	})

	t.Run("reject empty file", func(t *testing.T) {
		svc := service.NewUploadService(&mockStorage{})
		_, err := svc.UploadImage(ctx, userID, bytes.NewReader(nil), 0)
		assertStatus(t, err, http.StatusBadRequest)
	})

	t.Run("storage not configured returns 503", func(t *testing.T) {
		svc := service.NewUploadService(nil)
		data := samplePNG(t)
		_, err := svc.UploadImage(ctx, userID, bytes.NewReader(data), int64(len(data)))
		assertStatus(t, err, http.StatusServiceUnavailable)
	})

	t.Run("storage failure returns 500", func(t *testing.T) {
		svc := service.NewUploadService(&mockStorage{err: errors.New("r2 down")})
		data := samplePNG(t)
		_, err := svc.UploadImage(ctx, userID, bytes.NewReader(data), int64(len(data)))
		assertStatus(t, err, http.StatusInternalServerError)
	})
}
