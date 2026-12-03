package service

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log"
	"net/http"
	"strings"
	"time"
	"unicode/utf8"

	"backend/internal/ai"
	"backend/internal/repository"
	"backend/internal/storage"
	"backend/pkg/apperror"

	"github.com/google/uuid"
)

const maxCaptionDescriptionLength = 2000

var studioThemes = map[string]bool{
	"white": true, "beige": true, "dark": true, "pastel": true, "sage": true, "warm": true,
}

type GenerateCopywritingRequest struct {
	Name        string  `json:"name"`
	Category    string  `json:"category"`
	Price       float64 `json:"price"`
	Description string  `json:"description"`
}

type GenerateCopywritingResponse struct {
	Description        string   `json:"description"`
	Hashtags           []string `json:"hashtags"`
	RemainingAICredits int      `json:"remaining_ai_credits"`
}

type StudioPhotoResponse struct {
	RawImageURL        string          `json:"raw_image_url"`
	ProductImageURL    string          `json:"product_image_url"`
	StudioImageURL     string          `json:"studio_image_url"`
	Theme              string          `json:"theme"`
	Settings           json.RawMessage `json:"settings" swaggertype:"object"`
	ProcessingTimeS    float64         `json:"processing_time_s"`
	RemainingAICredits int             `json:"remaining_ai_credits"`
}

type AIService interface {
	GenerateCopywriting(ctx context.Context, userID uuid.UUID, req GenerateCopywritingRequest) (*GenerateCopywritingResponse, error)
	GenerateStudioPhoto(ctx context.Context, userID uuid.UUID, file io.Reader, size int64, theme string) (*StudioPhotoResponse, error)
}

type aiService struct {
	userRepo repository.UserRepository
	caption  ai.CaptionGenerator // boleh nil jika GEMINI_API_KEY belum diisi
	enhancer ai.PhotoEnhancer
	storage  storage.Storage // boleh nil jika R2 belum dikonfigurasi
}

func NewAIService(userRepo repository.UserRepository, caption ai.CaptionGenerator, enhancer ai.PhotoEnhancer, store storage.Storage) AIService {
	return &aiService{userRepo: userRepo, caption: caption, enhancer: enhancer, storage: store}
}

func serviceUnavailable(msg string) error {
	return &apperror.AppError{StatusCode: http.StatusServiceUnavailable, Message: msg}
}

// consumeCredit memotong 1 kredit AI dan mengembalikan fungsi refund untuk dipanggil bila proses AI gagal.
func (s *aiService) consumeCredit(userID uuid.UUID) (remaining int, refund func(), err error) {
	remaining, ok, err := s.userRepo.ConsumeAICredit(userID)
	if err != nil {
		return 0, nil, apperror.Internal("Gagal memeriksa kredit AI", err)
	}
	if !ok {
		return 0, nil, apperror.Forbidden("Kredit AI Anda sudah habis")
	}
	refund = func() {
		if _, err := s.userRepo.RefundAICredit(userID); err != nil {
			log.Printf("[AI] Gagal mengembalikan kredit AI user %s: %v", userID, err)
		}
	}
	return remaining, refund, nil
}

func (s *aiService) GenerateCopywriting(ctx context.Context, userID uuid.UUID, req GenerateCopywritingRequest) (*GenerateCopywritingResponse, error) {
	if s.caption == nil {
		return nil, serviceUnavailable("Fitur AI copywriting belum dikonfigurasi")
	}

	input := ai.CaptionInput{
		Name:        strings.TrimSpace(req.Name),
		Category:    strings.TrimSpace(req.Category),
		Price:       req.Price,
		Description: strings.TrimSpace(req.Description),
	}
	if input.Name == "" {
		return nil, apperror.BadRequest("Nama produk wajib diisi")
	}
	if input.Description == "" {
		return nil, apperror.BadRequest("Deskripsi awal produk wajib diisi")
	}
	if utf8.RuneCountInString(input.Description) > maxCaptionDescriptionLength {
		return nil, apperror.BadRequest(fmt.Sprintf("Deskripsi maksimal %d karakter", maxCaptionDescriptionLength))
	}
	if input.Price < 0 {
		return nil, apperror.BadRequest("Harga produk tidak boleh negatif")
	}

	remaining, refund, err := s.consumeCredit(userID)
	if err != nil {
		return nil, err
	}

	result, err := s.caption.ImproveDescription(ctx, input)
	if err != nil {
		refund()
		log.Printf("[AI] Copywriting gagal untuk user %s: %v", userID, err)
		return nil, serviceUnavailable("AI sedang tidak dapat memproses deskripsi, silakan coba lagi")
	}

	return &GenerateCopywritingResponse{
		Description:        result.Description,
		Hashtags:           result.Hashtags,
		RemainingAICredits: remaining,
	}, nil
}

func (s *aiService) GenerateStudioPhoto(ctx context.Context, userID uuid.UUID, file io.Reader, size int64, theme string) (*StudioPhotoResponse, error) {
	if s.storage == nil {
		return nil, serviceUnavailable("Layanan penyimpanan berkas belum dikonfigurasi")
	}

	theme = strings.ToLower(strings.TrimSpace(theme))
	if theme == "" {
		theme = "beige"
	}
	if !studioThemes[theme] {
		return nil, apperror.BadRequest("Tema tidak valid, pilih: white, beige, dark, pastel, sage, atau warm")
	}

	if size <= 0 {
		return nil, apperror.BadRequest("Berkas gambar kosong")
	}
	if size > MaxUploadSize {
		return nil, apperror.BadRequest("Ukuran berkas maksimal 5 MB")
	}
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

	remaining, refund, err := s.consumeCredit(userID)
	if err != nil {
		return nil, err
	}

	res, err := s.processStudioPhoto(ctx, userID, data, "upload."+ext, theme)
	if err != nil {
		refund()
		return nil, err
	}
	res.RemainingAICredits = remaining
	return res, nil
}

func (s *aiService) processStudioPhoto(ctx context.Context, userID uuid.UUID, data []byte, filename, theme string) (*StudioPhotoResponse, error) {
	job, err := s.enhancer.Process(ctx, data, filename, theme)
	if err != nil {
		log.Printf("[AI] Photo enhancer gagal untuk user %s: %v", userID, err)
		switch {
		case errors.Is(err, ai.ErrEnhancerBusy):
			return nil, serviceUnavailable("AI foto sedang memproses foto lain, coba lagi beberapa detik lagi")
		case errors.Is(err, ai.ErrEnhancerBadImage):
			return nil, apperror.BadRequest("Produk pada foto tidak terdeteksi. Gunakan foto yang lebih jelas dengan produk di tengah")
		default:
			return nil, serviceUnavailable("Layanan AI foto sedang tidak tersedia, silakan coba lagi")
		}
	}

	// Hapus job di photo-enhancer setelah aset disalin (atau saat gagal).
	defer func() {
		cleanupCtx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
		defer cancel()
		if err := s.enhancer.DeleteJob(cleanupCtx, job.JobID); err != nil {
			log.Printf("[AI] Gagal menghapus job photo-enhancer %s: %v", job.JobID, err)
		}
	}()

	prefix := fmt.Sprintf("uploads/%s/studio/%d_%s", userID, time.Now().Unix(), job.JobID[:12])

	type asset struct {
		path, key, contentType string
	}
	assets := []asset{
		{job.Assets.OriginalURL, prefix + "/original.jpg", "image/jpeg"},
		{job.Assets.ProductURL, prefix + "/product.png", "image/png"},
	}
	if job.Assets.PreviewURL != nil && *job.Assets.PreviewURL != "" {
		assets = append(assets, asset{*job.Assets.PreviewURL, prefix + "/studio.jpg", "image/jpeg"})
	}

	urls := make([]string, len(assets))
	for i, a := range assets {
		content, err := s.enhancer.Download(ctx, a.path)
		if err != nil {
			log.Printf("[AI] Gagal mengunduh aset %s: %v", a.path, err)
			return nil, serviceUnavailable("Gagal mengambil hasil AI foto, silakan coba lagi")
		}
		url, err := s.storage.Upload(ctx, a.key, bytes.NewReader(content), int64(len(content)), a.contentType)
		if err != nil {
			return nil, apperror.Internal("Gagal menyimpan hasil AI foto", err)
		}
		urls[i] = url
	}

	studioURL := ""
	if len(urls) > 2 {
		studioURL = urls[2]
	}

	return &StudioPhotoResponse{
		RawImageURL:     urls[0],
		ProductImageURL: urls[1],
		StudioImageURL:  studioURL,
		Theme:           theme,
		Settings:        job.Settings,
		ProcessingTimeS: job.TotalTimeS,
	}, nil
}
