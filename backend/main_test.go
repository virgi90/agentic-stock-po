package main

import (
	"os"
	"path/filepath"
	"testing"
)

func TestCalculateOrderQuantity(t *testing.T) {
	ing := Ingredient{
		CurrentStock: 3,
		MinStock:     10,
		DailyUsage:   4,
		LeadDays:     2,
	}
	got := calculateOrderQuantity(ing)
	if got != 15 {
		t.Fatalf("calculateOrderQuantity() = %v, want 15", got)
	}
}

func TestCalculateOrderQuantityDoesNotReturnNegative(t *testing.T) {
	ing := Ingredient{
		CurrentStock: 20,
		MinStock:     10,
		DailyUsage:   1,
		LeadDays:     2,
	}
	got := calculateOrderQuantity(ing)
	if got != 0 {
		t.Fatalf("calculateOrderQuantity() = %v, want 0", got)
	}
}

func TestSQLiteStorePersistsAcrossRestart(t *testing.T) {
	path := filepath.Join(t.TempDir(), "agentic-stock.sqlite")
	store, err := loadStore(path)
	if err != nil {
		t.Fatalf("loadStore() error = %v", err)
	}
	if len(store.Ingredients) == 0 {
		t.Fatal("loadStore() did not seed ingredients")
	}
	store.Ingredients[0].CurrentStock = 99
	if err := store.persist(); err != nil {
		t.Fatalf("persist() error = %v", err)
	}
	if err := store.db.Close(); err != nil {
		t.Fatalf("close database: %v", err)
	}

	reloaded, err := loadStore(path)
	if err != nil {
		t.Fatalf("reloadStore() error = %v", err)
	}
	defer reloaded.db.Close()
	if got := reloaded.Ingredients[0].CurrentStock; got != 99 {
		t.Fatalf("reloaded stock = %v, want 99", got)
	}
}

func TestSQLiteStoreMigratesLegacyJSON(t *testing.T) {
	dir := t.TempDir()
	path := filepath.Join(dir, "agentic-stock.sqlite")
	legacy := `{
		"ingredients":[{"id":42,"name":"Legacy","current_stock":7,"min_stock":3,
			"daily_usage":1,"lead_days":2,"unit":"kg","unit_price":1000,
			"supplier_name":"Legacy Supplier"}],
		"purchase_orders":[],
		"agent_logs":[]
	}`
	if err := os.WriteFile(filepath.Join(dir, "data.json"), []byte(legacy), 0600); err != nil {
		t.Fatal(err)
	}
	store, err := loadStore(path)
	if err != nil {
		t.Fatalf("loadStore() error = %v", err)
	}
	defer store.db.Close()
	if len(store.Ingredients) != 1 || store.Ingredients[0].Name != "Legacy" {
		t.Fatalf("legacy ingredients not migrated: %+v", store.Ingredients)
	}
}
