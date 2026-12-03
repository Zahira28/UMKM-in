package storage

import (
	"context"
	"io"
)

// Storage adalah abstraksi object storage (Cloudflare R2 / S3-compatible).
type Storage interface {
	// Upload menyimpan objek dengan key tertentu dan mengembalikan URL publiknya.
	Upload(ctx context.Context, key string, body io.Reader, size int64, contentType string) (string, error)
	// Delete menghapus objek berdasarkan key.
	Delete(ctx context.Context, key string) error
}
