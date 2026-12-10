package agent

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"time"

	"agentic-stock-po/backend/internal/tools"
)

type StockAgent struct {
	APIKey string
	Model  string
	Tools  *tools.ToolService
	Client *http.Client
}

func NewStockAgent(apiKey string, toolSvc *tools.ToolService) *StockAgent {
	return &StockAgent{
		APIKey: apiKey,
		Model:  "gemini-2.5-flash",
		Tools:  toolSvc,
		Client: &http.Client{Timeout: 60 * time.Second},
	}
}

type geminiRequest struct {
	SystemInstruction *content          `json:"system_instruction,omitempty"`
	Contents          []content         `json:"contents"`
	Tools             []toolDeclaration `json:"tools,omitempty"`
}

type content struct {
	Role  string `json:"role,omitempty"`
	Parts []part `json:"parts"`
}

type part struct {
	Text             string            `json:"text,omitempty"`
	FunctionCall     *functionCall     `json:"functionCall,omitempty"`
	FunctionResponse *functionResponse `json:"functionResponse,omitempty"`
}

type functionCall struct {
	Name string         `json:"name"`
	Args map[string]any `json:"args"`
}

type functionResponse struct {
	Name     string         `json:"name"`
	Response map[string]any `json:"response"`
}

type toolDeclaration struct {
	FunctionDeclarations []funcDecl `json:"function_declarations"`
}

type funcDecl struct {
	Name        string `json:"name"`
	Description string `json:"description"`
	Parameters  any    `json:"parameters,omitempty"`
}

type geminiResponse struct {
	Candidates []struct {
		Content struct {
			Parts []part `json:"parts"`
		} `json:"content"`
	} `json:"candidates"`
	Error *struct {
		Message string `json:"message"`
	} `json:"error,omitempty"`
}

func (a *StockAgent) buildToolDeclarations() []toolDeclaration {
	return []toolDeclaration{
		{
			FunctionDeclarations: []funcDecl{
				{
					Name:        "list_low_stock_ingredients",
					Description: "Mengambil daftar bahan baku yang stoknya saat ini sama atau di bawah batas minimum stok.",
				},
				{
					Name:        "list_suppliers",
					Description: "Mengambil daftar supplier beserta lead time dan kontak.",
				},
				{
					Name:        "create_purchase_order",
					Description: "Membuat pengajuan Purchase Order (PO) baru dengan status PENDING_APPROVAL untuk bahan baku yang stoknya menipis.",
					Parameters: map[string]any{
						"type": "OBJECT",
						"properties": map[string]any{
							"ingredient_id": map[string]any{
								"type":        "INTEGER",
								"description": "ID bahan baku dari hasil pengecekan stok.",
							},
							"supplier_id": map[string]any{
								"type":        "INTEGER",
								"description": "ID supplier yang dipilih.",
							},
							"quantity": map[string]any{
								"type":        "NUMBER",
								"description": "Jumlah kuantitas yang diajukan untuk dipesan.",
							},
							"reason": map[string]any{
								"type":        "STRING",
								"description": "Alasan singkat pembuatan PO berdasarkan stok saat ini vs batas minimum.",
							},
						},
						"required": []string{"ingredient_id", "supplier_id", "quantity", "reason"},
					},
				},
			},
		},
	}
}

func (a *StockAgent) Run(prompt string) (string, string, error) {
	if a.APIKey == "" {
		return "", "", fmt.Errorf("GEMINI_API_KEY belum diisi di .env")
	}

	runID := fmt.Sprintf("run-%d", time.Now().UnixMilli())
	_ = a.Tools.WriteAgentLog(runID, "start", "agent.Run", prompt)

	sysInst := &content{
		Parts: []part{
			{
				Text: "Anda adalah asisten pengadaan stok otomatis. Selalu cek bahan baku dengan stok rendah terlebih dahulu menggunakan tool yang tersedia. Jika ada bahan baku dengan stok rendah, buat pengajuan PO (create_purchase_order) dengan kuantitas yang masuk akal agar stok kembali aman. Setelah selesai, berikan ringkasan yang jelas dalam Bahasa Indonesia.",
			},
		},
	}

	contents := []content{
		{
			Role:  "user",
			Parts: []part{{Text: prompt}},
		},
	}

	decls := a.buildToolDeclarations()
	maxIterations := 8

	for i := 0; i < maxIterations; i++ {
		reqBody := geminiRequest{
			SystemInstruction: sysInst,
			Contents:          contents,
			Tools:             decls,
		}

		payload, err := json.Marshal(reqBody)
		if err != nil {
			return runID, "", err
		}

		url := fmt.Sprintf("https://generativelanguage.googleapis.com/v1beta/models/%s:generateContent?key=%s", a.Model, a.APIKey)
		req, err := http.NewRequest(http.MethodPost, url, bytes.NewBuffer(payload))
		if err != nil {
			return runID, "", err
		}
		req.Header.Set("Content-Type", "application/json")

		resp, err := a.Client.Do(req)
		if err != nil {
			return runID, "", err
		}
		bodyBytes, _ := io.ReadAll(resp.Body)
		resp.Body.Close()

		var gemResp geminiResponse
		if err := json.Unmarshal(bodyBytes, &gemResp); err != nil {
			return runID, "", fmt.Errorf("gagal parse respons Gemini: %w", err)
		}
		if gemResp.Error != nil {
			return runID, "", fmt.Errorf("Gemini API error: %s", gemResp.Error.Message)
		}
		if len(gemResp.Candidates) == 0 || len(gemResp.Candidates[0].Content.Parts) == 0 {
			return runID, "", fmt.Errorf("respons Gemini kosong")
		}

		modelParts := gemResp.Candidates[0].Content.Parts
		contents = append(contents, content{
			Role:  "model",
			Parts: modelParts,
		})

		var toolResponseParts []part
		hasFunctionCall := false

		for _, p := range modelParts {
			if p.FunctionCall != nil {
				hasFunctionCall = true
				fc := p.FunctionCall
				outJSON, toolErr := a.executeTool(runID, fc.Name, fc.Args)
				if toolErr != nil {
					toolResponseParts = append(toolResponseParts, part{
						FunctionResponse: &functionResponse{
							Name:     fc.Name,
							Response: map[string]any{"error": toolErr.Error()},
						},
					})
				} else {
					var parsed map[string]any
					if err := json.Unmarshal([]byte(outJSON), &parsed); err != nil {
						parsed = map[string]any{"data": outJSON}
					}
					toolResponseParts = append(toolResponseParts, part{
						FunctionResponse: &functionResponse{
							Name:     fc.Name,
							Response: parsed,
						},
					})
				}
			}
		}

		if hasFunctionCall {
			contents = append(contents, content{
				Role:  "user",
				Parts: toolResponseParts,
			})
			continue
		}

		var finalText string
		for _, p := range modelParts {
			if p.Text != "" {
				finalText += p.Text
			}
		}

		_ = a.Tools.WriteAgentLog(runID, "finish", "agent.Run", finalText)
		return runID, finalText, nil
	}

	return runID, "", fmt.Errorf("loop function calling mencapai batas maksimum (%d iterasi)", maxIterations)
}

func (a *StockAgent) executeTool(runID, name string, args map[string]any) (string, error) {
	switch name {
	case "list_low_stock_ingredients":
		return a.Tools.ListLowStockIngredients(runID)
	case "list_suppliers":
		return a.Tools.ListSuppliers(runID)
	case "create_purchase_order":
		ingID, ok1 := toInt(args["ingredient_id"])
		supID, ok2 := toInt(args["supplier_id"])
		qty, ok3 := toFloat(args["quantity"])
		reason, _ := args["reason"].(string)
		if !ok1 || !ok2 || !ok3 {
			return "", fmt.Errorf("argumen create_purchase_order tidak valid")
		}
		return a.Tools.CreatePurchaseOrder(runID, tools.CreatePOInput{
			IngredientID: ingID,
			SupplierID:   supID,
			Quantity:     qty,
			Reason:       reason,
		})
	default:
		return "", fmt.Errorf("tool tidak dikenal: %s", name)
	}
}

func toInt(v any) (int, bool) {
	switch n := v.(type) {
	case float64:
		return int(n), true
	case int:
		return n, true
	default:
		return 0, false
	}
}

func toFloat(v any) (float64, bool) {
	switch n := v.(type) {
	case float64:
		return n, true
	case int:
		return float64(n), true
	default:
		return 0, false
	}
}