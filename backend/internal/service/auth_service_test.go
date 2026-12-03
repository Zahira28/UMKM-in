package service_test

import (
	"errors"
	"regexp"
	"strings"
	"testing"

	"backend/internal/config"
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
	authService := service.NewAuthService(repo, &config.Config{JWTSecret: "test"})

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
	authService := service.NewAuthService(repo, &config.Config{JWTSecret: "test"})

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
	authService := service.NewAuthService(repo, &config.Config{JWTSecret: "test"})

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
