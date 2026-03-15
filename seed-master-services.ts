import pool from './src/config/db.js';

const gensServices = [
    "Cut and Hair Care", "Shampoo & Conditioning", "Head Massage", "Beard Styling",
    "Hair/Beard Colouring", "Hair Colour(Ammonia & Ammonia Free)", "Hi - Lites", "Beard Colour",
    "Straightening", "Smoothening", "Rebonding", "Perming", "Hair Spa", "Advanced Moisturising",
    "Scalp Treatments", "Colour Protection", "Clean Ups", "Facials", "Organic Treatments",
    "Manicure", "Pedicure", "Beard Trim", "Shave", "Luxury Shave & Beard Spa"
];

const ladiesServices = [
    "Hair Styling", "Hair Cut", "Ironing", "Global Colouring", "Blow Dry", "Root Touch Up",
    "Shampoo & Conditioning", "Head Massage", "Roller Setting", "Oiling", "Make Up",
    "Party Make Up", "Engagement Make Up", "Bridal & Reception Make Up", "Base Make Up",
    "Eye Make Up", "Hair Texture", "Rebonding", "Perming", "Keratin", "Colour Protection",
    "Smoothening", "Hair Treatments", "Spa Treatments", "Volumizing", "Advanced Hair Moisturising",
    "Scalp Treatments", "Ladies Facial Service, Looks Salon", "Bleach", "Luxury Facials/Rituals",
    "Clean Ups", "Body Polishing/Rejuvenation", "Threading", "Manicure", "Spa Pedicure",
    "Pedicure", "Waxing", "Spa Manicure", "Nail Care", "Nail Art", "Nail Filling"
];

async function seed() {
    try {
        console.log("Starting master services migration and seeding...");

        // 1. Create table if not exists
        await pool.query(`
            CREATE TABLE IF NOT EXISTS master_services (
                id INT AUTO_INCREMENT PRIMARY KEY,
                name VARCHAR(255) NOT NULL,
                gender ENUM('MALE', 'FEMALE', 'UNISEX') NOT NULL,
                default_duration INT DEFAULT 30,
                default_price DECIMAL(10, 2) DEFAULT 0.00,
                description TEXT,
                category VARCHAR(100),
                image_url VARCHAR(255),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);

        // 2. Add columns to services if they don't exist
        const [columns]: any = await pool.query("SHOW COLUMNS FROM services");
        const columnNames = columns.map((c: any) => c.Field);

        if (!columnNames.includes('master_service_id')) {
            await pool.query("ALTER TABLE services ADD COLUMN master_service_id INT NULL");
            await pool.query("ALTER TABLE services ADD FOREIGN KEY (master_service_id) REFERENCES master_services(id) ON DELETE SET NULL");
            console.log("Added master_service_id to services table.");
        }

        if (!columnNames.includes('image_url')) {
            await pool.query("ALTER TABLE services ADD COLUMN image_url VARCHAR(255) NULL");
            console.log("Added image_url to services table.");
        }

        // 3. Clear existing master services to avoid duplicates during development seeding
        // Alternatively, use INSERT IGNORE or check existence. 
        // For simplicity in this task, we'll check existence by name and gender.

        console.log("Seeding Gens services...");
        for (const name of gensServices) {
            const [existing]: any = await pool.query("SELECT id FROM master_services WHERE name = ? AND gender = 'MALE'", [name]);
            if (existing.length === 0) {
                await pool.query(
                    "INSERT INTO master_services (name, gender, category) VALUES (?, 'MALE', ?)",
                    [name, "Hair & Grooming"]
                );
            }
        }

        console.log("Seeding Ladies services...");
        for (const name of ladiesServices) {
            const [existing]: any = await pool.query("SELECT id FROM master_services WHERE name = ? AND gender = 'FEMALE'", [name]);
            if (existing.length === 0) {
                await pool.query(
                    "INSERT INTO master_services (name, gender, category) VALUES (?, 'FEMALE', ?)",
                    [name, "Beauty & Styling"]
                );
            }
        }

        console.log("Master services seeded successfully.");
        process.exit(0);
    } catch (err: any) {
        console.error("Migration/Seeding failed:", err.message);
        process.exit(1);
    }
}

seed();
