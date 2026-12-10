package handlers

import (
	"database/sql"
	"encoding/json"
	"net/http"
	"strconv"
	"strings"

	"agentic-stock-po/backend/internal/agent"
	"agentic-stock-po/backend/internal/models"
	"agentic-stock-po/backend/internal/tools"
)

type Handler struct {
	DB    *sql.DB
	Agent *agent.StockAgent
	Tools *tools.ToolService
}

func NewHandler(db *sql.DB, ag *agent.StockAgent, toolSvc *tools.ToolService) *Handler {
	return &Handler{
		DB:    db,
		Agent: ag,
		Tools: toolSvc,
	}
}

func writeJSON(w http.ResponseWriter, status int, payload any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(payload)
}

func (h *Handler) GetIngredients(w http.ResponseWriter, r *http.Request) {
	query := `
	SELECT i.id, i.name, i.unit, i.current_stock, i.min_stock, i.unit_price, i.supplier_id, sup.name, i.updated_at
	FROM ingredients i
	JOIN suppliers sup ON i.supplier_id = sup.id
	ORDER BY i.id ASC`

	rows, err := h.DB.Query(query)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
		return
	}
	defer rows.Close()

	var list []models.Ingredient
	for rows.Next() {
		var ing models.Ingredient
		if err := rows.Scan(
			&ing.ID, &ing.Name, &ing.Unit, &ing.CurrentStock,
			&ing.MinStock, &ing.UnitPrice, &ing.SupplierID, &ing.SupplierName, &ing.UpdatedAt,
		); err != nil {
			writeJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
			return
		}
		list = append(list, ing)
	}
	if list == nil {
		list = []models.Ingredient{}
	}
	writeJSON(w, http.StatusOK, list)
}

func (h *Handler) GetPurchaseOrders(w http.ResponseWriter, r *http.Request) {
	query := `
	SELECT po.id, po.po_number, po.ingredient_id, ing.name, po.supplier_id, sup.name,
	       po.quantity, po.total_price, po.status, po.reason, po.created_at
	FROM purchase_orders po
	JOIN ingredients ing ON po.ingredient_id = ing.id
	JOIN suppliers sup ON po.supplier_id = sup.id
	ORDER BY po.id DESC`

	rows, err := h.DB.Query(query)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
		return
	}
	defer rows.Close()

	var list []models.PurchaseOrder
	for rows.Next() {
		var po models.PurchaseOrder
		if err := rows.Scan(
			&po.ID, &po.PONumber, &po.IngredientID, &po.IngredientName,
			&po.SupplierID, &po.SupplierName, &po.Quantity, &po.TotalPrice,
			&po.Status, &po.Reason, &po.CreatedAt,
		); err != nil {
			writeJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
			return
		}
		list = append(list, po)
	}
	if list == nil {
		list = []models.PurchaseOrder{}
	}
	writeJSON(w, http.StatusOK, list)
}

func (h *Handler) GetAgentLogs(w http.ResponseWriter, r *http.Request) {
	rows, err := h.DB.Query(`SELECT id, run_id, step, tool_name, detail, created_at FROM agent_logs ORDER BY id DESC LIMIT 100`)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
		return
	}
	defer rows.Close()

	var logs []models.AgentLog
	for rows.Next() {
		var l models.AgentLog
		var toolName, detail sql.NullString
		if err := rows.Scan(&l.ID, &l.RunID, &l.Step, &toolName, &detail, &l.CreatedAt); err != nil {
			writeJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
			return
		}
		l.ToolName = toolName.String
		l.Detail = detail.String
		logs = append(logs, l)
	}
	if logs == nil {
		logs = []models.AgentLog{}
	}
	writeJSON(w, http.StatusOK, logs)
}

type RunAgentRequest struct {
	Prompt string `json:"prompt"`
}

func (h *Handler) RunAgent(w http.ResponseWriter, r *http.Request) {
	var req RunAgentRequest
	_ = json.NewDecoder(r.Body).Decode(&req)
	if strings.TrimSpace(req.Prompt) == "" {
		req.Prompt = "Periksa semua bahan baku yang stoknya menipis dan ajukan Purchase Order untuk yang perlu di-restock."
	}

	runID, summary, err := h.Agent.Run(req.Prompt)
	if err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]any{
			"run_id": runID,
			"error":  err.Error(),
		})
		return
	}

	writeJSON(w, http.StatusOK, map[string]any{
		"run_id":  runID,
		"summary": summary,
	})
}

func (h *Handler) HandlePurchaseOrderAction(w http.ResponseWriter, r *http.Request) {
	trimmed := strings.TrimPrefix(r.URL.Path, "/api/purchase-orders/")
	parts := strings.Split(strings.Trim(trimmed, "/"), "/")
	if len(parts) != 2 {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "format path tidak valid"})
		return
	}

	id, err := strconv.Atoi(parts[0])
	if err != nil || id <= 0 {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "ID PO tidak valid"})
		return
	}

	action := parts[1]
	var newStatus string
	switch action {
	case "approve":
		newStatus = "APPROVED"
	case "reject":
		newStatus = "REJECTED"
	default:
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "aksi harus approve atau reject"})
		return
	}

	res, err := h.DB.Exec(`UPDATE purchase_orders SET status = ? WHERE id = ?`, newStatus, id)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
		return
	}
	affected, _ := res.RowsAffected()
	if affected == 0 {
		writeJSON(w, http.StatusNotFound, map[string]string{"error": "Purchase Order tidak ditemukan"})
		return
	}

	writeJSON(w, http.StatusOK, map[string]any{
		"id":     id,
		"status": newStatus,
	})
}