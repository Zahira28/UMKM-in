package service_test

import (
	"net/http"
	"testing"

	"backend/internal/model"
	"backend/internal/service"

	"github.com/google/uuid"
)

type mockFollowRepo struct {
	users   *mockUserRepo
	follows map[[2]uuid.UUID]bool // [follower, following]
}

func newMockFollowRepo(users *mockUserRepo) *mockFollowRepo {
	return &mockFollowRepo{users: users, follows: make(map[[2]uuid.UUID]bool)}
}

func (m *mockFollowRepo) IsFollowing(followerID, followingID uuid.UUID) (bool, error) {
	return m.follows[[2]uuid.UUID{followerID, followingID}], nil
}

func (m *mockFollowRepo) Create(f *model.Follow) error {
	m.follows[[2]uuid.UUID{f.FollowerID, f.FollowingID}] = true
	return nil
}

func (m *mockFollowRepo) Delete(followerID, followingID uuid.UUID) error {
	delete(m.follows, [2]uuid.UUID{followerID, followingID})
	return nil
}

func (m *mockFollowRepo) CountFollowers(userID uuid.UUID) (int64, error) {
	var n int64
	for k := range m.follows {
		if k[1] == userID {
			n++
		}
	}
	return n, nil
}

func (m *mockFollowRepo) CountFollowing(userID uuid.UUID) (int64, error) {
	var n int64
	for k := range m.follows {
		if k[0] == userID {
			n++
		}
	}
	return n, nil
}

func (m *mockFollowRepo) list(userID uuid.UUID, idx int) ([]model.User, int64, error) {
	var res []model.User
	for k := range m.follows {
		if k[idx] == userID {
			res = append(res, *m.users.users[k[1-idx]])
		}
	}
	return res, int64(len(res)), nil
}

func (m *mockFollowRepo) ListFollowers(userID uuid.UUID, page, limit int) ([]model.User, int64, error) {
	return m.list(userID, 1)
}

func (m *mockFollowRepo) ListFollowing(userID uuid.UUID, page, limit int) ([]model.User, int64, error) {
	return m.list(userID, 0)
}

func setupUserService(t *testing.T) (service.UserService, *model.User, *model.User) {
	t.Helper()
	users := newMockUserRepo()
	shop := &model.User{ID: uuid.New(), Username: "dapur_ayu", FullName: "Dapur Ayu", Email: "ayu@example.com", City: "Bandung"}
	buyer := &model.User{ID: uuid.New(), Username: "budi", FullName: "Budi", Email: "budi@example.com"}
	_ = users.Create(shop)
	_ = users.Create(buyer)

	products := newMockProductRepo()
	_ = products.Create(&model.Product{UserID: shop.ID, Name: "Kue A"})
	_ = products.Create(&model.Product{UserID: shop.ID, Name: "Kue B"})

	return service.NewUserService(users, newMockFollowRepo(users), products), shop, buyer
}

func TestUserService_FollowFlow(t *testing.T) {
	svc, shop, buyer := setupUserService(t)

	profile, err := svc.GetPublicProfile("Dapur_Ayu", &buyer.ID)
	if err != nil {
		t.Fatalf("profil gagal diambil: %v", err)
	}
	if profile.ProductsCount != 2 || profile.FollowersCount != 0 || profile.IsFollowing {
		t.Errorf("profil awal salah: %+v", profile)
	}

	res, err := svc.ToggleFollow(buyer.ID, "dapur_ayu")
	if err != nil || !res.IsFollowing || res.FollowersCount != 1 {
		t.Fatalf("follow gagal: %+v, %v", res, err)
	}

	profile, _ = svc.GetPublicProfile("dapur_ayu", &buyer.ID)
	if !profile.IsFollowing || profile.FollowersCount != 1 {
		t.Errorf("profil setelah follow salah: %+v", profile)
	}

	anon, _ := svc.GetPublicProfile("dapur_ayu", nil)
	if anon.IsFollowing {
		t.Error("pengunjung tanpa login tidak boleh berstatus is_following")
	}

	followers, meta, err := svc.GetFollowers("dapur_ayu", 1, 20)
	if err != nil || len(followers) != 1 || followers[0].Username != "budi" || meta.TotalItems != 1 {
		t.Errorf("daftar followers salah: %+v %+v %v", followers, meta, err)
	}
	following, _, _ := svc.GetFollowing("budi", 1, 20)
	if len(following) != 1 || following[0].Username != "dapur_ayu" {
		t.Errorf("daftar following salah: %+v", following)
	}

	res, err = svc.ToggleFollow(buyer.ID, "dapur_ayu")
	if err != nil || res.IsFollowing || res.FollowersCount != 0 {
		t.Fatalf("unfollow gagal: %+v, %v", res, err)
	}

	_ = shop
}

func TestUserService_Errors(t *testing.T) {
	svc, shop, _ := setupUserService(t)

	_, err := svc.ToggleFollow(shop.ID, "dapur_ayu")
	assertStatus(t, err, http.StatusBadRequest)

	_, err = svc.GetPublicProfile("tidak_ada", nil)
	assertStatus(t, err, http.StatusNotFound)

	_, err = svc.ToggleFollow(shop.ID, "tidak_ada")
	assertStatus(t, err, http.StatusNotFound)

	_, _, err = svc.GetFollowers("tidak_ada", 1, 20)
	assertStatus(t, err, http.StatusNotFound)
}

func TestHaversineKM(t *testing.T) {
	// Monas (Jakarta) ke Gedung Sate (Bandung): sekitar 116 km garis lurus.
	d := service.HaversineKM(-6.1754, 106.8272, -6.9025, 107.6188)
	if d < 110 || d > 125 {
		t.Errorf("jarak Jakarta-Bandung tidak masuk akal: %.1f km", d)
	}
	if d0 := service.HaversineKM(-6.2, 106.8, -6.2, 106.8); d0 != 0 {
		t.Errorf("jarak titik yang sama harus 0, got %v", d0)
	}
}
