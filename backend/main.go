package main

import (
	"bytes"
	"database/sql"
	"encoding/json"
	"errors"
	"fmt"
	"log"
	"math"
	"net/http"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"sync"
	"time"

	_ "modernc.org/sqlite"
)

type Ingredient struct {
	ID           int     `json:"id"`
	Name         string  `json:"name"`
	CurrentStock float64 `json:"current_stock"`
	MinStock     float64 `json:"min_stock"`
	DailyUsage   float64 `json:"daily_usage"`
	LeadDays     int     `json:"lead_days"`
	Unit         string  `json:"unit"`
	UnitPrice    float64 `json:"unit_price"`
	SupplierName string  `json:"supplier_name"`
}

type PurchaseOrder struct {
	ID             int     `json:"id"`
	PONumber       string  `json:"po_number"`
	IngredientID   int     `json:"ingredient_id"`
	IngredientName string  `json:"ingredient_name"`
	SupplierName   string  `json:"supplier_name"`
	Quantity       float64 `json:"quantity"`
	UnitPrice      float64 `json:"unit_price"`
	TotalPrice     float64 `json:"total_price"`
	Status         string  `json:"status"`
	Reason         string  `json:"reason"`
	DecisionReason string  `json:"decision_reason,omitempty"`
	CreatedAt      string  `json:"created_at"`
	ApprovedAt     string  `json:"approved_at,omitempty"`
}

type AgentLog struct {
	ID       int    `json:"id"`
	RunID    string `json:"run_id"`
	Step     string `json:"step"`
	ToolName string `json:"tool_name"`
	Detail   string `json:"detail"`
}

type Store struct {
	mu             sync.Mutex
	path           string
	db             *sql.DB
	Ingredients    []Ingredient    `json:"ingredients"`
	PurchaseOrders []PurchaseOrder `json:"purchase_orders"`
	AgentLogs      []AgentLog      `json:"agent_logs"`
}

type server struct {
	store       *Store
	authToken   string
	demoUser    string
	demoPass    string
	geminiKey   string
	geminiModel string
	rateLimits  *rateLimiter
}

type rateLimiter struct {
	mu      sync.Mutex
	clients map[string][]time.Time
	max     int
	window  time.Duration
}

type agentStep struct {
	Step   string `json:"step"`
	Tool   string `json:"tool"`
	Result string `json:"result"`
}

type agentRunResponse struct {
	RunID            string      `json:"run_id"`
	Plan             []string    `json:"plan"`
	Steps            []agentStep `json:"steps"`
	Message          string      `json:"message"`
	PurchaseOrderIDs []int       `json:"purchase_order_ids"`
	AIStatus         string      `json:"ai_status"`
	AIError          string      `json:"ai_error,omitempty"`
}

func main() {
	dbPath := os.Getenv("AGENTIC_STOCK_DB")
	if dbPath == "" {
		dbPath = filepath.Join("backend", "data.sqlite")
	}
	store, err := loadStore(dbPath)
	if err != nil {
		log.Fatal(err)
	}

	s := &server{
		store:       store,
		authToken:   envOr("DEMO_AUTH_TOKEN", "agentic-stock-demo-token"),
		demoUser:    envOr("DEMO_USERNAME", "admin"),
		demoPass:    envOr("DEMO_PASSWORD", "admin123"),
		geminiKey:   strings.TrimSpace(os.Getenv("GEMINI_API_KEY")),
		geminiModel: envOr("GEMINI_MODEL", "gemini-2.0-flash"),
		rateLimits:  newRateLimiter(30, time.Minute),
	}

	mux := http.NewServeMux()
	mux.HandleFunc("/api/login", s.handleLogin)
	mux.HandleFunc("/api/ingredients", s.withAuth(s.handleIngredients))
	mux.HandleFunc("/api/purchase-orders", s.withAuth(s.handlePurchaseOrders))
	mux.HandleFunc("/api/agent-logs", s.withAuth(s.handleAgentLogs))
	mux.HandleFunc("/api/agent/run", s.withAuth(s.handleAgentRun))
	mux.HandleFunc("/api/purchase-orders/", s.withAuth(s.handlePODecision))

	port := envOr("PORT", "8080")
	log.Printf("Agentic Stock backend listening on http://localhost:%s", port)
	log.Fatal(http.ListenAndServe(":"+port, withCORS(withRateLimit(s.rateLimits, mux))))
}

func newRateLimiter(max int, window time.Duration) *rateLimiter {
	return &rateLimiter{clients: make(map[string][]time.Time), max: max, window: window}
}

func (r *rateLimiter) allow(key string) bool {
	r.mu.Lock()
	defer r.mu.Unlock()
	now := time.Now()
	cutoff := now.Add(-r.window)
	kept := r.clients[key][:0]
	for _, timestamp := range r.clients[key] {
		if timestamp.After(cutoff) {
			kept = append(kept, timestamp)
		}
	}
	if len(kept) >= r.max {
		r.clients[key] = kept
		return false
	}
	r.clients[key] = append(kept, now)
	return true
}

func withRateLimit(limiter *rateLimiter, next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		key := r.RemoteAddr
		if forwarded := strings.Split(r.Header.Get("X-Forwarded-For"), ",")[0]; forwarded != "" {
			key = strings.TrimSpace(forwarded)
		}
		if !limiter.allow(key) {
			writeJSON(w, http.StatusTooManyRequests, map[string]string{
				"error": "Terlalu banyak permintaan. Coba lagi sebentar.",
			})
			return
		}
		next.ServeHTTP(w, r)
	})
}

func envOr(key, fallback string) string {
	if value := strings.TrimSpace(os.Getenv(key)); value != "" {
		return value
	}
	return fallback
}

func loadStore(path string) (*Store, error) {
	if err := os.MkdirAll(filepath.Dir(path), 0755); err != nil {
		return nil, fmt.Errorf("create database directory: %w", err)
	}
	db, err := sql.Open("sqlite", path)
	if err != nil {
		return nil, fmt.Errorf("open database: %w", err)
	}
	db.SetMaxOpenConns(1)
	store := &Store{path: path, db: db}
	if err := store.createSchema(); err != nil {
		db.Close()
		return nil, err
	}
	if err := store.loadFromDatabase(); err != nil {
		db.Close()
		return nil, err
	}
	if len(store.Ingredients) == 0 {
		legacyPath := filepath.Join(filepath.Dir(path), "data.json")
		if legacy, legacyErr := loadLegacyJSON(legacyPath); legacyErr == nil {
			store.Ingredients = legacy.Ingredients
			store.PurchaseOrders = legacy.PurchaseOrders
			store.AgentLogs = legacy.AgentLogs
		} else if !errors.Is(legacyErr, os.ErrNotExist) {
			db.Close()
			return nil, fmt.Errorf("migrate legacy JSON: %w", legacyErr)
		} else {
			store.Ingredients = seedIngredients()
			store.PurchaseOrders = seedOrders()
			store.AgentLogs = []AgentLog{}
		}
		if err := store.persist(); err != nil {
			db.Close()
			return nil, err
		}
	}
	return store, nil
}

func loadLegacyJSON(path string) (*Store, error) {
	raw, err := os.ReadFile(path)
	if err != nil {
		return nil, err
	}
	var legacy struct {
		Ingredients    []Ingredient    `json:"ingredients"`
		PurchaseOrders []PurchaseOrder `json:"purchase_orders"`
		AgentLogs      []AgentLog      `json:"agent_logs"`
	}
	if err := json.Unmarshal(raw, &legacy); err != nil {
		return nil, fmt.Errorf("read legacy JSON: %w", err)
	}
	return &Store{
		Ingredients:    legacy.Ingredients,
		PurchaseOrders: legacy.PurchaseOrders,
		AgentLogs:      legacy.AgentLogs,
	}, nil
}

func (s *Store) createSchema() error {
	schema := `
CREATE TABLE IF NOT EXISTS ingredients (
	id INTEGER PRIMARY KEY,
	name TEXT NOT NULL,
	current_stock REAL NOT NULL,
	min_stock REAL NOT NULL,
	daily_usage REAL NOT NULL,
	lead_days INTEGER NOT NULL,
	unit TEXT NOT NULL,
	unit_price REAL NOT NULL,
	supplier_name TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS purchase_orders (
	id INTEGER PRIMARY KEY,
	po_number TEXT NOT NULL,
	ingredient_id INTEGER NOT NULL,
	ingredient_name TEXT NOT NULL,
	supplier_name TEXT NOT NULL,
	quantity REAL NOT NULL,
	unit_price REAL NOT NULL,
	total_price REAL NOT NULL,
	status TEXT NOT NULL,
	reason TEXT NOT NULL,
	decision_reason TEXT NOT NULL DEFAULT '',
	created_at TEXT NOT NULL,
	approved_at TEXT NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS agent_logs (
	id INTEGER PRIMARY KEY,
	run_id TEXT NOT NULL,
	step TEXT NOT NULL,
	tool_name TEXT NOT NULL,
	detail TEXT NOT NULL
);
`
	if _, err := s.db.Exec(schema); err != nil {
		return fmt.Errorf("create schema: %w", err)
	}
	return nil
}

func seedIngredients() []Ingredient {
	return []Ingredient{
		{ID: 1, Name: "Biji kopi arabika", CurrentStock: 12, MinStock: 5, DailyUsage: 1.2, LeadDays: 3, Unit: "kg", UnitPrice: 180000, SupplierName: "Roastery Nusantara"},
		{ID: 2, Name: "Matcha powder", CurrentStock: 8, MinStock: 10, DailyUsage: 1.5, LeadDays: 2, Unit: "pcs", UnitPrice: 95000, SupplierName: "Teh Hijau Jaya"},
		{ID: 3, Name: "Susu UHT", CurrentStock: 3, MinStock: 10, DailyUsage: 4, LeadDays: 2, Unit: "L", UnitPrice: 17000, SupplierName: "Toko Susu Segar"},
		{ID: 4, Name: "Sirup vanila", CurrentStock: 6, MinStock: 4, DailyUsage: 0.5, LeadDays: 3, Unit: "botol", UnitPrice: 85000, SupplierName: "Sirup Manis"},
		{ID: 5, Name: "Cup 12 oz", CurrentStock: 140, MinStock: 200, DailyUsage: 60, LeadDays: 2, Unit: "pcs", UnitPrice: 700, SupplierName: "Kemasan Kita"},
		{ID: 6, Name: "Kopi bubuk premium", CurrentStock: 9, MinStock: 4, DailyUsage: 0.8, LeadDays: 3, Unit: "kg", UnitPrice: 150000, SupplierName: "Roastery Nusantara"},
	}
}

func seedOrders() []PurchaseOrder {
	now := time.Now().UTC()
	return []PurchaseOrder{
		{ID: 1, PONumber: "PO-0012", IngredientID: 3, IngredientName: "Susu UHT", SupplierName: "Toko Susu Segar", Quantity: 20, UnitPrice: 17000, TotalPrice: 340000, Status: "PENDING_APPROVAL", Reason: "Stok 3 L, di bawah minimum 10 L.", CreatedAt: now.Format(time.RFC3339)},
		{ID: 2, PONumber: "PO-0011", IngredientID: 1, IngredientName: "Biji kopi arabika", SupplierName: "Roastery Nusantara", Quantity: 5, UnitPrice: 180000, TotalPrice: 900000, Status: "APPROVED", Reason: "Restock rutin.", CreatedAt: now.Add(-48 * time.Hour).Format(time.RFC3339), ApprovedAt: now.Add(-48 * time.Hour).Format(time.RFC3339)},
	}
}

func (s *Store) persist() error {
	tx, err := s.db.Begin()
	if err != nil {
		return err
	}
	defer tx.Rollback()

	if _, err := tx.Exec("DELETE FROM agent_logs"); err != nil {
		return fmt.Errorf("clear agent logs: %w", err)
	}
	if _, err := tx.Exec("DELETE FROM purchase_orders"); err != nil {
		return fmt.Errorf("clear purchase orders: %w", err)
	}
	if _, err := tx.Exec("DELETE FROM ingredients"); err != nil {
		return fmt.Errorf("clear ingredients: %w", err)
	}

	for _, ing := range s.Ingredients {
		if _, err := tx.Exec(`
INSERT INTO ingredients
(id, name, current_stock, min_stock, daily_usage, lead_days, unit, unit_price, supplier_name)
VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
			ing.ID, ing.Name, ing.CurrentStock, ing.MinStock, ing.DailyUsage,
			ing.LeadDays, ing.Unit, ing.UnitPrice, ing.SupplierName,
		); err != nil {
			return fmt.Errorf("save ingredient %d: %w", ing.ID, err)
		}
	}
	for _, po := range s.PurchaseOrders {
		if _, err := tx.Exec(`
INSERT INTO purchase_orders
(id, po_number, ingredient_id, ingredient_name, supplier_name, quantity, unit_price,
 total_price, status, reason, decision_reason, created_at, approved_at)
VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
			po.ID, po.PONumber, po.IngredientID, po.IngredientName, po.SupplierName,
			po.Quantity, po.UnitPrice, po.TotalPrice, po.Status, po.Reason,
			po.DecisionReason, po.CreatedAt, po.ApprovedAt,
		); err != nil {
			return fmt.Errorf("save purchase order %d: %w", po.ID, err)
		}
	}
	for _, log := range s.AgentLogs {
		if _, err := tx.Exec(`
INSERT INTO agent_logs (id, run_id, step, tool_name, detail)
VALUES (?, ?, ?, ?, ?)`,
			log.ID, log.RunID, log.Step, log.ToolName, log.Detail,
		); err != nil {
			return fmt.Errorf("save agent log %d: %w", log.ID, err)
		}
	}
	if err := tx.Commit(); err != nil {
		return fmt.Errorf("commit database: %w", err)
	}
	return nil
}

func (s *Store) loadFromDatabase() error {
	rows, err := s.db.Query(`
SELECT id, name, current_stock, min_stock, daily_usage, lead_days, unit, unit_price, supplier_name
FROM ingredients ORDER BY id`)
	if err != nil {
		return fmt.Errorf("load ingredients: %w", err)
	}
	defer rows.Close()
	for rows.Next() {
		var ing Ingredient
		if err := rows.Scan(
			&ing.ID, &ing.Name, &ing.CurrentStock, &ing.MinStock, &ing.DailyUsage,
			&ing.LeadDays, &ing.Unit, &ing.UnitPrice, &ing.SupplierName,
		); err != nil {
			return fmt.Errorf("scan ingredient: %w", err)
		}
		s.Ingredients = append(s.Ingredients, ing)
	}
	if err := rows.Err(); err != nil {
		return fmt.Errorf("read ingredients: %w", err)
	}

	rows, err = s.db.Query(`
SELECT id, po_number, ingredient_id, ingredient_name, supplier_name, quantity,
 unit_price, total_price, status, reason, decision_reason, created_at, approved_at
FROM purchase_orders ORDER BY id`)
	if err != nil {
		return fmt.Errorf("load purchase orders: %w", err)
	}
	defer rows.Close()
	for rows.Next() {
		var po PurchaseOrder
		if err := rows.Scan(
			&po.ID, &po.PONumber, &po.IngredientID, &po.IngredientName, &po.SupplierName,
			&po.Quantity, &po.UnitPrice, &po.TotalPrice, &po.Status, &po.Reason,
			&po.DecisionReason, &po.CreatedAt, &po.ApprovedAt,
		); err != nil {
			return fmt.Errorf("scan purchase order: %w", err)
		}
		s.PurchaseOrders = append(s.PurchaseOrders, po)
	}
	if err := rows.Err(); err != nil {
		return fmt.Errorf("read purchase orders: %w", err)
	}

	rows, err = s.db.Query(`
SELECT id, run_id, step, tool_name, detail FROM agent_logs ORDER BY id DESC`)
	if err != nil {
		return fmt.Errorf("load agent logs: %w", err)
	}
	defer rows.Close()
	for rows.Next() {
		var log AgentLog
		if err := rows.Scan(&log.ID, &log.RunID, &log.Step, &log.ToolName, &log.Detail); err != nil {
			return fmt.Errorf("scan agent log: %w", err)
		}
		s.AgentLogs = append(s.AgentLogs, log)
	}
	if err := rows.Err(); err != nil {
		return fmt.Errorf("read agent logs: %w", err)
	}
	return nil
}

func (s *Store) snapshot() (Store, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	cp := *s
	cp.Ingredients = append([]Ingredient(nil), s.Ingredients...)
	cp.PurchaseOrders = append([]PurchaseOrder(nil), s.PurchaseOrders...)
	cp.AgentLogs = append([]AgentLog(nil), s.AgentLogs...)
	return cp, nil
}

func writeJSON(w http.ResponseWriter, status int, value any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(value)
}

func withCORS(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Access-Control-Allow-Origin", "*")
		w.Header().Set("Access-Control-Allow-Headers", "Authorization, Content-Type")
		w.Header().Set("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}
		next.ServeHTTP(w, r)
	})
}

func (s *server) withAuth(next http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		if r.Header.Get("Authorization") != "Bearer "+s.authToken {
			writeJSON(w, http.StatusUnauthorized, map[string]string{"error": "Sesi tidak valid. Silakan masuk lagi."})
			return
		}
		next(w, r)
	}
}

func (s *server) handleLogin(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		writeJSON(w, http.StatusMethodNotAllowed, map[string]string{"error": "Metode tidak didukung."})
		return
	}
	var input struct {
		Username string `json:"username"`
		Password string `json:"password"`
	}
	if err := json.NewDecoder(r.Body).Decode(&input); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "Data login tidak valid."})
		return
	}
	if input.Username != s.demoUser || input.Password != s.demoPass {
		writeJSON(w, http.StatusUnauthorized, map[string]string{"error": "Username atau kata sandi belum cocok."})
		return
	}
	writeJSON(w, http.StatusOK, map[string]string{"token": s.authToken, "username": s.demoUser})
}

func (s *server) handleIngredients(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		writeJSON(w, http.StatusMethodNotAllowed, map[string]string{"error": "Metode tidak didukung."})
		return
	}
	cp, _ := s.store.snapshot()
	writeJSON(w, http.StatusOK, cp.Ingredients)
}

func (s *server) handlePurchaseOrders(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		writeJSON(w, http.StatusMethodNotAllowed, map[string]string{"error": "Metode tidak didukung."})
		return
	}
	cp, _ := s.store.snapshot()
	writeJSON(w, http.StatusOK, cp.PurchaseOrders)
}

func (s *server) handleAgentLogs(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		writeJSON(w, http.StatusMethodNotAllowed, map[string]string{"error": "Metode tidak didukung."})
		return
	}
	cp, _ := s.store.snapshot()
	writeJSON(w, http.StatusOK, cp.AgentLogs)
}

func (s *server) handleAgentRun(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		writeJSON(w, http.StatusMethodNotAllowed, map[string]string{"error": "Metode tidak didukung."})
		return
	}
	var input struct {
		Prompt string `json:"prompt"`
	}
	if err := json.NewDecoder(r.Body).Decode(&input); err != nil || strings.TrimSpace(input.Prompt) == "" {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "Instruksi agent wajib diisi."})
		return
	}

	s.store.mu.Lock()
	runID := fmt.Sprintf("run-%d", time.Now().UnixMilli())
	plan := []string{"Cek stok", "Baca riwayat pemakaian", "Hitung kebutuhan", "Cari supplier", "Buat draft PO"}
	steps := []agentStep{}
	poIDs := []int{}

	low := []Ingredient{}
	for _, ing := range s.store.Ingredients {
		if ing.CurrentStock <= ing.MinStock {
			low = append(low, ing)
		}
	}
	steps = append(steps, agentStep{Step: "Cek stok", Tool: "cek_stok", Result: fmt.Sprintf("%d bahan di bawah minimum", len(low))})

	for _, ing := range low {
		alreadyPending := false
		for _, po := range s.store.PurchaseOrders {
			if po.IngredientID == ing.ID && po.Status == "PENDING_APPROVAL" {
				alreadyPending = true
				break
			}
		}
		if alreadyPending {
			continue
		}
		steps = append(steps, agentStep{
			Step:   "Baca riwayat pemakaian",
			Tool:   "riwayat_pemakaian",
			Result: fmt.Sprintf("%s: pemakaian harian %g %s", ing.Name, ing.DailyUsage, ing.Unit),
		})
		qty := calculateOrderQuantity(ing)
		if qty <= 0 {
			continue
		}
		steps = append(steps, agentStep{Step: "Hitung kebutuhan", Tool: "hitung_jumlah_pesan", Result: fmt.Sprintf("%s: %g %s", ing.Name, qty, ing.Unit)})
		steps = append(steps, agentStep{Step: "Cari supplier", Tool: "cari_supplier", Result: ing.SupplierName})
		nextID := 1
		for _, po := range s.store.PurchaseOrders {
			if po.ID >= nextID {
				nextID = po.ID + 1
			}
		}
		reason := fmt.Sprintf("Stok %g %s, minimum %g %s. Pemakaian harian %g %s; lead time %d hari.", ing.CurrentStock, ing.Unit, ing.MinStock, ing.Unit, ing.DailyUsage, ing.Unit, ing.LeadDays)
		po := PurchaseOrder{
			ID: nextID, PONumber: fmt.Sprintf("PO-%04d", nextID),
			IngredientID: ing.ID, IngredientName: ing.Name, SupplierName: ing.SupplierName,
			Quantity: qty, UnitPrice: ing.UnitPrice, TotalPrice: qty * ing.UnitPrice,
			Status: "PENDING_APPROVAL", Reason: reason, CreatedAt: time.Now().UTC().Format(time.RFC3339),
		}
		s.store.PurchaseOrders = append(s.store.PurchaseOrders, po)
		poIDs = append(poIDs, po.ID)
		steps = append(steps, agentStep{Step: "Buat draft PO", Tool: "buat_draft_po", Result: fmt.Sprintf("%s menunggu persetujuan", po.PONumber)})
	}

	for i, step := range steps {
		s.store.AgentLogs = append([]AgentLog{{ID: i + 1, RunID: runID, Step: step.Step, ToolName: step.Tool, Detail: step.Result}}, s.store.AgentLogs...)
	}
	if err := s.store.persist(); err != nil {
		s.store.mu.Unlock()
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "Gagal menyimpan hasil agent."})
		return
	}
	s.store.mu.Unlock()
	message := "Tidak ada draft baru. Semua bahan aman atau draft yang relevan sudah menunggu keputusan."
	if len(poIDs) > 0 {
		message = fmt.Sprintf("%d draft pesanan dibuat dan menunggu keputusan Anda.", len(poIDs))
	}
	aiStatus := "disabled"
	aiError := ""
	if s.geminiKey != "" {
		summary, err := s.summarizeWithGemini(input.Prompt, steps)
		if err != nil {
			aiStatus = "error"
			aiError = err.Error()
		} else {
			message = summary
			aiStatus = "ok"
		}
	}
	writeJSON(w, http.StatusOK, agentRunResponse{
		RunID: runID, Plan: plan, Steps: steps, Message: message,
		PurchaseOrderIDs: poIDs, AIStatus: aiStatus, AIError: aiError,
	})
}

func (s *server) summarizeWithGemini(prompt string, steps []agentStep) (string, error) {
	if s.geminiKey == "" {
		return "", errors.New("GEMINI_API_KEY belum dikonfigurasi")
	}
	payload := map[string]any{
		"contents": []map[string]any{{
			"role": "user",
			"parts": []map[string]string{{
				"text": fmt.Sprintf(
					"Ringkas hasil eksekusi agen untuk pemilik coffee shop dalam bahasa Indonesia. Instruksi: %s. Langkah: %v",
					prompt, steps,
				),
			}},
		}},
		"generationConfig": map[string]any{"temperature": 0.2, "maxOutputTokens": 180},
	}
	raw, err := json.Marshal(payload)
	if err != nil {
		return "", fmt.Errorf("gagal menyiapkan permintaan Gemini: %w", err)
	}
	url := fmt.Sprintf(
		"https://generativelanguage.googleapis.com/v1beta/models/%s:generateContent?key=%s",
		s.geminiModel, s.geminiKey,
	)
	req, err := http.NewRequest(http.MethodPost, url, bytes.NewReader(raw))
	if err != nil {
		return "", fmt.Errorf("gagal menyiapkan permintaan Gemini: %w", err)
	}
	req.Header.Set("Content-Type", "application/json")
	client := &http.Client{Timeout: 8 * time.Second}
	res, err := client.Do(req)
	if err != nil {
		return "", fmt.Errorf("Gemini tidak merespons: %w", err)
	}
	defer res.Body.Close()
	var result struct {
		Candidates []struct {
			Content struct {
				Parts []struct {
					Text string `json:"text"`
				} `json:"parts"`
			} `json:"content"`
		} `json:"candidates"`
		Error struct {
			Message string `json:"message"`
		} `json:"error"`
	}
	if err := json.NewDecoder(res.Body).Decode(&result); err != nil {
		return "", fmt.Errorf("respons Gemini tidak valid: %w", err)
	}
	if res.StatusCode >= 300 {
		if result.Error.Message != "" {
			return "", fmt.Errorf("Gemini error: %s", result.Error.Message)
		}
		return "", fmt.Errorf("Gemini error: status %d", res.StatusCode)
	}
	if len(result.Candidates) == 0 || len(result.Candidates[0].Content.Parts) == 0 {
		return "", errors.New("Gemini tidak mengembalikan teks ringkasan")
	}
	return strings.TrimSpace(result.Candidates[0].Content.Parts[0].Text), nil
}

func calculateOrderQuantity(ing Ingredient) float64 {
	target := ing.DailyUsage*float64(ing.LeadDays) + ing.MinStock
	return math.Ceil(math.Max(0, target-ing.CurrentStock))
}

func (s *server) handlePODecision(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		writeJSON(w, http.StatusMethodNotAllowed, map[string]string{"error": "Metode tidak didukung."})
		return
	}
	parts := strings.Split(strings.Trim(r.URL.Path, "/"), "/")
	if len(parts) != 4 || parts[0] != "api" || parts[1] != "purchase-orders" {
		writeJSON(w, http.StatusNotFound, map[string]string{"error": "PO tidak ditemukan."})
		return
	}
	id, err := strconv.Atoi(parts[2])
	if err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "ID PO tidak valid."})
		return
	}
	action := parts[3]
	if action != "approve" && action != "reject" {
		writeJSON(w, http.StatusNotFound, map[string]string{"error": "Aksi tidak dikenali."})
		return
	}
	var input struct {
		Quantity float64 `json:"quantity"`
		Reason   string  `json:"reason"`
	}
	if err := json.NewDecoder(r.Body).Decode(&input); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "Keputusan tidak valid."})
		return
	}
	if action == "approve" && input.Quantity <= 0 {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "Jumlah pesanan harus lebih dari nol."})
		return
	}
	if action == "reject" && strings.TrimSpace(input.Reason) == "" {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "Alasan penolakan wajib diisi."})
		return
	}

	s.store.mu.Lock()
	defer s.store.mu.Unlock()
	for i := range s.store.PurchaseOrders {
		po := &s.store.PurchaseOrders[i]
		if po.ID != id {
			continue
		}
		if po.Status != "PENDING_APPROVAL" {
			writeJSON(w, http.StatusConflict, map[string]string{"error": "PO sudah diputuskan dan tidak dapat diubah."})
			return
		}
		if action == "approve" {
			po.Quantity = input.Quantity
			po.TotalPrice = input.Quantity * po.UnitPrice
			po.Status = "APPROVED"
			po.ApprovedAt = time.Now().UTC().Format(time.RFC3339)
		} else {
			po.Status = "REJECTED"
			po.DecisionReason = strings.TrimSpace(input.Reason)
		}
		if err := s.store.persist(); err != nil {
			writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "Gagal menyimpan keputusan."})
			return
		}
		writeJSON(w, http.StatusOK, po)
		return
	}
	writeJSON(w, http.StatusNotFound, map[string]string{"error": "PO tidak ditemukan."})
}
