package main

import (
	"fmt"
	"log"

	_ "backend/docs"
	"backend/internal/ai"
	"backend/internal/config"
	"backend/internal/database"
	"backend/internal/handler"
	"backend/internal/mailer"
	"backend/internal/repository"
	"backend/internal/service"
	"backend/internal/storage"

	"github.com/gofiber/fiber/v2"
	"github.com/gofiber/fiber/v2/middleware/cors"
	"github.com/gofiber/fiber/v2/middleware/logger"
	"github.com/gofiber/swagger"
)

// @title UMKM-in Backend API
// @version 1.0
// @description API backend service untuk aplikasi UMKM-in (Senior Project TI UGM)
// @contact.name Tim Senior Project UMKM-in
// @license.name MIT
// @host localhost:8080
// @BasePath /api/v1
// @securityDefinitions.apikey BearerAuth
// @in header
// @name Authorization
// @description Masukkan token JWT dengan format: Bearer <token>
func main() {
	cfg := config.LoadConfig()

	// Initialize database connection and auto-migration
	db, err := database.Connect(cfg)
	if err != nil {
		// Di production, keluar agar container di-restart oleh Docker alih-alih berjalan tanpa route.
		if cfg.AppEnv == "production" {
			log.Fatalf("Failed to connect to database: %v", err)
		}
		log.Printf("Warning: Failed to connect to database: %v. Ensure PostgreSQL is running.\n", err)
	} else {
		if err := database.AutoMigrate(db); err != nil {
			log.Printf("Warning: Database auto-migration failed: %v\n", err)
		}
		if err := database.SeedCategories(db); err != nil {
			log.Printf("Warning: Database category seeding failed: %v\n", err)
		}
	}

	app := fiber.New(fiber.Config{
		// Batas body sedikit di atas batas upload 5 MB agar overhead multipart tidak ditolak.
		BodyLimit: 6 * 1024 * 1024,
	})

	app.Use(logger.New())
	app.Use(cors.New(cors.Config{
		AllowOrigins: cfg.CORSAllowedOrigins,
		AllowHeaders: "Origin, Content-Type, Accept, Authorization",
	}))

	// Swagger UI route
	app.Get("/swagger", func(c *fiber.Ctx) error {
		return c.Redirect("/swagger/index.html", fiber.StatusMovedPermanently)
	})
	app.Get("/swagger/*", swagger.HandlerDefault)

	// Health check endpoint
	app.Get("/api/health", func(c *fiber.Ctx) error {
		return c.Status(fiber.StatusOK).JSON(fiber.Map{
			"status":  "success",
			"message": "UMKM-in backend service is running!",
		})
	})
	app.Get("/api/v1/health", func(c *fiber.Ctx) error {
		return c.Status(fiber.StatusOK).JSON(fiber.Map{
			"status":  "success",
			"message": "UMKM-in backend service is running!",
		})
	})

	// Dependency injection for modules
	if db != nil {
		userRepo := repository.NewUserRepository(db)
		var mail mailer.Mailer
		if cfg.ResendAPIKey != "" {
			mail = mailer.NewResendMailer(cfg.ResendAPIKey, cfg.MailFrom, "")
		} else {
			log.Println("Warning: RESEND_API_KEY is not set, OTP emails will only be printed to the log")
			mail = mailer.NewLogMailer()
		}
		authService := service.NewAuthService(userRepo, mail, cfg)
		authHandler := handler.NewAuthHandler(authService)

		categoryRepo := repository.NewCategoryRepository(db)
		categoryService := service.NewCategoryService(categoryRepo)
		categoryHandler := handler.NewCategoryHandler(categoryService)

		productRepo := repository.NewProductRepository(db)
		productService := service.NewProductService(productRepo, categoryRepo)
		productHandler := handler.NewProductHandler(productService)

		commentRepo := repository.NewCommentRepository(db)
		commentService := service.NewCommentService(commentRepo, productRepo)
		commentHandler := handler.NewCommentHandler(commentService)

		likeRepo := repository.NewLikeRepository(db)
		likeService := service.NewLikeService(likeRepo, productRepo)
		likeHandler := handler.NewLikeHandler(likeService)

		var objectStorage storage.Storage
		r2Cfg := storage.R2Config{
			AccountID:       cfg.R2AccountID,
			AccessKeyID:     cfg.R2AccessKeyID,
			SecretAccessKey: cfg.R2SecretAccessKey,
			Bucket:          cfg.R2Bucket,
			PublicURL:       cfg.R2PublicURL,
		}
		if r2Cfg.IsConfigured() {
			objectStorage, err = storage.NewR2Storage(r2Cfg)
			if err != nil {
				log.Printf("Warning: Failed to initialize R2 storage: %v", err)
			}
		} else {
			log.Println("Warning: R2 storage is not configured, /api/v1/upload will return 503")
		}
		uploadService := service.NewUploadService(objectStorage)
		uploadHandler := handler.NewUploadHandler(uploadService)

		whatsAppService := service.NewWhatsAppService(productRepo)
		whatsAppHandler := handler.NewWhatsAppHandler(whatsAppService)

		var captionGenerator ai.CaptionGenerator
		if cfg.GeminiAPIKey != "" {
			captionGenerator = ai.NewGeminiCaptionGenerator(cfg.GeminiAPIKey, cfg.GeminiModel, "")
		} else {
			log.Println("Warning: GEMINI_API_KEY is not set, /api/v1/ai/generate-copywriting will return 503")
		}
		photoEnhancer := ai.NewPhotoEnhancerClient(cfg.PhotoEnhancerURL)
		aiService := service.NewAIService(userRepo, captionGenerator, photoEnhancer, objectStorage)
		aiHandler := handler.NewAIHandler(aiService)

		followRepo := repository.NewFollowRepository(db)
		userService := service.NewUserService(userRepo, followRepo, productRepo)
		userHandler := handler.NewUserHandler(userService)

		handler.SetupRoutes(app, authHandler, categoryHandler, productHandler, commentHandler, likeHandler, uploadHandler, whatsAppHandler, aiHandler, userHandler, cfg.JWTSecret, userRepo)
	}

	addr := fmt.Sprintf(":%s", cfg.AppPort)
	log.Printf("Server is running on http://localhost%s\n", addr)
	log.Printf("Swagger documentation is accessible at http://localhost%s/swagger\n", addr)
	log.Fatal(app.Listen(addr))
}