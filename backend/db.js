// db.js - the MySQL connection (XAMPP defaults: user root, empty password)
const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'lavo_restaurant',
  waitForConnections: true,
  connectionLimit: 10,
  dateStrings: true,     // DATE and TIME columns come back as plain text ('2026-12-20', '20:00:00')
  decimalNumbers: true,  // price comes back as a number, not text
});

module.exports = pool;
