package service

import (
	"math"
	"strings"

	"backend/internal/model"
	"backend/internal/repository"
	"backend/pkg/apperror"
	"backend/pkg/response"

	"github.com/google/uuid"
)

type PublicProfileResponse struct {
	ID             uuid.UUID `json:"id"`
	Username       string    `json:"username"`
	FullName       string    `json:"full_name"`
	Bio            string    `json:"bio"`
	AvatarURL      string    `json:"avatar_url"`
	City           string    `json:"city"`
	PhoneNumber    string    `json:"phone_number"`
	ProductsCount  int64     `json:"products_count"`
	FollowersCount int64     `json:"followers_count"`
	FollowingCount int64     `json:"following_count"`
	IsFollowing    bool      `json:"is_following"`
}

type ToggleFollowResponse struct {
	IsFollowing    bool  `json:"is_following"`
	FollowersCount int64 `json:"followers_count"`
}

type UserSummaryResponse struct {
	ID        uuid.UUID `json:"id"`
	Username  string    `json:"username"`
	FullName  string    `json:"full_name"`
	AvatarURL string    `json:"avatar_url"`
}

type UserService interface {
	GetPublicProfile(username string, currentUserID *uuid.UUID) (*PublicProfileResponse, error)
	ToggleFollow(currentUserID uuid.UUID, username string) (*ToggleFollowResponse, error)
	GetFollowers(username string, page, limit int) ([]UserSummaryResponse, *response.PaginationMeta, error)
	GetFollowing(username string, page, limit int) ([]UserSummaryResponse, *response.PaginationMeta, error)
}

type userService struct {
	userRepo    repository.UserRepository
	followRepo  repository.FollowRepository
	productRepo repository.ProductRepository
}

func NewUserService(userRepo repository.UserRepository, followRepo repository.FollowRepository, productRepo repository.ProductRepository) UserService {
	return &userService{userRepo: userRepo, followRepo: followRepo, productRepo: productRepo}
}

func (s *userService) findByUsername(username string) (*model.User, error) {
	username = strings.TrimSpace(username)
	if username == "" {
		return nil, apperror.BadRequest("Username wajib diisi")
	}
	user, err := s.userRepo.FindByUsername(username)
	if err != nil {
		return nil, apperror.Internal("Gagal mengambil data pengguna", err)
	}
	if user == nil {
		return nil, apperror.NotFound("Pengguna tidak ditemukan")
	}
	return user, nil
}

func (s *userService) GetPublicProfile(username string, currentUserID *uuid.UUID) (*PublicProfileResponse, error) {
	user, err := s.findByUsername(username)
	if err != nil {
		return nil, err
	}

	productsCount, err := s.productRepo.CountByUserID(user.ID)
	if err != nil {
		return nil, apperror.Internal("Gagal menghitung produk pengguna", err)
	}
	followersCount, err := s.followRepo.CountFollowers(user.ID)
	if err != nil {
		return nil, apperror.Internal("Gagal menghitung followers", err)
	}
	followingCount, err := s.followRepo.CountFollowing(user.ID)
	if err != nil {
		return nil, apperror.Internal("Gagal menghitung following", err)
	}

	isFollowing := false
	if currentUserID != nil && *currentUserID != uuid.Nil && *currentUserID != user.ID {
		isFollowing, err = s.followRepo.IsFollowing(*currentUserID, user.ID)
		if err != nil {
			return nil, apperror.Internal("Gagal memeriksa status follow", err)
		}
	}

	return &PublicProfileResponse{
		ID:             user.ID,
		Username:       user.Username,
		FullName:       user.FullName,
		Bio:            user.Bio,
		AvatarURL:      user.AvatarURL,
		City:           user.City,
		PhoneNumber:    user.PhoneNumber,
		ProductsCount:  productsCount,
		FollowersCount: followersCount,
		FollowingCount: followingCount,
		IsFollowing:    isFollowing,
	}, nil
}

func (s *userService) ToggleFollow(currentUserID uuid.UUID, username string) (*ToggleFollowResponse, error) {
	target, err := s.findByUsername(username)
	if err != nil {
		return nil, err
	}
	if target.ID == currentUserID {
		return nil, apperror.BadRequest("Anda tidak dapat mengikuti akun sendiri")
	}

	following, err := s.followRepo.IsFollowing(currentUserID, target.ID)
	if err != nil {
		return nil, apperror.Internal("Gagal memeriksa status follow", err)
	}

	if following {
		if err := s.followRepo.Delete(currentUserID, target.ID); err != nil {
			return nil, apperror.Internal("Gagal berhenti mengikuti pengguna", err)
		}
	} else {
		if err := s.followRepo.Create(&model.Follow{FollowerID: currentUserID, FollowingID: target.ID}); err != nil {
			// Klik ganda bisa memicu unique constraint; anggap sudah mengikuti jika datanya ada.
			if exists, checkErr := s.followRepo.IsFollowing(currentUserID, target.ID); checkErr != nil || !exists {
				return nil, apperror.Internal("Gagal mengikuti pengguna", err)
			}
		}
	}

	count, err := s.followRepo.CountFollowers(target.ID)
	if err != nil {
		return nil, apperror.Internal("Gagal menghitung followers", err)
	}

	return &ToggleFollowResponse{IsFollowing: !following, FollowersCount: count}, nil
}

func (s *userService) GetFollowers(username string, page, limit int) ([]UserSummaryResponse, *response.PaginationMeta, error) {
	return s.listRelation(username, page, limit, s.followRepo.ListFollowers)
}

func (s *userService) GetFollowing(username string, page, limit int) ([]UserSummaryResponse, *response.PaginationMeta, error) {
	return s.listRelation(username, page, limit, s.followRepo.ListFollowing)
}

func (s *userService) listRelation(
	username string, page, limit int,
	list func(uuid.UUID, int, int) ([]model.User, int64, error),
) ([]UserSummaryResponse, *response.PaginationMeta, error) {
	user, err := s.findByUsername(username)
	if err != nil {
		return nil, nil, err
	}

	if page <= 0 {
		page = 1
	}
	if limit <= 0 {
		limit = 20
	} else if limit > 100 {
		limit = 100
	}

	users, total, err := list(user.ID, page, limit)
	if err != nil {
		return nil, nil, apperror.Internal("Gagal mengambil daftar pengguna", err)
	}

	result := make([]UserSummaryResponse, 0, len(users))
	for _, u := range users {
		result = append(result, UserSummaryResponse{
			ID:        u.ID,
			Username:  u.Username,
			FullName:  u.FullName,
			AvatarURL: u.AvatarURL,
		})
	}

	return result, &response.PaginationMeta{
		Page:       page,
		Limit:      limit,
		TotalItems: total,
		TotalPages: int(math.Ceil(float64(total) / float64(limit))),
	}, nil
}
