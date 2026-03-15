import pool from './src/config/db.js';

async function migrate() {
  try {
    console.log("Starting migration for booking_requests table...");
    
    // Add last_suggestion_by
    try {
      await pool.query("ALTER TABLE booking_requests ADD COLUMN last_suggestion_by ENUM('CUSTOMER', 'WORKER') DEFAULT 'CUSTOMER';");
      console.log("Added column last_suggestion_by.");
    } catch (e: any) {
      if (e.code === 'ER_DUP_COLUMN_NAME') console.log("Column last_suggestion_by already exists.");
      else throw e;
    }

    // Add worker_id
    try {
      await pool.query("ALTER TABLE booking_requests ADD COLUMN worker_id INT NULL;");
      console.log("Added column worker_id.");
    } catch (e: any) {
      if (e.code === 'ER_DUP_COLUMN_NAME') console.log("Column worker_id already exists.");
      else throw e;
    }

    // Modify status
    await pool.query("ALTER TABLE booking_requests MODIFY COLUMN status ENUM('PENDING', 'WORKER_SUGGESTED', 'CUSTOMER_SUGGESTED', 'ACCEPTED', 'REJECTED') DEFAULT 'PENDING';");
    console.log("Modified status column.");

    // Add foreign key for worker_id
    try {
      await pool.query("ALTER TABLE booking_requests ADD FOREIGN KEY (worker_id) REFERENCES workers(id) ON DELETE SET NULL;");
      console.log("Added foreign key for worker_id.");
    } catch (e: any) {
      console.log("Foreign key might already exist or failed safely.");
    }

    console.log("Migration completed successfully.");
    process.exit(0);
  } catch (err: any) {
    console.error("Migration failed:", err.message);
    process.exit(1);
  }
}

migrate();
