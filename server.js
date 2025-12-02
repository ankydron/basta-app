require('dotenv').config();
const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const cors = require('cors');
const path = require('path');
const multer = require('multer');
const session = require('express-session');
const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;

const app = express();
const server = http.createServer(app);
const io = socketIo(server, { cors: { origin: "*" } });

// Configure Multer for local storage
const fs = require('fs');
const uploadsDir = path.join(__dirname, 'public/uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadsDir)
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + '-' + file.originalname)
  }
});

const upload = multer({ storage: storage });

// SQLite Database
const db = new sqlite3.Database('./basta.db');

// Google OAuth Strategy - Only initialize if credentials are provided
if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
  passport.use(new GoogleStrategy({
    clientID: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    callbackURL: "/auth/google/callback"
  }, async (accessToken, refreshToken, profile, done) => {
    try {
      // Check if user exists
      db.get('SELECT * FROM users WHERE email = ?', [profile.emails[0].value], (err, user) => {
        if (user) {
          return done(null, user);
        } else {
          // Create new user
          db.run(
            'INSERT INTO users (name, email, password, school, city, class, student_id) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [profile.displayName, profile.emails[0].value, 'google-oauth', 'Not specified', 'Not specified', 'Not specified', profile.id],
            function (err) {
              if (err) return done(err);
              db.get('SELECT * FROM users WHERE id = ?', [this.lastID], (err, newUser) => {
                return done(null, newUser);
              });
            }
          );
        }
      });
    } catch (error) {
      return done(error);
    }
  }));
  console.log('✅ Google OAuth enabled');
} else {
  console.log('⚠️  Google OAuth disabled (credentials not provided)');
}

passport.serializeUser((user, done) => {
  done(null, user.id);
});

passport.deserializeUser((id, done) => {
  db.get('SELECT * FROM users WHERE id = ?', [id], (err, user) => {
    done(err, user);
  });
});

// Initialize tables and seed data
db.serialize(() => {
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

  // Seed sample data if tables are empty
  db.get('SELECT COUNT(*) as count FROM users', (err, result) => {
    if (!err && result.count === 0) {
      console.log('Seeding database with sample data...');

      // Insert sample users
      const users = [
        ['Demo Student', 'demo@student.com', '$2b$10$hash', 'Delhi Public School', 'Delhi', '12', 'DPS2025'],
        ['Priya Sharma', 'priya@student.com', '$2b$10$hash', 'St. Mary School', 'Mumbai', '12', 'SMS2025'],
        ['Rahul Singh', 'rahul@student.com', '$2b$10$hash', 'Modern School', 'Delhi', '11', 'MS2025']
      ];

      users.forEach(user => {
        db.run('INSERT INTO users (name, email, password, school, city, class, student_id) VALUES (?, ?, ?, ?, ?, ?, ?)', user);
      });

      // Insert sample books
      setTimeout(() => {
        const books = [
          ['Mathematics Class 12', 'NCERT', 'engineering', '12', 300, 'Good', 1, 'Delhi Public School', 'Delhi'],
          ['Organic Chemistry', 'Morrison Boyd', 'medical', '12', 0, 'Fair', 2, 'St. Mary School', 'Mumbai'],
          ['Business Studies', 'CBSE', 'commerce', '11', 150, 'Excellent', 3, 'Modern School', 'Delhi']
        ];

        books.forEach(book => {
          db.run('INSERT INTO books (title, author, subject, class, price, condition, seller_id, school, city) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', book);
        });

        console.log('✅ Sample data seeded successfully');
      }, 100);
    }
  });
});

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.static('public'));

// Profile page route
app.get('/profile', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'profile.html'));
});
app.use(session({
  secret: process.env.SESSION_SECRET || 'fallback-secret',
  resave: false,
  saveUninitialized: false
}));
app.use(passport.initialize());
app.use(passport.session());

// Security headers
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  next();
});

// Register
app.post('/api/register', async (req, res) => {
  try {
    const { name, email, password, school, city, class: className, studentId } = req.body;
    const hashedPassword = await bcrypt.hash(password, 10);

    db.run(
      'INSERT INTO users (name, email, password, school, city, class, student_id) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [name, email, hashedPassword, school, city, className, studentId],
      function (err) {
        if (err) return res.status(400).json({ error: 'Registration failed' });
        res.json({ message: 'Registration successful', userId: this.lastID });
      }
    );
  } catch (error) {
    console.error(error);
    res.status(400).json({ error: 'Registration failed' });
  }
});

// Google OAuth routes
app.get('/auth/google',
  passport.authenticate('google', { scope: ['profile', 'email'] })
);

app.get('/auth/google/callback',
  passport.authenticate('google', { failureRedirect: '/' }),
  (req, res) => {
    const token = jwt.sign({ userId: req.user.id }, process.env.JWT_SECRET || 'fallback_secret');
    res.redirect(`/?token=${token}&user=${encodeURIComponent(JSON.stringify({
      id: req.user.id,
      name: req.user.name,
      school: req.user.school,
      city: req.user.city
    }))}`);
  }
);

// Login
app.post('/api/login', (req, res) => {
  const { email, password } = req.body;

  db.get('SELECT * FROM users WHERE email = ?', [email], async (err, user) => {
    if (err || !user) return res.status(400).json({ error: 'Invalid credentials' });

    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) return res.status(400).json({ error: 'Invalid credentials' });

    const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET || 'fallback_secret');
    res.json({ token, user: { id: user.id, name: user.name, school: user.school, city: user.city } });
  });
});

// Get user profile
app.get('/api/users/:id', (req, res) => {
  const userId = req.params.id;

  db.get('SELECT id, name, email, school, city, class, student_id, verification_status, created_at FROM users WHERE id = ?', [userId], (err, user) => {
    if (err) {
      console.error('Database error:', err);
      return res.status(500).json({ error: 'Failed to fetch profile' });
    }
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json(user);
  });
});

// Update user profile
app.put('/api/users/:id', (req, res) => {
  const userId = req.params.id;
  const { name, email, school, city, class: className, studentId } = req.body;

  db.run(
    'UPDATE users SET name = ?, email = ?, school = ?, city = ?, class = ?, student_id = ? WHERE id = ?',
    [name, email, school, city, className, studentId, userId],
    function (err) {
      if (err) return res.status(500).json({ error: 'Failed to update profile' });
      res.json({ message: 'Profile updated successfully' });
    }
  );
});

// Upload profile image
app.post('/api/users/:id/avatar', upload.single('profileImage'), (req, res) => {
  const userId = req.params.id;
  const imageUrl = req.file ? `/uploads/${req.file.filename}` : null;

  db.run(
    'UPDATE users SET profile_image = ? WHERE id = ?',
    [imageUrl, userId],
    function (err) {
      if (err) return res.status(500).json({ error: 'Failed to update profile image' });
      res.json({ message: 'Profile image updated successfully', imageUrl });
    }
  );
});

// Get books with search and filters
app.get('/api/books', (req, res) => {
  const { school, city, q, seller_id, subject } = req.query;

  let query = `
    SELECT b.*, u.name as seller_name, u.school as seller_school,
    CASE 
      WHEN ? IS NOT NULL THEN (
        CASE 
          WHEN LOWER(b.title) LIKE LOWER(?) THEN 3
          WHEN LOWER(b.author) LIKE LOWER(?) THEN 2
          WHEN LOWER(b.subject) LIKE LOWER(?) THEN 1
          ELSE 0
        END
      ) ELSE 0
    END as relevance_score
    FROM books b 
    JOIN users u ON b.seller_id = u.id 
    WHERE b.is_active = 1
  `;

  const params = [q, q ? `%${q}%` : null, q ? `%${q}%` : null, q ? `%${q}%` : null];

  if (q) {
    const searchTerm = `%${q}%`;
    query += ` AND (LOWER(b.title) LIKE LOWER(?) OR LOWER(b.author) LIKE LOWER(?) OR LOWER(b.subject) LIKE LOWER(?) OR LOWER(b.class) LIKE LOWER(?))`;
    params.push(searchTerm, searchTerm, searchTerm, searchTerm);
  }

  if (seller_id) {
    query += ` AND b.seller_id = ?`;
    params.push(seller_id);
  }

  if (subject === 'ncert') {
    query += ` AND (LOWER(b.author) LIKE '%ncert%' OR LOWER(b.title) LIKE '%ncert%') AND b.class IN ('6', '7', '8', '9', '10', '11', '12')`;
  } else if (subject) {
    query += ` AND LOWER(b.subject) = LOWER(?)`;
    params.push(subject);
  }

  if (school) {
    query += ` AND (b.school = ? OR b.city = ?)`;
    params.push(school, city);
  }

  // Smart ordering: relevance first, then campus priority, then newest
  if (q) {
    query += ` ORDER BY relevance_score DESC, CASE WHEN b.school = ? THEN 0 ELSE 1 END, b.created_at DESC`;
    params.push(school || '');
  } else if (school) {
    query += ` ORDER BY CASE WHEN b.school = ? THEN 0 ELSE 1 END, b.created_at DESC`;
    params.push(school);
  } else {
    query += ` ORDER BY b.created_at DESC`;
  }

  db.all(query, params, (err, books) => {
    if (err) {
      console.error('Database error:', err);
      return res.status(500).json({ error: 'Database error' });
    }

    const transformedBooks = books.map(book => ({
      _id: book.id,
      title: book.title,
      author: book.author,
      subject: book.subject,
      class: book.class,
      price: book.price,
      condition: book.condition,
      school: book.school,
      city: book.city,
      imageUrl: book.image_url,
      status: book.status,
      sellerId: book.seller_id,
      sellerName: book.seller_name,
      sellerSchool: book.seller_school,
      relevanceScore: book.relevance_score || 0
    }));

    res.json(transformedBooks);
  });
});

// Add book with image upload
app.post('/api/books', upload.single('image'), (req, res) => {
  console.log('Book creation request:', req.body);
  console.log('File uploaded:', req.file);

  const { title, author, subject, class: className, price, condition, sellerId, school, city } = req.body;

  // Validate required fields
  if (!title || !author || !sellerId) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  const imageUrl = req.file ? `/uploads/${req.file.filename}` : null;

  db.run(
    'INSERT INTO books (title, author, subject, class, price, condition, seller_id, school, city, image_url) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [title, author, subject || 'other', className || 'N/A', parseInt(price) || 0, condition || 'Good', sellerId, school || 'Unknown', city || 'Unknown', imageUrl],
    function (err) {
      if (err) {
        console.error('Database error:', err);
        return res.status(400).json({ error: 'Failed to add book: ' + err.message });
      }

      const bookId = this.lastID;
      console.log('Book created with ID:', bookId);

      // Get seller info and broadcast new book to all users
      db.get('SELECT name, school FROM users WHERE id = ?', [sellerId], (err, seller) => {
        if (!err && seller) {
          const newBook = {
            _id: bookId,
            title,
            author,
            subject: subject || 'other',
            class: className || 'N/A',
            price: parseInt(price) || 0,
            condition: condition || 'Good',
            school: school || seller.school,
            city: city || 'Unknown',
            imageUrl,
            status: 'available',
            sellerId,
            sellerName: seller.name,
            sellerSchool: seller.school
          };

          // Broadcast to all connected users
          io.emit('new-book-added', newBook);
        }
      });

      res.json({ message: 'Book added successfully', bookId, imageUrl });
    }
  );
});

// Delete book
app.delete('/api/books/:id', (req, res) => {
  const bookId = req.params.id;

  db.run('DELETE FROM books WHERE id = ?', [bookId], function (err) {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: 'Failed to delete book' });
    }
    res.json({ message: 'Book deleted successfully' });
  });
});

// Update book details
app.put('/api/books/:id', (req, res) => {
  const bookId = req.params.id;
  const { title, author, price, condition, subject, class: className } = req.body;

  db.run(
    'UPDATE books SET title = ?, author = ?, price = ?, condition = ?, subject = ?, class = ? WHERE id = ?',
    [title, author, price, condition, subject, className, bookId],
    function (err) {
      if (err) {
        console.error(err);
        return res.status(500).json({ error: 'Failed to update book' });
      }
      res.json({ message: 'Book updated successfully' });
    }
  );
});

// Update book status
app.put('/api/books/:id/status', (req, res) => {
  const bookId = req.params.id;
  const { status } = req.body;

  db.run('UPDATE books SET status = ? WHERE id = ?', [status, bookId], function (err) {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: 'Failed to update status' });
    }
    res.json({ message: 'Status updated successfully' });
  });
});

// Get chat history
app.get('/api/chats/:bookId', (req, res) => {
  const bookId = req.params.bookId;

  db.all('SELECT * FROM chats WHERE book_id = ? ORDER BY created_at ASC', [bookId], (err, rows) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: 'Failed to fetch chat history' });
    }
    res.json(rows);
  });
});

// Real-time chat
io.on('connection', (socket) => {
  socket.on('join-chat', (bookId) => {
    socket.join(`book-${bookId}`);
  });

  socket.on('send-message', (data) => {
    const { bookId, message, senderId, buyerId, sellerId } = data;

    db.run(
      'INSERT INTO chats (book_id, buyer_id, seller_id, message, sender_id) VALUES (?, ?, ?, ?, ?)',
      [bookId, buyerId || senderId, sellerId || senderId, message, senderId],
      function (err) {
        if (!err) {
          io.to(`book-${bookId}`).emit('new-message', {
            id: this.lastID,
            message,
            senderId,
            timestamp: new Date()
          });
        } else {
          console.error('Chat error:', err);
        }
      }
    );
  });
});

const PORT = process.env.PORT || 3002;
server.listen(PORT, () => {
  console.log(`🚀 Basta server running on http://localhost:${PORT}`);
  console.log(`📚 Open your browser and visit: http://localhost:${PORT}`);
  console.log(`\n✨ Features Ready:`);
  console.log(`   🏫 Campus Match Algorithm`);
  console.log(`   📚 Book Listings & Search`);
  console.log(`   🔐 User Authentication`);
  console.log(`   💬 Real-time Chat Foundation`);
});