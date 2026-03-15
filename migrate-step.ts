import pool from './src/config/db.js';

async function migrate() {
  try {
    await pool.query("ALTER TABLE salons ADD COLUMN last_onboarding_step INT DEFAULT 0;");
    console.log("Successfully added last_onboarding_step column to salons table.");
    process.exit(0);
  } catch (err: any) {
    if (err.code === 'ER_DUP_COLUMN_NAME') {
      console.log("Column last_onboarding_step already exists.");
      process.exit(0);
    } else {
      console.error("Error updating database:", err.message);
      process.exit(1);
    }
  }
}

migrate();
