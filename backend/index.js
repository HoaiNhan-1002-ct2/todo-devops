require("dotenv").config();
const express = require("express");
const mysql = require("mysql2");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

const db = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  port: process.env.DB_PORT,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// retry connect
function connectDB() {
  db.getConnection((err, connection) => {
    if (err) {
      console.log("❌ DB lỗi, thử lại sau 3s...");
      setTimeout(connectDB, 3000);
    } else {
      console.log("✅ DB connected");
      connection.release();
      initDB(); // 🔥 THÊM DÒNG NÀY
    }
  });
}
connectDB();

// tạo table nếu chưa có
function initDB() {
  db.query(`
    CREATE TABLE IF NOT EXISTS tasks (
      id INT AUTO_INCREMENT PRIMARY KEY,
      title VARCHAR(255)
    )
  `, (err) => {
    if (err) {
      console.log("⏳ DB chưa sẵn sàng, retry tạo table...");
      setTimeout(initDB, 3000);
    } else {
      console.log("✅ Table ready");
    }
  });
}

// routes
app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

app.get("/tasks", (req, res) => {
  db.query("SELECT * FROM tasks", (err, data) => {
    if (err) return res.send(err);
    res.json(data);
  });
});

app.post("/tasks", (req, res) => {
  const { title } = req.body;
  db.query("INSERT INTO tasks (title) VALUES (?)", [title], () => {
    res.json({ message: "added" });
  });
});

app.listen(process.env.PORT, () => {
  console.log("🚀 Server running");
});