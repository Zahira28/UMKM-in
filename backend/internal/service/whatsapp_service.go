package service

import (
	"errors"
	"fmt"
	"math"
	"net/url"
	"strconv"
	"strings"

	"backend/internal/repository"
	"backend/pkg/apperror"

	"github.com/google/uuid"
)

const (
	minWhatsAppDigits = 10 // contoh terpendek: 62812345678 (11), beri toleransi
	maxWhatsAppDigits = 15 // batas E.164
)

type WhatsAppOrderResponse struct {
	PhoneNumber  string  `json:"phone_number"`
	SellerName   string  `json:"seller_name"`
	ProductName  string  `json:"product_name"`
	Price        float64 `json:"price"`
	WhatsAppURL  string  `json:"whatsapp_url"`
	DraftMessage string  `json:"draft_message"`
}

type WhatsAppService interface {
	GenerateOrderLink(productID uuid.UUID) (*WhatsAppOrderResponse, error)
}

type whatsAppService struct {
	productRepo repository.ProductRepository
}

func NewWhatsAppService(productRepo repository.ProductRepository) WhatsAppService {
	return &whatsAppService{productRepo: productRepo}
}

// NormalizeWhatsAppNumber mengubah nomor telepon Indonesia ke format internasional
// tanpa tanda plus yang dipakai wa.me, misalnya "0812-3456-7890" menjadi "6281234567890".
func NormalizeWhatsAppNumber(raw string) (string, error) {
	var b strings.Builder
	for _, r := range raw {
		if r >= '0' && r <= '9' {
			b.WriteRune(r)
		}
	}
	digits := b.String()

	switch {
	case strings.HasPrefix(digits, "62"):
		// sudah format internasional
	case strings.HasPrefix(digits, "0"):
		digits = "62" + digits[1:]
	case strings.HasPrefix(digits, "8"):
		digits = "62" + digits
	default:
		return "", errors.New("nomor WhatsApp harus nomor Indonesia (diawali 0, 8, 62, atau +62)")
	}

	if len(digits) < minWhatsAppDigits || len(digits) > maxWhatsAppDigits {
		return "", errors.New("panjang nomor WhatsApp tidak valid")
	}
	return digits, nil
}

// FormatRupiah memformat harga ke gaya Indonesia, misalnya 35000 menjadi "Rp 35.000".
func FormatRupiah(amount float64) string {
	n := int64(math.Round(amount))
	s := strconv.FormatInt(n, 10)

	var out strings.Builder
	for i, r := range s {
		if i > 0 && (len(s)-i)%3 == 0 {
			out.WriteRune('.')
		}
		out.WriteRune(r)
	}
	return "Rp " + out.String()
}

func (s *whatsAppService) GenerateOrderLink(productID uuid.UUID) (*WhatsAppOrderResponse, error) {
	product, err := s.productRepo.FindByID(productID)
	if err != nil {
		return nil, apperror.Internal("Gagal memuat data produk", err)
	}
	if product == nil {
		return nil, apperror.NotFound("Produk tidak ditemukan")
	}
	if product.User == nil {
		return nil, apperror.Internal("Data penjual produk tidak ditemukan")
	}

	if strings.TrimSpace(product.User.PhoneNumber) == "" {
		return nil, apperror.BadRequest("Penjual belum mencantumkan nomor WhatsApp")
	}
	phone, err := NormalizeWhatsAppNumber(product.User.PhoneNumber)
	if err != nil {
		return nil, apperror.BadRequest("Nomor WhatsApp penjual tidak valid")
	}

	sellerName := strings.TrimSpace(product.User.FullName)
	if sellerName == "" {
		sellerName = product.User.Username
	}

	message := fmt.Sprintf(
		"Halo kak, saya tertarik dengan produk *%s* seharga %s di UMKM-in. Apakah stok masih tersedia?",
		product.Name, FormatRupiah(product.Price),
	)

	// QueryEscape mengubah spasi menjadi "+", sedangkan "+" asli menjadi "%2B",
	// sehingga aman diganti ke "%20" agar sesuai format wa.me.
	encoded := strings.ReplaceAll(url.QueryEscape(message), "+", "%20")

	return &WhatsAppOrderResponse{
		PhoneNumber:  phone,
		SellerName:   sellerName,
		ProductName:  product.Name,
		Price:        product.Price,
		WhatsAppURL:  fmt.Sprintf("https://wa.me/%s?text=%s", phone, encoded),
		DraftMessage: message,
	}, nil
}
