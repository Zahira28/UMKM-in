package service_test

import (
	"net/http"
	"net/url"
	"strings"
	"testing"

	"backend/internal/model"
	"backend/internal/service"

	"github.com/google/uuid"
)

func TestNormalizeWhatsAppNumber(t *testing.T) {
	cases := []struct {
		in      string
		want    string
		wantErr bool
	}{
		{"081234567890", "6281234567890", false},
		{"+62 812-3456-7890", "6281234567890", false},
		{"6281234567890", "6281234567890", false},
		{"81234567890", "6281234567890", false},
		{"(0812) 3456 7890", "6281234567890", false},
		{"", "", true},
		{"12345", "", true},
		{"0812", "", true},
		{"0812345678901234567", "", true},
	}

	for _, tc := range cases {
		got, err := service.NormalizeWhatsAppNumber(tc.in)
		if tc.wantErr {
			if err == nil {
				t.Errorf("NormalizeWhatsAppNumber(%q) seharusnya error, got %q", tc.in, got)
			}
			continue
		}
		if err != nil {
			t.Errorf("NormalizeWhatsAppNumber(%q) error tak terduga: %v", tc.in, err)
			continue
		}
		if got != tc.want {
			t.Errorf("NormalizeWhatsAppNumber(%q) = %q, want %q", tc.in, got, tc.want)
		}
	}
}

func TestFormatRupiah(t *testing.T) {
	cases := map[float64]string{
		0:          "Rp 0",
		500:        "Rp 500",
		35000:      "Rp 35.000",
		1250000:    "Rp 1.250.000",
		1234567.89: "Rp 1.234.568",
	}
	for in, want := range cases {
		if got := service.FormatRupiah(in); got != want {
			t.Errorf("FormatRupiah(%v) = %q, want %q", in, got, want)
		}
	}
}

func seedProductWithSeller(repo *mockProductRepo, phone, fullName, username string) uuid.UUID {
	seller := &model.User{ID: uuid.New(), FullName: fullName, Username: username, PhoneNumber: phone}
	product := &model.Product{
		ID:     uuid.New(),
		UserID: seller.ID,
		Name:   "Kue Gula Aren Rumahan",
		Price:  35000,
		Unit:   "box",
		User:   seller,
	}
	_ = repo.Create(product)
	return product.ID
}

func TestWhatsAppService_GenerateOrderLink(t *testing.T) {
	t.Run("success", func(t *testing.T) {
		repo := newMockProductRepo()
		productID := seedProductWithSeller(repo, "0812-3456-7890", "Dapur Ayu Bandung", "ayu")
		svc := service.NewWhatsAppService(repo)

		res, err := svc.GenerateOrderLink(productID)
		if err != nil {
			t.Fatalf("seharusnya berhasil, got: %v", err)
		}

		wantMsg := "Halo kak, saya tertarik dengan produk *Kue Gula Aren Rumahan* seharga Rp 35.000 di UMKM-in. Apakah stok masih tersedia?"
		if res.DraftMessage != wantMsg {
			t.Errorf("draft_message salah:\n got: %q\nwant: %q", res.DraftMessage, wantMsg)
		}
		if res.PhoneNumber != "6281234567890" || res.SellerName != "Dapur Ayu Bandung" ||
			res.ProductName != "Kue Gula Aren Rumahan" || res.Price != 35000 {
			t.Errorf("field response salah: %+v", res)
		}

		if !strings.HasPrefix(res.WhatsAppURL, "https://wa.me/6281234567890?text=") {
			t.Fatalf("whatsapp_url salah: %q", res.WhatsAppURL)
		}
		if strings.Contains(res.WhatsAppURL, "+") {
			t.Errorf("spasi harus di-encode sebagai %%20, bukan '+': %q", res.WhatsAppURL)
		}
		parsed, err := url.Parse(res.WhatsAppURL)
		if err != nil {
			t.Fatalf("whatsapp_url tidak valid: %v", err)
		}
		if got := parsed.Query().Get("text"); got != wantMsg {
			t.Errorf("text pada URL tidak ter-decode ke pesan asli:\n got: %q\nwant: %q", got, wantMsg)
		}
	})

	t.Run("seller name falls back to username", func(t *testing.T) {
		repo := newMockProductRepo()
		productID := seedProductWithSeller(repo, "081234567890", "", "ayu")
		res, err := service.NewWhatsAppService(repo).GenerateOrderLink(productID)
		if err != nil {
			t.Fatalf("seharusnya berhasil, got: %v", err)
		}
		if res.SellerName != "ayu" {
			t.Errorf("seller_name diharapkan fallback ke username, got %q", res.SellerName)
		}
	})

	t.Run("product not found", func(t *testing.T) {
		_, err := service.NewWhatsAppService(newMockProductRepo()).GenerateOrderLink(uuid.New())
		assertStatus(t, err, http.StatusNotFound)
	})

	t.Run("seller has no phone number", func(t *testing.T) {
		repo := newMockProductRepo()
		productID := seedProductWithSeller(repo, "", "Dapur Ayu", "ayu")
		_, err := service.NewWhatsAppService(repo).GenerateOrderLink(productID)
		assertStatus(t, err, http.StatusBadRequest)
	})

	t.Run("seller phone number invalid", func(t *testing.T) {
		repo := newMockProductRepo()
		productID := seedProductWithSeller(repo, "12345", "Dapur Ayu", "ayu")
		_, err := service.NewWhatsAppService(repo).GenerateOrderLink(productID)
		assertStatus(t, err, http.StatusBadRequest)
	})
}
