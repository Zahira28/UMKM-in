package service

import (
	"bytes"
	"context"
	"crypto/rand"
	"encoding/hex"
	"fmt"
	"io"
	"net/http"
	"time"

	"backend/internal/storage"
	"backend/pkg/apperror"

	"github.com/google/uuid"
)

const MaxUploadSize = 5 * 1024 * 1024 // 5 MB

var allowedImageTypes = map[string]string{
	"image/jpeg": "jpg",
	"image/png":  "png",
	"image/webp": "webp",
}

type UploadResponse struct {
	URL         string `json:"url"`
	Filename    string `json:"filename"`
	FileSize    int64  `json:"file_size"`
	ContentType string `json:"content_type"`
}

type UploadService interface {
	UploadImage(ctx context.Context, userID uuid.UUID, file io.Reader, size int64) (*UploadResponse, error)
}

type uploadService struct {
	storage storage.Storage
}

// NewUploadService menerima storage yang boleh nil; jika nil, upload ditolak dengan 503.
func NewUploadService(store storage.Storage) UploadService {
	return &uploadService{storage: store}
}

func (s *uploadService) UploadImage(ctx context.Context, userID uuid.UUID, file io.Reader, size int64) (*UploadResponse, error) {
	if s.storage == nil {
		return nil, &apperror.AppError{
			StatusCode: http.StatusServiceUnavailable,
			Message:    "Layanan penyimpanan berkas belum dikonfigurasi",
		}
	}

	if size <= 0 {
		return nil, apperror.BadRequest("Berkas gambar kosong")
	}
	if size > MaxUploadSize {
		return nil, apperror.BadRequest("Ukuran berkas maksimal 5 MB")
	}

	// Baca seluruh isi (maks 5 MB) agar tipe berkas dapat dideteksi dari isinya, bukan dari ekstensi.
	data, err := io.ReadAll(io.LimitReader(file, MaxUploadSize+1))
	if err != nil {
		return nil, apperror.BadRequest("Gagal membaca berkas yang diunggah")
	}
	if len(data) > MaxUploadSize {
		return nil, apperror.BadRequest("Ukuran berkas maksimal 5 MB")
	}

	contentType := http.DetectContentType(data)
	ext, ok := allowedImageTypes[contentType]
	if !ok {
		return nil, apperror.BadRequest("Format berkas tidak didukung, gunakan JPG, PNG, atau WEBP")
	}

	randomPart := make([]byte, 6)
	if _, err := rand.Read(randomPart); err != nil {
		return nil, apperror.Internal("Gagal membuat nama berkas", err)
	}
	filename := fmt.Sprintf("img_%d_%s.%s", time.Now().Unix(), hex.EncodeToString(randomPart), ext)
	key := fmt.Sprintf("uploads/%s/%s", userID.String(), filename)

	url, err := s.storage.Upload(ctx, key, bytes.NewReader(data), int64(len(data)), contentType)
	if err != nil {
		return nil, apperror.Internal("Gagal menyimpan berkas ke penyimpanan", err)
	}

	return &UploadResponse{
		URL:         url,
		Filename:    filename,
		FileSize:    int64(len(data)),
		ContentType: contentType,
	}, nil
}
