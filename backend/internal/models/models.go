package models

import "time"

type Supplier struct {
	ID        int       `json:"id"`
	Name      string    `json:"name"`
	Contact   string    `json:"contact"`
	LeadDays  int       `json:"lead_days"`
	CreatedAt time.Time `json:"created_at"`
}

type Ingredient struct {
	ID           int       `json:"id"`
	Name         string    `json:"name"`
	Unit         string    `json:"unit"`
	CurrentStock float64   `json:"current_stock"`
	MinStock     float64   `json:"min_stock"`
	UnitPrice    float64   `json:"unit_price"`
	SupplierID   int       `json:"supplier_id"`
	SupplierName string    `json:"supplier_name,omitempty"`
	UpdatedAt    time.Time `json:"updated_at"`
}

type PurchaseOrder struct {
	ID             int       `json:"id"`
	PONumber       string    `json:"po_number"`
	IngredientID   int       `json:"ingredient_id"`
	IngredientName string    `json:"ingredient_name,omitempty"`
	SupplierID     int       `json:"supplier_id"`
	SupplierName   string    `json:"supplier_name,omitempty"`
	Quantity       float64   `json:"quantity"`
	TotalPrice     float64   `json:"total_price"`
	Status         string    `json:"status"`
	Reason         string    `json:"reason"`
	CreatedAt      time.Time `json:"created_at"`
}

type AgentLog struct {
	ID        int       `json:"id"`
	RunID     string    `json:"run_id"`
	Step      string    `json:"step"`
	ToolName  string    `json:"tool_name"`
	Detail    string    `json:"detail"`
	CreatedAt time.Time `json:"created_at"`
}