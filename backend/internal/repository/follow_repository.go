package repository

import (
	"backend/internal/model"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

type FollowRepository interface {
	IsFollowing(followerID, followingID uuid.UUID) (bool, error)
	Create(follow *model.Follow) error
	Delete(followerID, followingID uuid.UUID) error
	CountFollowers(userID uuid.UUID) (int64, error)
	CountFollowing(userID uuid.UUID) (int64, error)
	// ListFollowers mengembalikan pengguna yang mengikuti userID.
	ListFollowers(userID uuid.UUID, page, limit int) ([]model.User, int64, error)
	// ListFollowing mengembalikan pengguna yang diikuti userID.
	ListFollowing(userID uuid.UUID, page, limit int) ([]model.User, int64, error)
}

type followRepository struct {
	db *gorm.DB
}

func NewFollowRepository(db *gorm.DB) FollowRepository {
	return &followRepository{db: db}
}

func (r *followRepository) IsFollowing(followerID, followingID uuid.UUID) (bool, error) {
	var count int64
	err := r.db.Model(&model.Follow{}).
		Where("follower_id = ? AND following_id = ?", followerID, followingID).
		Count(&count).Error
	return count > 0, err
}

func (r *followRepository) Create(follow *model.Follow) error {
	return r.db.Create(follow).Error
}

func (r *followRepository) Delete(followerID, followingID uuid.UUID) error {
	return r.db.Where("follower_id = ? AND following_id = ?", followerID, followingID).
		Delete(&model.Follow{}).Error
}

func (r *followRepository) CountFollowers(userID uuid.UUID) (int64, error) {
	var count int64
	err := r.db.Model(&model.Follow{}).Where("following_id = ?", userID).Count(&count).Error
	return count, err
}

func (r *followRepository) CountFollowing(userID uuid.UUID) (int64, error) {
	var count int64
	err := r.db.Model(&model.Follow{}).Where("follower_id = ?", userID).Count(&count).Error
	return count, err
}

func (r *followRepository) ListFollowers(userID uuid.UUID, page, limit int) ([]model.User, int64, error) {
	return r.listUsers("follows.follower_id", "follows.following_id = ?", userID, page, limit)
}

func (r *followRepository) ListFollowing(userID uuid.UUID, page, limit int) ([]model.User, int64, error) {
	return r.listUsers("follows.following_id", "follows.follower_id = ?", userID, page, limit)
}

func (r *followRepository) listUsers(joinColumn, where string, userID uuid.UUID, page, limit int) ([]model.User, int64, error) {
	query := r.db.Model(&model.User{}).
		Joins("JOIN follows ON users.id = "+joinColumn).
		Where(where, userID)

	var total int64
	if err := query.Count(&total).Error; err != nil {
		return nil, 0, err
	}

	var users []model.User
	err := query.Select("users.*").
		Order("follows.created_at DESC").
		Offset((page - 1) * limit).
		Limit(limit).
		Find(&users).Error
	return users, total, err
}
