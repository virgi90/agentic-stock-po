package tools

import (
	"database/sql"
	"encoding/json"
	"fmt"
	"time"

	"agentic-stock-po/backend/internal/models"
)

type ToolService struct {
	DB *sql.DB
}

func NewToolService(db *sql.DB) *ToolService {
	return &ToolService{DB: db}
}

func (s *ToolService) WriteAgentLog(runID, step, toolName, detail string) error {
	query := `INSERT INTO agent_logs (run_id, step, tool_name, detail) VALUES (?, ?, ?, ?)`
	_, err := s.DB.Exec(query, runID, step, toolName, detail)
	return err
}

func (s *ToolService) ListLowStockIngredients(runID string) (string, error) {
	query := `
	SELECT i.id, i.name, i.unit, i.current_stock, i.min_stock, i.unit_price, i.supplier_id, sup.name, i.updated_at
	FROM ingredients i
	JOIN suppliers sup ON i.supplier_id = sup.id
	WHERE i.current_stock <= i.min_stock
	ORDER BY i.id ASC`

	rows, err := s.DB.Query(query)
	if err != nil {
		return "", err
	}
	defer rows.Close()

	var items []models.Ingredient
	for rows.Next() {
		var ing models.Ingredient
		if err := rows.Scan(
			&ing.ID, &ing.Name, &ing.Unit, &ing.CurrentStock,
			&ing.MinStock, &ing.UnitPrice, &ing.SupplierID, &ing.SupplierName, &ing.UpdatedAt,
		); err != nil {
			return "", err
		}
		items = append(items, ing)
	}

	raw, _ := json.Marshal(items)
	_ = s.WriteAgentLog(runID, "tool_call", "list_low_stock_ingredients", string(raw))
	return string(raw), nil
}

func (s *ToolService) ListSuppliers(runID string) (string, error) {
	query := `SELECT id, name, contact, lead_days, created_at FROM suppliers ORDER BY id ASC`
	rows, err := s.DB.Query(query)
	if err != nil {
		return "", err
	}
	defer rows.Close()

	var suppliers []models.Supplier
	for rows.Next() {
		var sup models.Supplier
		if err := rows.Scan(&sup.ID, &sup.Name, &sup.Contact, &sup.LeadDays, &sup.CreatedAt); err != nil {
			return "", err
		}
		suppliers = append(suppliers, sup)
	}

	raw, _ := json.Marshal(suppliers)
	_ = s.WriteAgentLog(runID, "tool_call", "list_suppliers", string(raw))
	return string(raw), nil
}

type CreatePOInput struct {
	IngredientID int     `json:"ingredient_id"`
	SupplierID   int     `json:"supplier_id"`
	Quantity     float64 `json:"quantity"`
	Reason       string  `json:"reason"`
}

func (s *ToolService) CreatePurchaseOrder(runID string, input CreatePOInput) (string, error) {
	if input.Quantity <= 0 {
		return "", fmt.Errorf("quantity harus lebih besar dari 0")
	}

	var unitPrice float64
	var ingName string
	err := s.DB.QueryRow(`SELECT name, unit_price FROM ingredients WHERE id = ?`, input.IngredientID).
		Scan(&ingName, &unitPrice)
	if err != nil {
		return "", fmt.Errorf("bahan baku dengan ID %d tidak ditemukan: %w", input.IngredientID, err)
	}

	var supName string
	err = s.DB.QueryRow(`SELECT name FROM suppliers WHERE id = ?`, input.SupplierID).
		Scan(&supName)
	if err != nil {
		return "", fmt.Errorf("supplier dengan ID %d tidak ditemukan: %w", input.SupplierID, err)
	}

	totalPrice := input.Quantity * unitPrice
	poNumber := fmt.Sprintf("PO-%s-%d", time.Now().Format("20060102-150405"), time.Now().UnixNano()%1000)

	query := `
	INSERT INTO purchase_orders (po_number, ingredient_id, supplier_id, quantity, total_price, status, reason)
	VALUES (?, ?, ?, ?, ?, 'PENDING_APPROVAL', ?)`

	res, err := s.DB.Exec(query, poNumber, input.IngredientID, input.SupplierID, input.Quantity, totalPrice, input.Reason)
	if err != nil {
		return "", err
	}

	id, _ := res.LastInsertId()
	result := map[string]any{
		"id":              id,
		"po_number":       poNumber,
		"ingredient_id":   input.IngredientID,
		"ingredient_name": ingName,
		"supplier_id":     input.SupplierID,
		"supplier_name":   supName,
		"quantity":        input.Quantity,
		"total_price":     totalPrice,
		"status":          "PENDING_APPROVAL",
		"reason":          input.Reason,
	}

	raw, _ := json.Marshal(result)
	_ = s.WriteAgentLog(runID, "tool_call", "create_purchase_order", string(raw))
	return string(raw), nil
}