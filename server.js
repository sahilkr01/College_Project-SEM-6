const express = require('express');
const cors = require('cors');
const mysql = require('mysql2/promise');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files for the frontend
app.use(express.static(path.join(__dirname, 'public')));

// Database initialization
let pool;
async function initDB() {
    try {
        // Connect without database to create it if not exists
        const connection = await mysql.createConnection({
            host: process.env.DB_HOST || 'localhost',
            user: process.env.DB_USER || 'root',
            password: process.env.DB_PASSWORD || ''
        });

        await connection.query(`CREATE DATABASE IF NOT EXISTS \`${process.env.DB_NAME || 'construction_db'}\``);
        await connection.end();

        // Create pool with DB selected
        pool = require('./db');

        // Create Tables
        const createTablesSql = `
            CREATE TABLE IF NOT EXISTS admin (
                id INT AUTO_INCREMENT PRIMARY KEY,
                username VARCHAR(50) NOT NULL UNIQUE,
                password VARCHAR(255) NOT NULL
            );
            CREATE TABLE IF NOT EXISTS projects (
                id INT AUTO_INCREMENT PRIMARY KEY,
                title VARCHAR(255) NOT NULL,
                description TEXT NOT NULL,
                image_url VARCHAR(255),
                status ENUM('Ongoing', 'Completed') DEFAULT 'Ongoing',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
            CREATE TABLE IF NOT EXISTS services (
                id INT AUTO_INCREMENT PRIMARY KEY,
                name VARCHAR(255) NOT NULL,
                description TEXT NOT NULL,
                icon VARCHAR(100),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
            CREATE TABLE IF NOT EXISTS inquiries (
                id INT AUTO_INCREMENT PRIMARY KEY,
                name VARCHAR(100) NOT NULL,
                email VARCHAR(100) NOT NULL,
                message TEXT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `;

        // Split by ; and run queries
        const queries = createTablesSql.split(';').filter(q => q.trim());
        for (let q of queries) {
            await pool.query(q);
        }

        // Insert default admin if none exists
        const [rows] = await pool.query('SELECT * FROM admin');
        if (rows.length === 0) {
            const hashedPassword = await bcrypt.hash('admin123', 10);
            await pool.query('INSERT INTO admin (username, password) VALUES (?, ?)', ['admin', hashedPassword]);
            console.log('Default admin created: admin / admin123');
        }

        console.log('Database initialized successfully.');
    } catch (err) {
        console.error('Database initialization failed:', err.message);
    }
}

initDB();

// Middleware for auth
const authenticateTarget = (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (authHeader) {
        const token = authHeader.split(' ')[1];
        jwt.verify(token, process.env.JWT_SECRET || 'super_secret_key_construction_123', (err, user) => {
            if (err) {
                return res.sendStatus(403);
            }
            req.user = user;
            next();
        });
    } else {
        res.sendStatus(401);
    }
};

// --- API ROUTES ---

// Admin Login
app.post('/api/admin/login', async (req, res) => {
    const { username, password } = req.body;
    try {
        const [rows] = await pool.query('SELECT * FROM admin WHERE username = ?', [username]);
        if (rows.length > 0) {
            const admin = rows[0];
            const match = await bcrypt.compare(password, admin.password);
            if (match) {
                const token = jwt.sign({ id: admin.id, username: admin.username }, process.env.JWT_SECRET || 'super_secret_key_construction_123', { expiresIn: '1d' });
                res.json({ success: true, token });
            } else {
                res.status(401).json({ success: false, message: 'Invalid credentials' });
            }
        } else {
            res.status(401).json({ success: false, message: 'Invalid credentials' });
        }
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Admin Check
app.get('/api/admin/check', authenticateTarget, (req, res) => {
    res.json({ success: true, user: req.user });
});

// Projects API
app.get('/api/projects', async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT * FROM projects ORDER BY created_at DESC');
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/projects', authenticateTarget, async (req, res) => {
    const { title, description, image_url, status } = req.body;
    try {
        const [result] = await pool.query('INSERT INTO projects (title, description, image_url, status) VALUES (?, ?, ?, ?)', [title, description, image_url, status || 'Ongoing']);
        res.json({ success: true, id: result.insertId });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.delete('/api/projects/:id', authenticateTarget, async (req, res) => {
    try {
        await pool.query('DELETE FROM projects WHERE id = ?', [req.params.id]);
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.put('/api/projects/:id', authenticateTarget, async (req, res) => {
    const { title, description, image_url, status } = req.body;
    try {
        await pool.query('UPDATE projects SET title=?, description=?, image_url=?, status=? WHERE id=?', [title, description, image_url, status, req.params.id]);
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Services API
app.get('/api/services', async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT * FROM services ORDER BY created_at DESC');
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/services', authenticateTarget, async (req, res) => {
    const { name, description, icon } = req.body;
    try {
        const [result] = await pool.query('INSERT INTO services (name, description, icon) VALUES (?, ?, ?)', [name, description, icon]);
        res.json({ success: true, id: result.insertId });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.delete('/api/services/:id', authenticateTarget, async (req, res) => {
    try {
        await pool.query('DELETE FROM services WHERE id = ?', [req.params.id]);
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Inquiries API
app.post('/api/inquiries', async (req, res) => {
    const { name, email, message } = req.body;
    try {
        await pool.query('INSERT INTO inquiries (name, email, message) VALUES (?, ?, ?)', [name, email, message]);
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/api/inquiries', authenticateTarget, async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT * FROM inquiries ORDER BY created_at DESC');
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
