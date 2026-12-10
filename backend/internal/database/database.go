package database

import (
	"database/sql"
	"log"
)

func Migrate(db *sql.DB) error {
	query := `
	CREATE TABLE IF NOT EXISTS suppliers (
		id INT AUTO_INCREMENT PRIMARY KEY,
		name VARCHAR(100) NOT NULL,
		contact VARCHAR(100) NOT NULL,
		lead_days INT DEFAULT 2,
		created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
	);

	CREATE TABLE IF NOT EXISTS ingredients (
		id INT AUTO_INCREMENT PRIMARY KEY,
		name VARCHAR(100) NOT NULL,
		unit VARCHAR(20) NOT NULL,
		current_stock DOUBLE NOT NULL,
		min_stock DOUBLE NOT NULL,
		unit_price DOUBLE NOT NULL,
		supplier_id INT NOT NULL,
		updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
		FOREIGN KEY (supplier_id) REFERENCES suppliers(id)
	);

	CREATE TABLE IF NOT EXISTS purchase_orders (
		id INT AUTO_INCREMENT PRIMARY KEY,
		po_number VARCHAR(50) NOT NULL UNIQUE,
		ingredient_id INT NOT NULL,
		supplier_id INT NOT NULL,
		quantity DOUBLE NOT NULL,
		total_price DOUBLE NOT NULL,
		status VARCHAR(30) DEFAULT 'PENDING_APPROVAL',
		reason TEXT,
		created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
		FOREIGN KEY (ingredient_id) REFERENCES ingredients(id),
		FOREIGN KEY (supplier_id) REFERENCES suppliers(id)
	);

	CREATE TABLE IF NOT EXISTS agent_logs (
		id INT AUTO_INCREMENT PRIMARY KEY,
		run_id VARCHAR(50) NOT NULL,
		step VARCHAR(50) NOT NULL,
		tool_name VARCHAR(100),
		detail TEXT,
		created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
	);`

	if _, err := db.Exec(query); err != nil {
		return err
	}
	log.Println("Migrasi tabel berhasil!")
	return nil
}

func Seed(db *sql.DB) error {
	var count int
	if err := db.QueryRow("SELECT COUNT(*) FROM suppliers").Scan(&count); err != nil {
		return err
	}
	if count > 0 {
		log.Println("Data dummy sudah ada, melewati proses seeding.")
		return nil
	}

	seedQuery := `
	INSERT INTO suppliers (id, name, contact, lead_days) VALUES
		(1, 'PT Bogasari Makmur', 'order@bogasari-demo.co.id', 2),
		(2, 'CV Dairy Nusantara', 'sales@dairynusantara.id', 1),
		(3, 'UD Manis Jaya', '0812-3456-7890', 3);

	INSERT INTO ingredients (name, unit, current_stock, min_stock, unit_price, supplier_id) VALUES
		('Tepung Terigu Protein Tinggi', 'kg', 8, 25, 14000, 1),
		('Mentega Tawar (Unsalted Butter)', 'kg', 3, 10, 85000, 2),
		('Gula Pasir Halus', 'kg', 40, 20, 16500, 3),
		('Susu UHT Full Cream', 'liter', 5, 15, 18000, 2);`

	if _, err := db.Exec(seedQuery); err != nil {
		return err
	}
	log.Println("Seeding data dummy berhasil!")
	return nil
}