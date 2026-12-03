package handler

import (
	"backend/internal/service"
	"backend/pkg/apperror"
	"backend/pkg/response"

	"github.com/gofiber/fiber/v2"
	"github.com/google/uuid"
)

type WhatsAppHandler struct {
	whatsAppService service.WhatsAppService
}

func NewWhatsAppHandler(whatsAppService service.WhatsAppService) *WhatsAppHandler {
	return &WhatsAppHandler{whatsAppService: whatsAppService}
}

// GenerateOrderLink godoc
// @Summary Generate link pemesanan WhatsApp
// @Description Menyusun URL wa.me ke nomor WhatsApp penjual dengan draf pesan pemesanan produk yang sudah terformat.
// @Tags WhatsApp
// @Produce json
// @Param id path string true "UUID Produk"
// @Success 200 {object} response.APIResponse{data=service.WhatsAppOrderResponse}
// @Failure 400 {object} response.APIResponse
// @Failure 404 {object} response.APIResponse
// @Router /products/{id}/whatsapp-order [get]
func (h *WhatsAppHandler) GenerateOrderLink(c *fiber.Ctx) error {
	productID, err := uuid.Parse(c.Params("id"))
	if err != nil {
		return response.HandleError(c, apperror.BadRequest("Format ID produk tidak valid"))
	}

	res, err := h.whatsAppService.GenerateOrderLink(productID)
	if err != nil {
		return response.HandleError(c, err)
	}

	return response.Success(c, fiber.StatusOK, "Link WhatsApp order berhasil dibuat", res)
}
