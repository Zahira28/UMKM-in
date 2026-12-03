package service_test

import (
	"context"
	"errors"
	"net/http"
	"regexp"
	"strings"
	"testing"
	"time"

	"backend/internal/config"
	"backend/internal/mailer"
	"backend/internal/model"
	"backend/internal/service"

	"github.com/google/uuid"
)

// mockUserRepo meniru constraint unique index pada kolom username & email di PostgreSQL.
type mockUserRepo struct {
	users map[uuid.UUID]*model.User
}

func newMockUserRepo() *mockUserRepo {
	return &mockUserRepo{users: make(map[uuid.UUID]*model.User)}
}

var errDuplicateKey = errors.New("duplicate key value violates unique constraint")

func (m *mockUserRepo) checkUnique(user *model.User) error {
	for _, u := range m.users {
		if u.ID == user.ID {
			continue
		}
		if strings.EqualFold(u.Email, user.Email) || u.Username == user.Username {
			return errDuplicateKey
		}
	}
	return nil
}

func (m *mockUserRepo) Create(user *model.User) error {
	if user.ID == uuid.Nil {
		user.ID = uuid.New()
	}
	if err := m.checkUnique(user); err != nil {
		return err
	}
	m.users[user.ID] = user
	return nil
}

func (m *mockUserRepo) FindByEmail(email string) (*model.User, error) {
	for _, u := range m.users {
		if strings.EqualFold(u.Email, email) {
			return u, nil
		}
	}
	return nil, nil
}

func (m *mockUserRepo) FindByUsername(username string) (*model.User, error) {
	for _, u := range m.users {
		if strings.EqualFold(u.Username, username) {
			return u, nil
		}
	}
	return nil, nil
}

func (m *mockUserRepo) FindByEmailOrUsername(identifier string) (*model.User, error) {
	if u, _ := m.FindByEmail(identifier); u != nil {
		return u, nil
	}
	return m.FindByUsername(identifier)
}

func (m *mockUserRepo) FindByID(id uuid.UUID) (*model.User, error) {
	return m.users[id], nil
}

func (m *mockUserRepo) FindByGoogleID(googleID string) (*model.User, error) {
	for _, u := range m.users {
		if u.GoogleID == googleID {
			return u, nil
		}
	}
	return nil, nil
}

func (m *mockUserRepo) Update(user *model.User) error {
	if err := m.checkUnique(user); err != nil {
		return err
	}
	m.users[user.ID] = user
	return nil
}

var usernamePattern = regexp.MustCompile(`^[a-z0-9_.]{3,50}$`)

func TestAuthService_Register_MultipleUsers(t *testing.T) {
	repo := newMockUserRepo()
	authService := service.NewAuthService(repo, &mockMailer{}, &config.Config{JWTSecret: "test"})

	first, err := authService.Register(service.RegisterRequest{
		FullName: "Ayu Lestari", Email: "ayu@example.com", Password: "rahasia123",
	})
	if err != nil {
		t.Fatalf("register pertama seharusnya berhasil, got: %v", err)
	}

	second, err := authService.Register(service.RegisterRequest{
		FullName: "Budi Santoso", Email: "budi@example.com", Password: "rahasia123",
	})
	if err != nil {
		t.Fatalf("register kedua seharusnya berhasil, got: %v", err)
	}

	for _, u := range []*model.User{first, second} {
		if !usernamePattern.MatchString(u.Username) {
			t.Errorf("username %q tidak valid", u.Username)
		}
	}
	if first.Username == second.Username {
		t.Errorf("username harus unik, keduanya %q", first.Username)
	}
}

func TestAuthService_Register_UsernameCollision(t *testing.T) {
	repo := newMockUserRepo()
	authService := service.NewAuthService(repo, &mockMailer{}, &config.Config{JWTSecret: "test"})

	// Email berbeda domain, tetapi bagian lokalnya sama -> kandidat username sama.
	first, err := authService.Register(service.RegisterRequest{
		FullName: "Ayu", Email: "ayu@gmail.com", Password: "rahasia123",
	})
	if err != nil {
		t.Fatalf("register pertama gagal: %v", err)
	}
	second, err := authService.Register(service.RegisterRequest{
		FullName: "Ayu Lain", Email: "ayu@yahoo.com", Password: "rahasia123",
	})
	if err != nil {
		t.Fatalf("register kedua seharusnya berhasil walau username dasar bentrok, got: %v", err)
	}

	if first.Username != "ayu" {
		t.Errorf("username pertama diharapkan %q, got %q", "ayu", first.Username)
	}
	if second.Username == first.Username || !strings.HasPrefix(second.Username, "ayu") {
		t.Errorf("username kedua diharapkan unik dengan awalan 'ayu', got %q", second.Username)
	}
}

func TestAuthService_Register_SanitizesUsername(t *testing.T) {
	repo := newMockUserRepo()
	authService := service.NewAuthService(repo, &mockMailer{}, &config.Config{JWTSecret: "test"})

	user, err := authService.Register(service.RegisterRequest{
		FullName: "X", Email: "Jo+Toko-Kue@example.com", Password: "rahasia123",
	})
	if err != nil {
		t.Fatalf("register gagal: %v", err)
	}
	if !usernamePattern.MatchString(user.Username) {
		t.Errorf("username %q mengandung karakter tidak valid", user.Username)
	}
}

type mockMailer struct {
	sent []mailer.Message
	err  error
}

func (m *mockMailer) Send(_ context.Context, msg mailer.Message) error {
	if m.err != nil {
		return m.err
	}
	m.sent = append(m.sent, msg)
	return nil
}

func TestAuthService_Register_SendsOTPEmail(t *testing.T) {
	repo := newMockUserRepo()
	mail := &mockMailer{}
	authService := service.NewAuthService(repo, mail, &config.Config{JWTSecret: "test"})

	user, err := authService.Register(service.RegisterRequest{
		FullName: "Ayu", Email: "ayu@example.com", Password: "rahasia123",
	})
	if err != nil {
		t.Fatalf("register gagal: %v", err)
	}

	if len(mail.sent) != 1 {
		t.Fatalf("diharapkan 1 email terkirim, got %d", len(mail.sent))
	}
	msg := mail.sent[0]
	if msg.To != "ayu@example.com" {
		t.Errorf("email dikirim ke alamat salah: %q", msg.To)
	}
	if user.VerificationCode == "" || !strings.Contains(msg.Text, user.VerificationCode) {
		t.Errorf("email harus memuat kode OTP yang tersimpan (%q)", user.VerificationCode)
	}
}

func TestAuthService_Register_MailFailure(t *testing.T) {
	repo := newMockUserRepo()
	mail := &mockMailer{err: errors.New("resend down")}
	authService := service.NewAuthService(repo, mail, &config.Config{JWTSecret: "test"})

	_, err := authService.Register(service.RegisterRequest{
		FullName: "Ayu", Email: "ayu@example.com", Password: "rahasia123",
	})
	assertStatus(t, err, http.StatusInternalServerError)

	// Akun tetap tersimpan agar pengguna bisa memakai fitur kirim ulang kode.
	if u, _ := repo.FindByEmail("ayu@example.com"); u == nil {
		t.Error("akun seharusnya tetap tersimpan walau email gagal dikirim")
	}
}

func TestAuthService_ResendOTP(t *testing.T) {
	repo := newMockUserRepo()
	mail := &mockMailer{}
	authService := service.NewAuthService(repo, mail, &config.Config{JWTSecret: "test"})

	user, err := authService.Register(service.RegisterRequest{
		FullName: "Ayu", Email: "ayu@example.com", Password: "rahasia123",
	})
	if err != nil {
		t.Fatalf("register gagal: %v", err)
	}

	t.Run("ditolak jika diminta terlalu cepat", func(t *testing.T) {
		err := authService.ResendOTP(service.ResendOTPRequest{Email: "ayu@example.com"})
		assertStatus(t, err, http.StatusBadRequest)
		if len(mail.sent) != 1 {
			t.Errorf("tidak boleh ada email tambahan, got %d", len(mail.sent))
		}
	})

	t.Run("berhasil setelah jeda", func(t *testing.T) {
		// Simulasikan kode lama dikirim 2 menit lalu.
		past := time.Now().Add(8 * time.Minute)
		user.CodeExpiresAt = &past
		oldCode := user.VerificationCode

		if err := authService.ResendOTP(service.ResendOTPRequest{Email: "ayu@example.com"}); err != nil {
			t.Fatalf("resend seharusnya berhasil, got: %v", err)
		}
		if len(mail.sent) != 2 {
			t.Fatalf("diharapkan 2 email terkirim, got %d", len(mail.sent))
		}
		if !strings.Contains(mail.sent[1].Text, user.VerificationCode) {
			t.Error("email kedua harus memuat kode OTP baru")
		}
		if user.VerificationCode == oldCode {
			t.Log("kode baru kebetulan sama dengan kode lama (peluang 1/1.000.000)")
		}
	})
}

func (m *mockUserRepo) ConsumeAICredit(id uuid.UUID) (int, bool, error) {
	u := m.users[id]
	if u == nil || u.AICredits <= 0 {
		return 0, false, nil
	}
	u.AICredits--
	return u.AICredits, true, nil
}

func (m *mockUserRepo) RefundAICredit(id uuid.UUID) (int, error) {
	u := m.users[id]
	if u == nil {
		return 0, nil
	}
	u.AICredits++
	return u.AICredits, nil
}

func TestAuthService_UpdateProfile_Bio(t *testing.T) {
	repo := newMockUserRepo()
	authService := service.NewAuthService(repo, &mockMailer{}, &config.Config{JWTSecret: "test"})
	user := &model.User{ID: uuid.New(), Username: "ayu", Email: "ayu@example.com", Bio: "Bio lama"}
	_ = repo.Create(user)

	// Bio tidak dikirim: tetap.
	got, err := authService.UpdateProfile(user.ID, service.UpdateProfileRequest{City: "Bandung"})
	if err != nil || got.Bio != "Bio lama" {
		t.Fatalf("bio harus tetap saat tidak dikirim: %q, %v", got.Bio, err)
	}

	// Bio dikirim kosong: dihapus.
	empty := ""
	got, err = authService.UpdateProfile(user.ID, service.UpdateProfileRequest{Bio: &empty})
	if err != nil || got.Bio != "" {
		t.Fatalf("bio harus bisa dikosongkan: %q, %v", got.Bio, err)
	}
}
