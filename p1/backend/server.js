const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const app = express();
app.use(cors());
app.use(express.json());

const JWT_SECRET = "your_jwt_secret_key"; // Use env var in production

const db = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: 'Parth@001',           // put your MySQL password here
  database: 'student_exam'// put your DB name here
});

// Middleware to verify JWT token
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  if (!authHeader) return res.sendStatus(401);

  const token = authHeader.split(' ')[1];
  if (!token) return res.sendStatus(401);

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.sendStatus(403);
    req.user = user; // You can access in routes if needed
    next();
  });
}

// Register route
app.post('/api/register', async (req, res) => {
  const { username, email, password } = req.body;
  if (!username || !email || !password)
    return res.status(400).json({ error: "All fields are required" });

  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    const sql = 'INSERT INTO login (username, email, password) VALUES (?, ?, ?)';
    db.query(sql, [username, email, hashedPassword], (err) => {
      if (err) {
        if (err.code === 'ER_DUP_ENTRY') {
          return res.status(400).json({ error: 'Username or Email already exists' });
        }
        return res.status(500).json({ error: err.message });
      }
      res.json({ message: 'Registration successful' });
    });
  } catch (err) {
    res.status(500).json({ error: "Internal server error" });
  }
});

// Login route
app.post('/api/login', (req, res) => {
  const { username, password } = req.body;
  if (!username || !password)
    return res.status(400).json({ error: "All fields are required" });

  const sql = 'SELECT * FROM login WHERE username = ?';
  db.query(sql, [username], async (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    if (results.length === 0) return res.status(401).json({ error: "Invalid credentials" });

    const user = results[0];
    const valid = await bcrypt.compare(password, user.password);
    if (!valid) return res.status(401).json({ error: "Invalid credentials" });

    const token = jwt.sign({ id: user.id, username: user.username }, JWT_SECRET, { expiresIn: '2h' });
    res.json({ token });
  });
});

// Get courses (for frontend dropdown) - optional public
app.get('/api/courses', (req, res) => {
  db.query("SELECT * FROM courses", (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(results);
  });
});

// Get all students (protected)
app.get('/api/students', authenticateToken, (req, res) => {
  const sql = `
    SELECT s.id, s.name, s.dob, s.mobileNo, s.email, s.course_id, c.name AS course_name
    FROM student s
    JOIN courses c ON s.course_id = c.id
  `;
  db.query(sql, (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(results);
  });
});

// Create new student (protected)
app.post('/api/students', authenticateToken, (req, res) => {
  const { name, dob, mobileNo, email, course_id } = req.body;
  if (!name || !dob || !mobileNo || !email || !course_id)
    return res.status(400).json({ error: "All fields are required" });

  const sql = "INSERT INTO student (name, dob, mobileNo, email, course_id) VALUES (?, ?, ?, ?, ?)";
  db.query(sql, [name, dob, mobileNo, email, course_id], (err, result) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: "Student created", id: result.insertId });
  });
});

// Update student (protected)
app.put('/api/students/:id', authenticateToken, (req, res) => {
  const { name, dob, mobileNo, email, course_id } = req.body;
  const { id } = req.params;
  if (!name || !dob || !mobileNo || !email || !course_id)
    return res.status(400).json({ error: "All fields are required" });

  const sql = "UPDATE student SET name=?, dob=?, mobileNo=?, email=?, course_id=? WHERE id=?";
  db.query(sql, [name, dob, mobileNo, email, course_id, id], (err) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: "Student updated" });
  });
});

// Delete student (protected)
app.delete('/api/students/:id', authenticateToken, (req, res) => {
  const sql = 'DELETE FROM student WHERE id = ?';
  db.query(sql, [req.params.id], (err) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: "Student deleted" });
  });
});

app.listen(5000, () => {
  console.log("Backend server running on port 5000");
});
