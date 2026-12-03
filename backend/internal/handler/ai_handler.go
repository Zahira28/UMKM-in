package handler

import (
	"backend/internal/service"
	"backend/pkg/apperror"
	"backend/pkg/response"

	"github.com/gofiber/fiber/v2"
	"github.com/google/uuid"
)

type AIHandler struct {
	aiService service.AIService
}

func NewAIHandler(aiService service.AIService) *AIHandler {
	return &AIHandler{aiService: aiService}
}

// GenerateCopywriting godoc
// @Summary Perbaiki deskripsi produk dengan AI
// @Description Merapikan deskripsi produk dari penjual dan membuat 3-7 hashtag memakai Gemini (prompt v2), tanpa menambah fakta baru. Memakai 1 kredit AI; kredit dikembalikan bila AI gagal.
// @Tags AI
// @Accept json
// @Produce json
// @Security BearerAuth
// @Param request body service.GenerateCopywritingRequest true "Data produk"
// @Success 200 {object} response.APIResponse{data=service.GenerateCopywritingResponse}
// @Failure 400 {object} response.APIResponse
// @Failure 401 {object} response.APIResponse
// @Failure 403 {object} response.APIResponse "Kredit AI habis"
// @Failure 503 {object} response.APIResponse
// @Router /ai/generate-copywriting [post]
func (h *AIHandler) GenerateCopywriting(c *fiber.Ctx) error {
	userID, ok := c.Locals("userID").(uuid.UUID)
	if !ok || userID == uuid.Nil {
		return response.HandleError(c, apperror.Unauthorized("Autentikasi diperlukan"))
	}

	var req service.GenerateCopywritingRequest
	if err := c.BodyParser(&req); err != nil {
		return response.HandleError(c, apperror.BadRequest("Format data request tidak valid"))
	}

	res, err := h.aiService.GenerateCopywriting(c.UserContext(), userID, req)
	if err != nil {
		return response.HandleError(c, err)
	}
	return response.Success(c, fiber.StatusOK, "Deskripsi berhasil diperbaiki oleh AI", res)
}

// GenerateStudioPhoto godoc
// @Summary Ubah foto produk menjadi foto studio dengan AI
// @Description Menghapus latar belakang foto produk dan menempatkannya di latar studio sesuai tema. Mengembalikan foto studio jadi (studio_image_url), PNG produk transparan, foto asli, dan settings untuk editor. Memakai 1 kredit AI; kredit dikembalikan bila AI gagal.
// @Tags AI
// @Accept multipart/form-data
// @Produce json
// @Security BearerAuth
// @Param file formData file true "Foto produk (jpg, jpeg, png, webp; maks 5 MB)"
// @Param theme formData string false "Tema latar: white, beige (default), dark, pastel, sage, warm"
// @Success 200 {object} response.APIResponse{data=service.StudioPhotoResponse}
// @Failure 400 {object} response.APIResponse
// @Failure 401 {object} response.APIResponse
// @Failure 403 {object} response.APIResponse "Kredit AI habis"
// @Failure 503 {object} response.APIResponse
// @Router /ai/studio-inpainting [post]
func (h *AIHandler) GenerateStudioPhoto(c *fiber.Ctx) error {
	userID, ok := c.Locals("userID").(uuid.UUID)
	if !ok || userID == uuid.Nil {
		return response.HandleError(c, apperror.Unauthorized("Autentikasi diperlukan"))
	}

	fileHeader, err := c.FormFile("file")
	if err != nil {
		return response.HandleError(c, apperror.BadRequest("Foto produk wajib dikirim pada field 'file'"))
	}
	file, err := fileHeader.Open()
	if err != nil {
		return response.HandleError(c, apperror.BadRequest("Gagal membuka berkas yang diunggah"))
	}
	defer file.Close()

	res, err := h.aiService.GenerateStudioPhoto(c.UserContext(), userID, file, fileHeader.Size, c.FormValue("theme"))
	if err != nil {
		return response.HandleError(c, err)
	}
	return response.Success(c, fiber.StatusOK, "Foto produk studio AI berhasil dibuat", res)
}
