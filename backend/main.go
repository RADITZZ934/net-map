package main

import (
	"bufio"
	"context"
	"log"
	"net/http"
	"os"
	"strings"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/go-chi/chi/v5/middleware"
	"github.com/go-chi/cors"
	"github.com/jackc/pgx/v5/pgxpool"
)

type Server struct {
	db *pgxpool.Pool
}

func loadDotEnv(path string) {
	f, err := os.Open(path)
	if err != nil {
		return
	}
	defer f.Close()

	scanner := bufio.NewScanner(f)
	for scanner.Scan() {
		line := strings.TrimSpace(scanner.Text())
		if line == "" || strings.HasPrefix(line, "#") {
			continue
		}
		k, v, ok := strings.Cut(line, "=")
		if !ok {
			continue
		}
		k = strings.TrimSpace(k)
		v = strings.Trim(strings.TrimSpace(v), `"'`)
		if os.Getenv(k) == "" {
			_ = os.Setenv(k, v)
		}
	}
}

func main() {
	loadDotEnv(".env")

	dsn := os.Getenv("DATABASE_URL")
	if dsn == "" {
		log.Fatal("DATABASE_URL belum disetel (salin .env.example menjadi .env dan isi password PostgreSQL Anda)")
	}

	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}

	corsOrigin := os.Getenv("CORS_ORIGIN")
	if corsOrigin == "" {
		corsOrigin = "http://localhost:5173"
	}

	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	pool, err := pgxpool.New(ctx, dsn)
	if err != nil {
		log.Fatalf("gagal membuat pool koneksi PostgreSQL: %v", err)
	}
	defer pool.Close()

	if err := pool.Ping(ctx); err != nil {
		log.Fatalf("gagal ping PostgreSQL: %v", err)
	}

	srv := &Server{db: pool}

	r := chi.NewRouter()
	r.Use(middleware.Logger)
	r.Use(middleware.Recoverer)
	r.Use(cors.Handler(cors.Options{
		AllowedOrigins:   []string{corsOrigin},
		AllowedMethods:   []string{"GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"},
		AllowedHeaders:   []string{"Accept", "Authorization", "Content-Type"},
		AllowCredentials: false,
		MaxAge:           300,
	}))

	r.Get("/health", func(w http.ResponseWriter, r *http.Request) {
		writeJSON(w, http.StatusOK, map[string]string{"status": "ok"})
	})

	r.Route("/api/v1", func(api chi.Router) {
		api.Get("/dashboard/summary", srv.getDashboardSummary)

		api.Get("/floor-plans", srv.listFloorPlans)
		api.Post("/floor-plans", srv.createFloorPlan)
		api.Get("/floor-plans/{id}", srv.getFloorPlan)
		api.Put("/floor-plans/{id}", srv.updateFloorPlan)
		api.Delete("/floor-plans/{id}", srv.deleteFloorPlan)
		api.Get("/floor-plans/{id}/export", srv.exportFloorPlanJSON)

		api.Get("/maps", srv.listMaps)
		api.Post("/maps", srv.createNetworkMap)
		api.Get("/maps/{id}", srv.getNetworkMap)
		api.Put("/maps/{id}", srv.updateNetworkMap)
		api.Delete("/maps/{id}", srv.deleteNetworkMap)

		api.Post("/maps/{id}/devices", srv.addDevice)
		api.Patch("/maps/{id}/devices/{deviceId}", srv.updateDevice)
		api.Delete("/maps/{id}/devices/{deviceId}", srv.deleteDevice)

		api.Post("/maps/{id}/links", srv.addLink)
		api.Delete("/maps/{id}/links/{linkId}", srv.deleteLink)
	})

	log.Printf("Bina Netplan | Studio API berjalan di http://localhost:%s", port)
	if err := http.ListenAndServe(":"+port, r); err != nil {
		log.Fatal(err)
	}
}
