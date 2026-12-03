package handler

import (
	"backend/internal/service"
	"backend/pkg/apperror"
	"backend/pkg/response"

	"github.com/gofiber/fiber/v2"
	"github.com/google/uuid"
)

type UserHandler struct {
	userService service.UserService
}

func NewUserHandler(userService service.UserService) *UserHandler {
	return &UserHandler{userService: userService}
}

// GetPublicProfile godoc
// @Summary Lihat profil publik pengguna / toko
// @Description Mengambil profil toko beserta jumlah produk, followers, dan following. Jika membawa token, is_following dievaluasi untuk pengguna yang login. Daftar produk toko diambil lewat GET /products?user_id=<id>.
// @Tags Users
// @Produce json
// @Param username path string true "Username"
// @Success 200 {object} response.APIResponse{data=service.PublicProfileResponse}
// @Failure 404 {object} response.APIResponse
// @Router /users/{username} [get]
func (h *UserHandler) GetPublicProfile(c *fiber.Ctx) error {
	var currentUserID *uuid.UUID
	if id, ok := c.Locals("userID").(uuid.UUID); ok && id != uuid.Nil {
		currentUserID = &id
	}

	res, err := h.userService.GetPublicProfile(c.Params("username"), currentUserID)
	if err != nil {
		return response.HandleError(c, err)
	}
	return response.Success(c, fiber.StatusOK, "Profil toko berhasil diambil", res)
}

// ToggleFollow godoc
// @Summary Follow / unfollow pengguna
// @Description Mengikuti akun toko, atau berhenti mengikuti jika sudah mengikuti.
// @Tags Users
// @Produce json
// @Security BearerAuth
// @Param username path string true "Username yang diikuti"
// @Success 200 {object} response.APIResponse{data=service.ToggleFollowResponse}
// @Failure 400 {object} response.APIResponse
// @Failure 401 {object} response.APIResponse
// @Failure 404 {object} response.APIResponse
// @Router /users/{username}/follow [post]
func (h *UserHandler) ToggleFollow(c *fiber.Ctx) error {
	userID, ok := c.Locals("userID").(uuid.UUID)
	if !ok || userID == uuid.Nil {
		return response.HandleError(c, apperror.Unauthorized("Autentikasi diperlukan"))
	}

	res, err := h.userService.ToggleFollow(userID, c.Params("username"))
	if err != nil {
		return response.HandleError(c, err)
	}

	message := "Berhasil berhenti mengikuti pengguna"
	if res.IsFollowing {
		message = "Berhasil mengikuti pengguna"
	}
	return response.Success(c, fiber.StatusOK, message, res)
}

// GetFollowers godoc
// @Summary Daftar followers pengguna
// @Tags Users
// @Produce json
// @Param username path string true "Username"
// @Param page query int false "Nomor halaman (default: 1)"
// @Param limit query int false "Jumlah item per halaman (default: 20, max: 100)"
// @Success 200 {object} response.APIResponseWithMeta{data=[]service.UserSummaryResponse}
// @Failure 404 {object} response.APIResponse
// @Router /users/{username}/followers [get]
func (h *UserHandler) GetFollowers(c *fiber.Ctx) error {
	users, meta, err := h.userService.GetFollowers(c.Params("username"), c.QueryInt("page", 1), c.QueryInt("limit", 20))
	if err != nil {
		return response.HandleError(c, err)
	}
	return response.SuccessWithMeta(c, fiber.StatusOK, "Daftar followers berhasil diambil", users, meta)
}

// GetFollowing godoc
// @Summary Daftar pengguna yang diikuti
// @Tags Users
// @Produce json
// @Param username path string true "Username"
// @Param page query int false "Nomor halaman (default: 1)"
// @Param limit query int false "Jumlah item per halaman (default: 20, max: 100)"
// @Success 200 {object} response.APIResponseWithMeta{data=[]service.UserSummaryResponse}
// @Failure 404 {object} response.APIResponse
// @Router /users/{username}/following [get]
func (h *UserHandler) GetFollowing(c *fiber.Ctx) error {
	users, meta, err := h.userService.GetFollowing(c.Params("username"), c.QueryInt("page", 1), c.QueryInt("limit", 20))
	if err != nil {
		return response.HandleError(c, err)
	}
	return response.SuccessWithMeta(c, fiber.StatusOK, "Daftar following berhasil diambil", users, meta)
}
