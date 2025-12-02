const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcrypt');

const db = new sqlite3.Database('./basta.db');

async function initializeDatabase() {
    console.log('🔄 Initializing database...');
    
    db.serialize(async () => {
        // Create tables
        db.run(`CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL,
            school TEXT NOT NULL,
            city TEXT NOT NULL,
            class TEXT NOT NULL,
            student_id TEXT,
            profile_image TEXT,
            verification_status TEXT DEFAULT 'pending',
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )`);

        db.run(`CREATE TABLE IF NOT EXISTS books (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            author TEXT NOT NULL,
            subject TEXT NOT NULL,
            class TEXT NOT NULL,
            price INTEGER NOT NULL,
            condition TEXT NOT NULL,
            seller_id INTEGER NOT NULL,
            school TEXT NOT NULL,
            city TEXT NOT NULL,
            image_url TEXT,
            status TEXT DEFAULT 'available',
            is_active BOOLEAN DEFAULT 1,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (seller_id) REFERENCES users (id)
        )`);

        db.run(`CREATE TABLE IF NOT EXISTS chats (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            book_id INTEGER NOT NULL,
            buyer_id INTEGER NOT NULL,
            seller_id INTEGER NOT NULL,
            message TEXT NOT NULL,
            sender_id INTEGER NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (book_id) REFERENCES books (id)
        )`);

        // Check if data exists
        db.get('SELECT COUNT(*) as count FROM users', async (err, result) => {
            if (!err && result.count === 0) {
                console.log('📝 Seeding database with sample data...');
                
                const hashedPassword = await bcrypt.hash('password123', 10);
                
                // Insert sample users
                const users = [
                    ['Demo Student', 'demo@student.com', hashedPassword, 'Delhi Public School', 'Delhi', '12', 'DPS2025'],
                    ['Priya Sharma', 'priya@student.com', hashedPassword, 'St. Mary School', 'Mumbai', '12', 'SMS2025'],
                    ['Rahul Singh', 'rahul@student.com', hashedPassword, 'Modern School', 'Delhi', '11', 'MS2025']
                ];
                
                users.forEach((user, index) => {
                    db.run('INSERT INTO users (name, email, password, school, city, class, student_id) VALUES (?, ?, ?, ?, ?, ?, ?)', 
                        user, function(err) {
                            if (err) console.error('Error inserting user:', err);
                            else console.log(`✅ User ${index + 1} created with ID: ${this.lastID}`);
                        });
                });
                
                // Insert sample books after users
                setTimeout(() => {
                    const books = [
                        ['Mathematics Class 12', 'NCERT', 'engineering', '12', 300, 'Good', 1, 'Delhi Public School', 'Delhi'],
                        ['Physics Class 11', 'NCERT', 'engineering', '11', 250, 'Excellent', 1, 'Delhi Public School', 'Delhi'],
                        ['Chemistry Class 10', 'NCERT', 'medical', '10', 200, 'Good', 2, 'St. Mary School', 'Mumbai'],
                        ['Biology Class 12', 'NCERT', 'medical', '12', 280, 'Fair', 2, 'St. Mary School', 'Mumbai'],
                        ['History Class 9', 'NCERT', 'arts', '9', 150, 'Good', 3, 'Modern School', 'Delhi'],
                        ['Geography Class 8', 'NCERT', 'arts', '8', 120, 'Excellent', 3, 'Modern School', 'Delhi'],
                        ['English Class 7', 'NCERT', 'arts', '7', 100, 'Good', 1, 'Delhi Public School', 'Delhi'],
                        ['Science Class 6', 'NCERT', 'other', '6', 80, 'Fair', 2, 'St. Mary School', 'Mumbai'],
                        ['Organic Chemistry', 'Morrison Boyd', 'medical', '12', 0, 'Fair', 2, 'St. Mary School', 'Mumbai'],
                        ['Business Studies', 'CBSE', 'commerce', '11', 150, 'Excellent', 3, 'Modern School', 'Delhi']
                    ];
                    
                    books.forEach((book, index) => {
                        db.run('INSERT INTO books (title, author, subject, class, price, condition, seller_id, school, city) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', 
                            book, function(err) {
                                if (err) console.error('Error inserting book:', err);
                                else console.log(`📚 Book ${index + 1} created with ID: ${this.lastID}`);
                            });
                    });
                    
                    console.log('✅ Database initialization complete!');
                    process.exit(0);
                }, 500);
            } else {
                console.log('✅ Database already contains data');
                process.exit(0);
            }
        });
    });
}

initializeDatabase().catch(console.error);