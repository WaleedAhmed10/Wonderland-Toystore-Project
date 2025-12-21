const mysql = require('mysql2');
require('dotenv').config();

const db = mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || 'password',
    database: process.env.DB_NAME || 'wonderland'
});

db.connect(err => {
    if (err) { console.error(err); return; }
    db.query('DESCRIBE orders', (err, results) => {
        if (err) console.error(err);
        else console.log(results);
        db.end();
    });
});
