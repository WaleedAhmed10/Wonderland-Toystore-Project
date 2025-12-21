const mysql = require('mysql2');
require('dotenv').config();

const db = mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME // 'wonderland_toystore'
});

db.connect(err => {
    if (err) { console.error(err); return; }

    const sql1 = "ALTER TABLE orders ADD COLUMN address TEXT";
    const sql2 = "ALTER TABLE orders ADD COLUMN status VARCHAR(50) DEFAULT 'Pending Approval'";

    db.query(sql1, (err) => {
        if (err) console.log("Address err:", err.message);
        else console.log("Address added!");

        db.query(sql2, (err) => {
            if (err) console.log("Status err:", err.message);
            else console.log("Status added!");
            db.end();
        });
    });
});
