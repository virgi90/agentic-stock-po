package main

import (
	"fmt"
	"log"
	"net/http"

	"agentic-stock-po/backend/internal/agent"
	"agentic-stock-po/backend/internal/config"
	"agentic-stock-po/backend/internal/database"
	"agentic-stock-po/backend/internal/handlers"
	"agentic-stock-po/backend/internal/tools"
)

func withCORS(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Access-Control-Allow-Origin", "*")
		w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization")
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}
		next.ServeHTTP(w, r)
	})
}

func main() {
	cfg := config.LoadConfig()

	db, err := config.ConnectDB(cfg)
	if err != nil {
		log.Fatalf("Gagal koneksi ke MySQL: %v", err)
	}
	defer db.Close()

	if err := database.Migrate(db); err != nil {
		log.Fatalf("Gagal migrasi database: %v", err)
	}
	if err := database.Seed(db); err != nil {
		log.Fatalf("Gagal seeding database: %v", err)
	}

	toolSvc := tools.NewToolService(db)
	stockAgent := agent.NewStockAgent(cfg.GeminiAPIKey, toolSvc)
	h := handlers.NewHandler(db, stockAgent, toolSvc)

	mux := http.NewServeMux()
	mux.HandleFunc("/api/ingredients", func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodGet {
			http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
			return
		}
		h.GetIngredients(w, r)
	})

	mux.HandleFunc("/api/purchase-orders", func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodGet {
			http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
			return
		}
		h.GetPurchaseOrders(w, r)
	})

	mux.HandleFunc("/api/purchase-orders/", func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodPost {
			http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
			return
		}
		h.HandlePurchaseOrderAction(w, r)
	})

	mux.HandleFunc("/api/agent-logs", func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodGet {
			http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
			return
		}
		h.GetAgentLogs(w, r)
	})

	mux.HandleFunc("/api/agent/run", func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodPost {
			http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
			return
		}
		h.RunAgent(w, r)
	})

	addr := fmt.Sprintf(":%s", cfg.ServerPort)
	log.Printf("Server berjalan di http://localhost%s", addr)
	if err := http.ListenAndServe(addr, withCORS(mux)); err != nil {
		log.Fatalf("Server berhenti dengan error: %v", err)
	}
}