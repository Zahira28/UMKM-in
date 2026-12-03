package repository

import (
	"errors"

	"backend/internal/model"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

type UserRepository interface {
	Create(user *model.User) error
	FindByEmail(email string) (*model.User, error)
	FindByUsername(username string) (*model.User, error)
	FindByEmailOrUsername(identifier string) (*model.User, error)
	FindByID(id uuid.UUID) (*model.User, error)
	FindByGoogleID(googleID string) (*model.User, error)
	Update(user *model.User) error
	// ConsumeAICredit mengurangi 1 kredit AI secara atomik. ok=false jika kredit sudah habis.
	ConsumeAICredit(id uuid.UUID) (remaining int, ok bool, err error)
	// RefundAICredit mengembalikan 1 kredit AI (dipakai saat proses AI gagal).
	RefundAICredit(id uuid.UUID) (remaining int, err error)
}

type userRepository struct {
	db *gorm.DB
}

func NewUserRepository(db *gorm.DB) UserRepository {
	return &userRepository{db: db}
}

func (r *userRepository) Create(user *model.User) error {
	return r.db.Create(user).Error
}

func (r *userRepository) FindByEmail(email string) (*model.User, error) {
	var user model.User
	err := r.db.Where("LOWER(email) = LOWER(?)", email).First(&user).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, nil
		}
		return nil, err
	}
	return &user, nil
}

func (r *userRepository) FindByUsername(username string) (*model.User, error) {
	var user model.User
	err := r.db.Where("LOWER(username) = LOWER(?)", username).First(&user).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, nil
		}
		return nil, err
	}
	return &user, nil
}

func (r *userRepository) FindByEmailOrUsername(identifier string) (*model.User, error) {
	var user model.User
	err := r.db.Where("LOWER(email) = LOWER(?) OR LOWER(username) = LOWER(?)", identifier, identifier).First(&user).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, nil
		}
		return nil, err
	}
	return &user, nil
}

func (r *userRepository) FindByID(id uuid.UUID) (*model.User, error) {
	var user model.User
	err := r.db.First(&user, "id = ?", id).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, nil
		}
		return nil, err
	}
	return &user, nil
}

func (r *userRepository) FindByGoogleID(googleID string) (*model.User, error) {
	var user model.User
	err := r.db.Where("google_id = ?", googleID).First(&user).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, nil
		}
		return nil, err
	}
	return &user, nil
}

func (r *userRepository) Update(user *model.User) error {
	return r.db.Save(user).Error
}

func (r *userRepository) ConsumeAICredit(id uuid.UUID) (int, bool, error) {
	res := r.db.Model(&model.User{}).
		Where("id = ? AND ai_credits > 0", id).
		UpdateColumn("ai_credits", gorm.Expr("ai_credits - 1"))
	if res.Error != nil {
		return 0, false, res.Error
	}
	if res.RowsAffected == 0 {
		return 0, false, nil
	}
	remaining, err := r.aiCredits(id)
	return remaining, true, err
}

func (r *userRepository) RefundAICredit(id uuid.UUID) (int, error) {
	err := r.db.Model(&model.User{}).
		Where("id = ?", id).
		UpdateColumn("ai_credits", gorm.Expr("ai_credits + 1")).Error
	if err != nil {
		return 0, err
	}
	return r.aiCredits(id)
}

func (r *userRepository) aiCredits(id uuid.UUID) (int, error) {
	var credits int
	err := r.db.Model(&model.User{}).Where("id = ?", id).Select("ai_credits").Scan(&credits).Error
	return credits, err
}
