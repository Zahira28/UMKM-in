package service_test

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"strings"
	"testing"

	"backend/internal/ai"
	"backend/internal/model"
	"backend/internal/service"

	"github.com/google/uuid"
)

type fakeCaption struct {
	err   error
	calls int
}

func (f *fakeCaption) ImproveDescription(_ context.Context, in ai.CaptionInput) (*ai.CaptionResult, error) {
	f.calls++
	if f.err != nil {
		return nil, f.err
	}
	return &ai.CaptionResult{Description: "Versi rapi: " + in.Description, Hashtags: []string{"#A", "#B", "#C"}}, nil
}

type fakeEnhancer struct {
	processErr error
	deleted    []string
}

func (f *fakeEnhancer) Process(_ context.Context, _ []byte, _ string, _ string) (*ai.EnhancerResult, error) {
	if f.processErr != nil {
		return nil, f.processErr
	}
	preview := "/assets/job/preview.jpg"
	return &ai.EnhancerResult{
		JobID: "0123456789abcdef0123456789abcdef",
		Assets: ai.EnhancerAssets{
			OriginalURL: "/assets/job/original.jpg",
			ProductURL:  "/assets/job/product.png",
			PreviewURL:  &preview,
		},
		Settings:   json.RawMessage(`{"schema_version":"1.0"}`),
		TotalTimeS: 3.2,
	}, nil
}

func (f *fakeEnhancer) Download(_ context.Context, path string) ([]byte, error) {
	return []byte("data:" + path), nil
}

func (f *fakeEnhancer) DeleteJob(_ context.Context, jobID string) error {
	f.deleted = append(f.deleted, jobID)
	return nil
}

func newUserWithCredits(repo *mockUserRepo, credits int) *model.User {
	u := &model.User{ID: uuid.New(), Email: uuid.NewString() + "@example.com", Username: uuid.NewString()[:8], AICredits: credits}
	_ = repo.Create(u)
	return u
}

var validCaptionReq = service.GenerateCopywritingRequest{
	Name: "Cookies Gula Aren", Category: "Makanan", Price: 35000, Description: "cookies pake gula aren, renyah",
}

func TestAIService_GenerateCopywriting(t *testing.T) {
	ctx := context.Background()

	t.Run("berhasil dan memotong 1 kredit", func(t *testing.T) {
		repo := newMockUserRepo()
		user := newUserWithCredits(repo, 3)
		svc := service.NewAIService(repo, &fakeCaption{}, &fakeEnhancer{}, &mockStorage{})

		res, err := svc.GenerateCopywriting(ctx, user.ID, validCaptionReq)
		if err != nil {
			t.Fatalf("seharusnya berhasil: %v", err)
		}
		if res.RemainingAICredits != 2 || user.AICredits != 2 {
			t.Errorf("kredit harus berkurang jadi 2, got response=%d db=%d", res.RemainingAICredits, user.AICredits)
		}
		if !strings.HasPrefix(res.Description, "Versi rapi:") || len(res.Hashtags) != 3 {
			t.Errorf("hasil salah: %+v", res)
		}
	})

	t.Run("kredit dikembalikan jika AI gagal", func(t *testing.T) {
		repo := newMockUserRepo()
		user := newUserWithCredits(repo, 3)
		svc := service.NewAIService(repo, &fakeCaption{err: ai.ErrAIUnavailable}, &fakeEnhancer{}, &mockStorage{})

		_, err := svc.GenerateCopywriting(ctx, user.ID, validCaptionReq)
		assertStatus(t, err, http.StatusServiceUnavailable)
		if user.AICredits != 3 {
			t.Errorf("kredit harus kembali ke 3, got %d", user.AICredits)
		}
	})

	t.Run("kredit habis", func(t *testing.T) {
		repo := newMockUserRepo()
		user := newUserWithCredits(repo, 0)
		caption := &fakeCaption{}
		svc := service.NewAIService(repo, caption, &fakeEnhancer{}, &mockStorage{})

		_, err := svc.GenerateCopywriting(ctx, user.ID, validCaptionReq)
		assertStatus(t, err, http.StatusForbidden)
		if caption.calls != 0 {
			t.Error("AI tidak boleh dipanggil jika kredit habis")
		}
	})

	t.Run("validasi input tidak memotong kredit", func(t *testing.T) {
		repo := newMockUserRepo()
		user := newUserWithCredits(repo, 3)
		svc := service.NewAIService(repo, &fakeCaption{}, &fakeEnhancer{}, &mockStorage{})

		bad := []service.GenerateCopywritingRequest{
			{Name: "", Description: "x"},
			{Name: "x", Description: "   "},
			{Name: "x", Description: strings.Repeat("a", 2001)},
			{Name: "x", Description: "y", Price: -1},
		}
		for _, req := range bad {
			_, err := svc.GenerateCopywriting(ctx, user.ID, req)
			assertStatus(t, err, http.StatusBadRequest)
		}
		if user.AICredits != 3 {
			t.Errorf("kredit tidak boleh berkurang karena input salah, got %d", user.AICredits)
		}
	})

	t.Run("gemini belum dikonfigurasi", func(t *testing.T) {
		repo := newMockUserRepo()
		user := newUserWithCredits(repo, 3)
		svc := service.NewAIService(repo, nil, &fakeEnhancer{}, &mockStorage{})
		_, err := svc.GenerateCopywriting(ctx, user.ID, validCaptionReq)
		assertStatus(t, err, http.StatusServiceUnavailable)
	})
}

func TestAIService_GenerateStudioPhoto(t *testing.T) {
	ctx := context.Background()
	img := samplePNG(t)

	t.Run("berhasil: aset disalin ke storage dan job dihapus", func(t *testing.T) {
		repo := newMockUserRepo()
		user := newUserWithCredits(repo, 5)
		enh := &fakeEnhancer{}
		store := &mockStorage{}
		svc := service.NewAIService(repo, nil, enh, store)

		res, err := svc.GenerateStudioPhoto(ctx, user.ID, bytes.NewReader(img), int64(len(img)), "SAGE")
		if err != nil {
			t.Fatalf("seharusnya berhasil: %v", err)
		}
		if res.Theme != "sage" || res.RemainingAICredits != 4 {
			t.Errorf("tema/kredit salah: %+v", res)
		}
		for _, url := range []string{res.RawImageURL, res.ProductImageURL, res.StudioImageURL} {
			if !strings.HasPrefix(url, "https://cdn.example.com/uploads/"+user.ID.String()+"/studio/") {
				t.Errorf("URL hasil harus milik storage backend: %q", url)
			}
		}
		if !strings.HasSuffix(res.StudioImageURL, "/studio.jpg") || !strings.HasSuffix(res.ProductImageURL, "/product.png") {
			t.Errorf("penamaan aset salah: %+v", res)
		}
		if string(res.Settings) != `{"schema_version":"1.0"}` {
			t.Errorf("settings tidak diteruskan: %s", res.Settings)
		}
		if len(enh.deleted) != 1 {
			t.Error("job photo-enhancer harus dihapus setelah aset disalin")
		}
	})

	t.Run("AI sibuk: 503 dan kredit dikembalikan", func(t *testing.T) {
		repo := newMockUserRepo()
		user := newUserWithCredits(repo, 5)
		svc := service.NewAIService(repo, nil, &fakeEnhancer{processErr: ai.ErrEnhancerBusy}, &mockStorage{})

		_, err := svc.GenerateStudioPhoto(ctx, user.ID, bytes.NewReader(img), int64(len(img)), "beige")
		assertStatus(t, err, http.StatusServiceUnavailable)
		if user.AICredits != 5 {
			t.Errorf("kredit harus kembali ke 5, got %d", user.AICredits)
		}
	})

	t.Run("produk tidak terdeteksi: 400 dan kredit dikembalikan", func(t *testing.T) {
		repo := newMockUserRepo()
		user := newUserWithCredits(repo, 5)
		svc := service.NewAIService(repo, nil, &fakeEnhancer{processErr: ai.ErrEnhancerBadImage}, &mockStorage{})

		_, err := svc.GenerateStudioPhoto(ctx, user.ID, bytes.NewReader(img), int64(len(img)), "beige")
		assertStatus(t, err, http.StatusBadRequest)
		if user.AICredits != 5 {
			t.Errorf("kredit harus kembali ke 5, got %d", user.AICredits)
		}
	})

	t.Run("gagal simpan ke storage: kredit dikembalikan dan job tetap dihapus", func(t *testing.T) {
		repo := newMockUserRepo()
		user := newUserWithCredits(repo, 5)
		enh := &fakeEnhancer{}
		svc := service.NewAIService(repo, nil, enh, &mockStorage{err: errors.New("r2 down")})

		_, err := svc.GenerateStudioPhoto(ctx, user.ID, bytes.NewReader(img), int64(len(img)), "beige")
		assertStatus(t, err, http.StatusInternalServerError)
		if user.AICredits != 5 || len(enh.deleted) != 1 {
			t.Errorf("kredit=%d (harus 5), job dihapus=%d (harus 1)", user.AICredits, len(enh.deleted))
		}
	})

	t.Run("validasi tidak memotong kredit", func(t *testing.T) {
		repo := newMockUserRepo()
		user := newUserWithCredits(repo, 5)
		svc := service.NewAIService(repo, nil, &fakeEnhancer{}, &mockStorage{})

		_, err := svc.GenerateStudioPhoto(ctx, user.ID, bytes.NewReader(img), int64(len(img)), "neon")
		assertStatus(t, err, http.StatusBadRequest)
		html := []byte("<html></html>")
		_, err = svc.GenerateStudioPhoto(ctx, user.ID, bytes.NewReader(html), int64(len(html)), "beige")
		assertStatus(t, err, http.StatusBadRequest)
		if user.AICredits != 5 {
			t.Errorf("kredit tidak boleh berkurang, got %d", user.AICredits)
		}
	})
}
