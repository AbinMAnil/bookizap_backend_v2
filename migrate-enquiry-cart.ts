import pool from './src/config/db.js';

async function migrate() {
  try {
    console.log("Starting migration: adding cart_id and total_price to booking_requests...");
    
    // Add cart_id
    try {
      await pool.query("ALTER TABLE booking_requests ADD COLUMN cart_id INT AFTER salon_id;");
      console.log("Added column cart_id.");
    } catch (e: any) {
      if (e.code === 'ER_DUP_COLUMN_NAME') console.log("Column cart_id already exists.");
      else throw e;
    }

    // Add total_price
    try {
      await pool.query("ALTER TABLE booking_requests ADD COLUMN total_price DECIMAL(10, 2) DEFAULT 0.00 AFTER requested_time;");
      console.log("Added column total_price.");
    } catch (e: any) {
      if (e.code === 'ER_DUP_COLUMN_NAME') console.log("Column total_price already exists.");
      else throw e;
    }

    // Add foreign key for cart_id
    try {
      await pool.query("ALTER TABLE booking_requests ADD CONSTRAINT fk_br_cart FOREIGN KEY (cart_id) REFERENCES carts(id) ON DELETE SET NULL;");
      console.log("Added foreign key for cart_id.");
    } catch (e: any) {
      console.log("Foreign key fk_br_cart might already exist or failed safely.");
    }

    console.log("Migration completed successfully.");
    process.exit(0);
  } catch (err: any) {
    console.error("Migration failed:", err.message);
    process.exit(1);
  }
}

migrate();
