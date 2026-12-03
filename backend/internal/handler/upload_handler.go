package handler

import (
	"backend/internal/service"
	"backend/pkg/apperror"
	"backend/pkg/response"

	"github.com/gofiber/fiber/v2"
	"github.com/google/uuid"
)

type UploadHandler struct {
	uploadService service.UploadService
}

func NewUploadHandler(uploadService service.UploadService) *UploadHandler {
	return &UploadHandler{uploadService: uploadService}
}

// UploadImage godoc
// @Summary Upload berkas gambar
// @Description Mengunggah foto profil atau produk ke object storage (Cloudflare R2). Format JPG, PNG, atau WEBP, maksimal 5 MB.
// @Tags Upload
// @Accept multipart/form-data
// @Produce json
// @Security BearerAuth
// @Param file formData file true "Berkas gambar (jpg, jpeg, png, webp; maks 5 MB)"
// @Success 201 {object} response.APIResponse{data=service.UploadResponse}
// @Failure 400 {object} response.APIResponse
// @Failure 401 {object} response.APIResponse
// @Failure 503 {object} response.APIResponse
// @Router /upload [post]
func (h *UploadHandler) UploadImage(c *fiber.Ctx) error {
	userID, ok := c.Locals("userID").(uuid.UUID)
	if !ok || userID == uuid.Nil {
		return response.HandleError(c, apperror.Unauthorized("Autentikasi diperlukan"))
	}

	fileHeader, err := c.FormFile("file")
	if err != nil {
		return response.HandleError(c, apperror.BadRequest("Berkas gambar wajib dikirim pada field 'file'"))
	}

	file, err := fileHeader.Open()
	if err != nil {
		return response.HandleError(c, apperror.BadRequest("Gagal membuka berkas yang diunggah"))
	}
	defer file.Close()

	res, err := h.uploadService.UploadImage(c.UserContext(), userID, file, fileHeader.Size)
	if err != nil {
		return response.HandleError(c, err)
	}

	return response.Success(c, fiber.StatusCreated, "Berkas gambar berhasil diunggah", res)
}
