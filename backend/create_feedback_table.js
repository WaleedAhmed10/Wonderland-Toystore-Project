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
        CREATE TABLE If NOT EXISTS feedbacks (
            id INT AUTO_INCREMENT PRIMARY KEY,
            user_email VARCHAR(255) NOT NULL,
            rating INT NOT NULL,
            comment TEXT,
            reply TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    `;

    db.query(sql, (err) => {
        if (err) console.error("Error creating table:", err.message);
        else console.log("Feedbacks table created successfully!");
        db.end();
    });
});
