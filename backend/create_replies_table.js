const mysql = require('mysql2');
require('dotenv').config();

const db = mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME
});

db.connect(err => {
    if (err) { console.error(err); return; }

    const sql = `
        CREATE TABLE IF NOT EXISTS feedback_replies (
            id INT AUTO_INCREMENT PRIMARY KEY,
            feedback_id INT NOT NULL,
            user_email VARCHAR(255) NOT NULL,
            role VARCHAR(50) NOT NULL,
            message TEXT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (feedback_id) REFERENCES feedbacks(id) ON DELETE CASCADE
        )
    `;

    db.query(sql, (err) => {
        if (err) console.error("Error creating table:", err.message);
        else console.log("Feedback Replies table created successfully!");
        db.end();
    });
});
