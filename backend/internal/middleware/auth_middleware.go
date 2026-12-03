package middleware

import (
	"strings"

	"backend/internal/model"
	"backend/internal/utils"
	"backend/pkg/response"

	"github.com/gofiber/fiber/v2"
	"github.com/google/uuid"
)

// UserFinder dipakai Protected untuk memastikan pemilik token masih ada.
type UserFinder interface {
	FindByID(id uuid.UUID) (*model.User, error)
}

// Protected memvalidasi JWT dan memastikan akunnya masih ada, sehingga token milik
// akun yang sudah dihapus mendapat 401, bukan 500 dari foreign key di handler.
func Protected(jwtSecret string, users UserFinder) fiber.Handler {
	return func(c *fiber.Ctx) error {
		authHeader := c.Get("Authorization")
		if authHeader == "" {
			return response.Error(c, fiber.StatusUnauthorized, "Akses ditolak: Header Authorization tidak ditemukan", nil)
		}

		parts := strings.Split(authHeader, " ")
		if len(parts) != 2 || strings.ToLower(parts[0]) != "bearer" {
			return response.Error(c, fiber.StatusUnauthorized, "Format token tidak valid, gunakan format 'Bearer <token>'", nil)
		}

		tokenString := parts[1]
		claims, err := utils.ValidateToken(tokenString, jwtSecret)
		if err != nil {
			return response.Error(c, fiber.StatusUnauthorized, "Sesi login tidak valid atau sudah kedaluwarsa", nil)
		}

		user, err := users.FindByID(claims.UserID)
		if err != nil {
			return response.Error(c, fiber.StatusInternalServerError, "Gagal memeriksa sesi login", nil)
		}
		if user == nil {
			return response.Error(c, fiber.StatusUnauthorized, "Akun tidak ditemukan, silakan masuk kembali", nil)
		}

		c.Locals("userID", claims.UserID)
		c.Locals("userEmail", claims.Email)
		c.Locals("username", claims.Username)

		return c.Next()
	}
}

func OptionalAuth(jwtSecret string) fiber.Handler {
	return func(c *fiber.Ctx) error {
		authHeader := c.Get("Authorization")
		if authHeader == "" {
			return c.Next()
		}

		parts := strings.Split(authHeader, " ")
		if len(parts) != 2 || strings.ToLower(parts[0]) != "bearer" {
			return c.Next()
		}

		tokenString := parts[1]
		claims, err := utils.ValidateToken(tokenString, jwtSecret)
		if err == nil && claims != nil {
			c.Locals("userID", claims.UserID)
			c.Locals("userEmail", claims.Email)
			c.Locals("username", claims.Username)
		}

		return c.Next()
	}
}
