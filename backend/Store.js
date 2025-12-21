const db = require('./db');
const Toy = require('./Toy');

class Store {
    static addToy(toy, callback) {
        const sql = `INSERT INTO toys (name, price, quantity, category, attributes, image_url) VALUES (?, ?, ?, ?, ?, ?)`;
        db.query(sql, [toy.name, toy.price, toy.quantity, toy.category, toy.attributes, toy.image_url], callback);
    }

    static createUser(user, callback) {
        const sql = `INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)`;
        db.query(sql, [user.name, user.email, user.password, user.role || 'customer'], callback);
    }

    static findUserByEmail(email, callback) {
        const sql = `SELECT * FROM users WHERE email = ?`;
        db.query(sql, [email], (err, results) => {
            if (err) return callback(err);
            callback(null, results && results.length > 0 ? results[0] : null);
        });
    }

    static getToys(callback) {
        const sql = `
            SELECT t.*, 
                   IFNULL(AVG(f.rating), 0) as avg_rating, 
                   COUNT(f.id) as review_count 
            FROM toys t 
            LEFT JOIN feedbacks f ON t.id = f.toy_id 
            GROUP BY t.id
        `;
        db.query(sql, callback);
    }

    static createOrder(order, callback) {
        const items = order.items;
        const itemIds = items.map(i => i.id);
        if (itemIds.length === 0) return callback(new Error("No items"), null);
        const sqlCheck = `SELECT id, quantity FROM toys WHERE id IN (?)`;
        db.query(sqlCheck, [itemIds], (err, dbItems) => {
            if (err) return callback(err);
            const stockMap = {};
            dbItems.forEach(t => stockMap[t.id] = t.quantity);
            for (let item of items) {
                if (!stockMap[item.id] || stockMap[item.id] < item.quantity) {
                    return callback(new Error(`Not enough stock for ${item.name}. Available: ${stockMap[item.id] || 0}`));
                }
            }
            const sqlOrder = `INSERT INTO orders (items, total_amount, user_email, address, status) VALUES (?, ?, ?, ?, ?)`;
            const itemsJson = JSON.stringify(order.items);
            db.query(sqlOrder, [itemsJson, order.total, order.user_email, order.address, 'Pending Approval'], (err, result) => {
                if (err) return callback(err);
                const orderId = result.insertId;
                let completed = 0;
                items.forEach(item => {
                    db.query(`UPDATE toys SET quantity = quantity - ? WHERE id = ?`, [item.quantity, item.id], (err) => {
                        if (err) console.error("Stock update failed for item", item.id);
                        completed++;
                        if (completed === items.length) { callback(null, { insertId: orderId }); }
                    });
                });
            });
        });
    }

    static updateToy(id, data, callback) {
        const sql = `UPDATE toys SET price = ?, quantity = ? WHERE id = ?`;
        db.query(sql, [data.price, data.quantity, id], callback);
    }

    static updateOrderStatus(id, status, callback) {
        const sql = `UPDATE orders SET status = ? WHERE id = ?`;
        db.query(sql, [status, id], callback);
    }

    static getAllOrders(callback) {
        const sql = `SELECT * FROM orders ORDER BY created_at DESC`;
        db.query(sql, callback);
    }

    static addFeedback(feedback, callback) {
        const sql = `INSERT INTO feedbacks (user_email, rating, comment, toy_id) VALUES (?, ?, ?, ?)`;
        db.query(sql, [feedback.user_email, feedback.rating, feedback.comment, feedback.toy_id || 0], callback);
    }

    static getFeedbacks(toyId, callback) {
        let sql = `SELECT * FROM feedbacks`;
        let params = [];
        if (toyId !== undefined && toyId !== null && toyId !== "") {
            sql += ` WHERE toy_id = ?`;
            params.push(toyId);
        }
        sql += ` ORDER BY created_at DESC`;
        db.query(sql, params, callback);
    }

    static deleteFeedback(id, user_email, role, callback) {
        let sql = `DELETE FROM feedbacks WHERE id = ?`;
        let params = [id];
        if (role !== 'admin') {
            sql += ` AND user_email = ?`;
            params.push(user_email);
        }
        db.query(sql, params, (err, result) => {
            if (err) return callback(err);
            if (result.affectedRows === 0) return callback(new Error("Unauthorized or not found"));
            callback(null, result);
        });
    }

    static addReply(replyData, callback) {
        const sql = `INSERT INTO feedback_replies (feedback_id, user_email, role, message) VALUES (?, ?, ?, ?)`;
        db.query(sql, [replyData.feedback_id, replyData.user_email, replyData.role, replyData.message], callback);
    }

    static getFeedbackReplies(feedbackId, callback) {
        const sql = `SELECT * FROM feedback_replies WHERE feedback_id = ? ORDER BY created_at ASC`;
        db.query(sql, [feedbackId], callback);
    }

    static deleteReply(id, user_email, role, callback) {
        let sql = `DELETE FROM feedback_replies WHERE id = ?`;
        let params = [id];
        if (role !== 'admin') {
            sql += ` AND user_email = ?`;
            params.push(user_email);
        }
        db.query(sql, params, (err, result) => {
            if (err) return callback(err);
            if (result.affectedRows === 0) return callback(new Error("Unauthorized or not found"));
            callback(null, result);
        });
    }

    static getUserOrders(email, callback) {
        const sql = `SELECT * FROM orders WHERE user_email = ? ORDER BY created_at DESC`;
        db.query(sql, [email], callback);
    }

    static getSalesStats(callback) {
        const sql = `SELECT * FROM orders`;
        db.query(sql, (err, orders) => {
            if (err) return callback(err);

            const stats = {
                dailySales: 0,
                monthlySales: 0,
                totalOrders: orders.length,
                dailyChart: {},
                hotItems: {}
            };

            const now = new Date();
            const todayStr = now.toLocaleDateString('en-CA');
            const currentMonth = now.getMonth();
            const currentYear = now.getFullYear();

            orders.forEach(order => {
                const orderDate = new Date(order.created_at);
                const dateStr = orderDate.toLocaleDateString('en-CA');
                const amount = parseFloat(order.total_amount) || 0;

                if (dateStr === todayStr) stats.dailySales += amount;
                if (orderDate.getMonth() === currentMonth && orderDate.getFullYear() === currentYear) {
                    stats.monthlySales += amount;
                }
                stats.dailyChart[dateStr] = (stats.dailyChart[dateStr] || 0) + amount;

                try {
                    const items = typeof order.items === 'string' ? JSON.parse(order.items) : order.items;
                    if (Array.isArray(items)) {
                        items.forEach(item => {
                            stats.hotItems[item.name] = (stats.hotItems[item.name] || 0) + (item.quantity || 1);
                        });
                    }
                } catch (e) {
                    // silent catch for stats
                }
            });

            stats.topSelling = Object.entries(stats.hotItems)
                .sort((a, b) => b[1] - a[1])
                .slice(0, 5)
                .map(i => ({ name: i[0], count: i[1] }));

            callback(null, stats);
        });
    }
}
module.exports = Store;
