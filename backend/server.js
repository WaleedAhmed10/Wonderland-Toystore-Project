const express = require('express');
const app = express();
const db = require('./db');
const Toy = require('./Toy');
const Store = require('./Store');
const PORT = 3000;
const cors = require('cors');

app.use(express.json());
app.use(cors());

// --- Toy Routes ---
app.post('/api/toys', (req, res) => {
    const { name, price, quantity, category, attributes, image_url } = req.body;
    if (!name || !price || !quantity || !category) return res.status(400).json({ message: 'Missing fields' });
    const toy = new Toy(name, price, quantity, category, attributes || '', image_url || '');
    Store.addToy(toy, (err, result) => {
        if (err) return res.status(500).json({ message: 'Error adding toy' });
        res.json({ message: 'Toy added successfully!', toyId: result.insertId });
    });
});

app.get('/api/toys', (req, res) => {
    Store.getToys((err, toys) => {
        if (err) return res.status(500).json({ message: 'Error fetching toys' });
        res.json(toys);
    });
});

app.put('/api/toys/:id', (req, res) => {
    Store.updateToy(req.params.id, req.body, (err, result) => {
        if (err) return res.status(500).json({ message: 'Error updating toy' });
        res.json({ message: 'Toy updated successfully' });
    });
});

// --- Auth Routes ---
app.post('/api/signup', (req, res) => {
    Store.createUser(req.body, (err, result) => {
        if (err) return res.status(500).json({ message: 'Signup failed', error: err.message });
        res.json({ message: 'User registered successfully!' });
    });
});

app.post('/api/login', (req, res) => {
    const { email, password } = req.body;
    if (email === 'admin@wonderland.com' && password === 'admin123') {
        return res.json({ user: { name: 'Admin', email: 'admin@wonderland.com', role: 'admin' } });
    }
    Store.findUserByEmail(email, (err, user) => {
        if (err || !user || user.password !== password) return res.status(401).json({ message: 'Invalid credentials' });
        const { password: _, ...userInfo } = user;
        res.json({ user: userInfo });
    });
});

// --- Order Routes ---
app.post('/api/orders', (req, res) => {
    Store.createOrder(req.body, (err, result) => {
        if (err) return res.status(500).json({ message: err.message });
        res.json({ message: 'Order created successfully!', orderId: result.insertId });
    });
});

app.get('/api/orders', (req, res) => {
    const { email } = req.query;
    if (email) {
        Store.getUserOrders(email, (err, orders) => {
            if (err) return res.status(500).json({ message: 'Error fetching orders' });
            res.json(orders);
        });
    } else {
        Store.getAllOrders((err, orders) => {
            if (err) return res.status(500).json({ message: 'Error fetching orders' });
            res.json(orders);
        });
    }
});

app.put('/api/orders/:id', (req, res) => {
    Store.updateOrderStatus(req.params.id, req.body.status, (err, result) => {
        if (err) return res.status(500).json({ message: 'Error updating status' });
        res.json({ message: 'Status updated successfully' });
    });
});

// --- Feedback Routes ---
app.post('/api/feedback', (req, res) => {
    const { user_email, rating, comment, toy_id } = req.body;
    console.log(`[Server] POST /api/feedback from ${user_email} for toy_id: ${toy_id}`);
    Store.addFeedback({ user_email, rating, comment, toy_id: toy_id || 0 }, (err, result) => {
        if (err) return res.status(500).json({ message: 'Error adding feedback' });
        res.json({ message: 'Feedback submitted successfully!' });
    });
});

app.get('/api/feedback', (req, res) => {
    const { toy_id } = req.query;
    console.log(`[Server] GET /api/feedback?toy_id=${toy_id}`);
    Store.getFeedbacks(toy_id, (err, feedbacks) => {
        if (err) return res.status(500).json({ message: 'Error fetching feedbacks' });
        console.log(`[Server] Returning ${feedbacks.length} feedbacks`);
        res.json(feedbacks);
    });
});

app.delete('/api/feedback/:id', (req, res) => {
    const { id } = req.params;
    const { user_email, role } = req.query;
    console.log(`[Server] DELETE /api/feedback/${id} by ${user_email} (role: ${role})`);
    if (!user_email || !role) return res.status(400).json({ message: 'Auth info required' });

    Store.deleteFeedback(id, user_email, role, (err, result) => {
        if (err) {
            console.error(`[Server] Delete error: ${err.message}`);
            return res.status(err.message === "Unauthorized or not found" ? 403 : 500).json({ message: err.message });
        }
        res.json({ message: 'Feedback deleted successfully' });
    });
});

app.get('/api/feedback/:id/replies', (req, res) => {
    Store.getFeedbackReplies(req.params.id, (err, replies) => {
        if (err) return res.status(500).json({ message: 'Error fetching replies' });
        res.json(replies);
    });
});

app.post('/api/feedback/:id/reply', (req, res) => {
    const { user_email, role, message } = req.body;
    console.log(`[Server] POST /api/reply to feedback ${req.params.id} by ${user_email}`);
    Store.addReply({ feedback_id: req.params.id, user_email, role, message }, (err, result) => {
        if (err) return res.status(500).json({ message: 'Error adding reply' });
        res.json({ message: 'Reply sent successfully!' });
    });
});

app.delete('/api/reply/:id', (req, res) => {
    const { id } = req.params;
    const { user_email, role } = req.query;
    console.log(`[Server] DELETE /api/reply/${id} by ${user_email} (role: ${role})`);
    if (!user_email || !role) return res.status(400).json({ message: 'Auth info required' });

    Store.deleteReply(id, user_email, role, (err, result) => {
        if (err) {
            console.error(`[Server] Delete reply error: ${err.message}`);
            return res.status(err.message === "Unauthorized or not found" ? 403 : 500).json({ message: err.message });
        }
        res.json({ message: 'Reply deleted successfully' });
    });
});

app.get('/api/admin/stats', (req, res) => {
    Store.getSalesStats((err, stats) => {
        if (err) return res.status(500).json({ message: 'Error fetching stats' });
        res.json(stats);
    });
});

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
