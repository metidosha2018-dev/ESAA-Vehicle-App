const express = require('express');
const mysql = require('mysql');
const cors = require('cors'); // Frontend fi Backend wal argisiisuuf
const app = express();

app.use(cors());
app.use(express.json()); // Kuni murteessaa dha!

const db = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: '', 
  database: 'esaacar_db' // Fakkii kee irratti maqaan isaa kana
});

app.post('/api/register', (req, res) => {
  // Maqaan as irratti jiru (req.body.xxxx) maqaa 'name' attribute 
  // kan Frontend kee irratti jiru waliin tokko ta'uu qaba.
  const { fullName, username, email, phone, password, department, region, role } = req.body;

  const sql = "INSERT INTO users (name, username, email, phone, password, department, region, role) VALUES (?, ?, ?, ?, ?, ?, ?, ?)";
  
  db.query(sql, [fullName, username, email, phone, password, department, region, role], (err, result) => {
    if (err) {
      console.error("Error Detail:", err);
      return res.status(500).json({ error: err.message });
    }
    res.status(200).json({ message: "User registered successfully!" });
  });
});

app.listen(3007, () => console.log("Server running on port 3007"));