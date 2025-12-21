const AUTH_URL = 'http://localhost:3000/api';
const API_URL = `${AUTH_URL}/toys`;
const ORDER_API_URL = `${AUTH_URL}/orders`;

let allToys = [];
let cart = [];
let currentToyId = 0;

// --- Custom Notification System ---
function showToast(message, type = 'success') {
    let container = document.getElementById('toast-container');
    if (!container) {
        container = document.createElement('div');
        container.id = 'toast-container';
        document.body.appendChild(container);
    }
    const toast = document.createElement('div');
    toast.className = `toast`;
    toast.style.backgroundColor = type === 'success' ? '#10b981' : '#ef4444';
    toast.innerHTML = `<span>${message}</span>`;
    container.appendChild(toast);
    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateY(-20px)';
        setTimeout(() => toast.remove(), 400);
    }, 3000);
}

function showConfirm(message, callback) {
    const modal = document.createElement('div');
    modal.style = 'position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.5); display:flex; align-items:center; justify-content:center; z-index:10000; backdrop-filter:blur(4px);';
    modal.innerHTML = `
        <div class="glass-card" style="padding:32px; max-width:400px; text-align:center;">
            <h3 style="margin-bottom:16px;">Are you sure?</h3>
            <p style="color:var(--text-muted); margin-bottom:24px;">${message}</p>
            <div style="display:flex; gap:12px; justify-content:center;">
                <button id="confirmCancel" class="btn" style="background:#f1f5f9;">Cancel</button>
                <button id="confirmOk" class="btn btn-primary">Continue</button>
            </div>
        </div>
    `;
    document.body.appendChild(modal);
    document.getElementById('confirmCancel').onclick = () => modal.remove();
    document.getElementById('confirmOk').onclick = () => { modal.remove(); callback(); };
}

// --- Auth & Navbar ---
function checkAuth(role) {
    const user = JSON.parse(localStorage.getItem('user'));
    if (!user) { window.location.href = 'login.html'; return; }
    if (role && user.role !== role && user.role !== 'admin') {
        window.location.href = 'login.html';
    }
    renderNavbar();
}

function renderNavbar() {
    const user = JSON.parse(localStorage.getItem('user'));
    const navContainer = document.getElementById('navbarLinks');
    if (!navContainer || !user) return;

    const isAdmin = user.role === 'admin';
    const links = isAdmin ? `
        <a href="admin_dashboard.html" class="nav-btn">Dashboard</a>
        <a href="admin.html" class="nav-btn">Inventory</a>
        <a href="admin_orders.html" class="nav-btn">Orders</a>
        <a href="admin_feedback.html" class="nav-btn">Reviews</a>
    ` : `
        <a href="customer.html" class="nav-btn">Shop</a>
        <a href="my_orders.html" class="nav-btn">My Orders</a>
        <a href="feedback.html" class="nav-btn">Feedback</a>
    `;

    navContainer.innerHTML = `
        <div style="display:flex; align-items:center; gap:24px;">
            <div class="brand" style="margin-right:24px; cursor:pointer;" onclick="window.location.href='index.html'">Wonderland</div>
            ${links}
        </div>
        <div style="display:flex; align-items:center; gap:16px;">
            ${!isAdmin ? `<div onclick="window.location.href='customer.html#cartSection'" style="cursor:pointer; position:relative;">🛒 <span class="cart-badge" style="position:absolute; top:-8px; right:-8px; background:var(--secondary); color:white; font-size:10px; padding:2px 6px; border-radius:10px;">0</span></div>` : ''}
            <span style="font-size:0.9rem; font-weight:600; color:var(--text-muted);">${user.name}</span>
            <button onclick="logout()" class="btn btn-danger" style="padding:8px 16px; font-size:13px;">Logout</button>
        </div>
    `;
}

function logout() {
    localStorage.removeItem('user');
    cart = []; // Reset global cart variable
    window.location.href = 'login.html';
}

// --- Admin Management ---
function loadToysAdmin() {
    fetch(API_URL).then(res => res.json()).then(toys => {
        const tb = document.querySelector('#toyTable tbody');
        if (!tb) return;
        tb.innerHTML = '';
        toys.forEach(toy => {
            tb.innerHTML += `<tr style="border-bottom: 1px solid #f1f5f9;">
                <td style="padding:16px; font-weight:700;">#${toy.id}</td>
                <td>${toy.name}</td>
                <td>$${toy.price}</td>
                <td style="color:${toy.quantity < 5 ? 'var(--danger)' : 'inherit'}; font-weight:600;">${toy.quantity}</td>
                <td><span style="background:#f1f5f9; padding:4px 8px; border-radius:6px; font-size:11px;">${toy.category}</span></td>
                <td><img src="${toy.image_url || 'https://placehold.co/50'}" style="width:40px; height:40px; object-fit:cover; border-radius:8px;"></td>
                <td style="display:flex; gap:8px;">
                    <button class="btn" style="padding:6px 12px; font-size:12px; background:#f1f5f9;" onclick="editToy(${toy.id}, ${toy.price}, ${toy.quantity})">Edit</button>
                    <button class="btn" style="padding:6px 12px; font-size:12px; border:1px solid #e2e8f0;" onclick="window.location.href='feedback.html?toyId=${toy.id}'">Reviews</button>
                </td>
            </tr>`;
        });
    });
}

function addToyAdmin(toy) {
    fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(toy)
    }).then(res => res.json()).then(data => {
        showToast(data.message);
        loadToysAdmin();
    });
}

function editToy(id, oldPrice, oldQty) {
    const newPrice = prompt("New Price:", oldPrice);
    const newQty = prompt("New Qty:", oldQty);
    if (newPrice !== null && newQty !== null) {
        fetch(`${API_URL}/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ price: newPrice, quantity: newQty })
        }).then(res => res.json()).then(data => {
            showToast(data.message);
            loadToysAdmin();
        });
    }
}

function loadAllOrders() {
    fetch(ORDER_API_URL).then(res => res.json()).then(orders => {
        const tb = document.querySelector('#adminOrderTable tbody');
        if (!tb) return;
        tb.innerHTML = '';
        orders.forEach(o => {
            let items = '';
            try { items = JSON.parse(o.items).map(i => `${i.quantity}x ${i.name}`).join(', '); } catch (e) { items = o.items; }

            let action = `<span>${o.status}</span>`;
            if (o.status === 'Pending Approval') action = `<button onclick="updateStatus(${o.id}, 'Pending')" class="btn btn-primary" style="padding:6px 14px; font-size:12px;">Approve</button>`;
            else if (o.status === 'Pending') action = `<button onclick="updateStatus(${o.id}, 'Shipped')" class="btn" style="padding:6px 14px; font-size:12px; background:var(--warning); color:white;">Ship Items</button>`;
            else if (o.status === 'Shipped') action = `<button onclick="updateStatus(${o.id}, 'Delivered')" class="btn" style="padding:6px 14px; font-size:12px; background:var(--primary); color:white;">Mark Delivered</button>`;
            else if (o.status === 'Received') action = `<span style="color:var(--success); font-weight:700;">✅ Completed</span>`;

            tb.innerHTML += `<tr style="border-bottom: 1px solid #f1f5f9;">
                <td style="padding:16px; font-weight:700;">#${o.id}</td>
                <td>${o.user_email}</td>
                <td style="max-width:200px; font-size:0.85rem;">${o.address}</td>
                <td>${items}</td>
                <td style="font-weight:700;">$${o.total_amount}</td>
                <td><span style="padding:4px 8px; border-radius:6px; font-size:11px; background:#f1f5f9; font-weight:600;">${o.status}</span></td>
                <td>${action}</td>
            </tr>`;
        });
    });
}

function updateStatus(id, newStatus) {
    fetch(`${ORDER_API_URL}/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
    }).then(res => res.json()).then(data => {
        showToast(`Order #${id} updated to ${newStatus}`);
        loadAllOrders();
    });
}

// --- Customer View ---
function loadToysCustomer() {
    fetch(API_URL).then(res => res.json()).then(toys => {
        allToys = toys;
        displayToys(toys);
    });
}

function displayToys(toys) {
    const container = document.getElementById('toyList');
    if (!container) return;
    container.innerHTML = '';
    toys.forEach(toy => {
        const rating = Math.round(toy.avg_rating || 0);
        let s = ''; for (let i = 0; i < 5; i++) s += `<span style="color:${i < rating ? '#f59e0b' : '#e2e8f0'};">&#9733;</span>`;
        container.innerHTML += `
            <div class="glass-card" style="overflow:hidden; transition:var(--transition);" onmouseenter="this.style.transform='translateY(-8px)'" onmouseleave="this.style.transform='translateY(0)'">
                <img src="${toy.image_url || 'https://placehold.co/300'}" style="width:100%; height:200px; object-fit:cover;">
                <div style="padding:20px;">
                    <div style="display:flex; justify-content:space-between; margin-bottom:8px;">
                        <h3 style="font-size:1.1rem;">${toy.name}</h3>
                        <span style="background:#f1f5f9; padding:4px 8px; border-radius:6px; font-size:11px; font-weight:600; color:var(--primary);">${toy.category}</span>
                    </div>
                    <div>${s} <span style="font-size:12px; color:var(--text-muted);">(${toy.review_count})</span></div>
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-top:16px;">
                        <span style="font-size:1.4rem; font-weight:800;">$${toy.price}</span>
                        <button onclick="addToCart(${toy.id}, '${toy.name}', ${toy.price}, ${toy.quantity})" class="btn btn-primary" style="padding:8px 16px; font-size:13px;" ${toy.quantity <= 0 ? 'disabled' : ''}>${toy.quantity <= 0 ? 'Out of Stock' : 'Add to Cart'}</button>
                    </div>
                    <button onclick="window.location.href='feedback.html?toyId=${toy.id}'" style="width:100%; margin-top:12px; background:none; border:1px solid #e2e8f0; border-radius:8px; padding:8px; font-size:12px; cursor:pointer;">View Reviews</button>
                </div>
            </div>`;
    });
}

// --- Cart Isolation Logic ---
function getCartKey() {
    const user = JSON.parse(localStorage.getItem('user'));
    return user ? `cart_${user.email}` : 'cart_guest';
}

function loadCartFromStorage() {
    const key = getCartKey();
    cart = JSON.parse(localStorage.getItem(key) || '[]');
    updateCartBadge();
    if (typeof showCart === 'function') showCart();
}

function saveCartToStorage() {
    const key = getCartKey();
    localStorage.setItem(key, JSON.stringify(cart));
}

function addToCart(id, name, price, maxQty) {
    const ex = cart.find(i => i.id === id);
    if (ex) { if (ex.quantity < maxQty) { ex.quantity++; showToast(`Added another ${name} to cart`); } else showToast('Out of stock!', 'error'); }
    else { cart.push({ id, name, price, quantity: 1, maxQty }); showToast(`${name} added to cart`); }
    saveCartToStorage(); updateCartBadge(); if (typeof showCart === 'function') showCart();
}

function updateCartBadge() {
    const c = cart.reduce((s, i) => s + i.quantity, 0);
    document.querySelectorAll('.cart-badge').forEach(b => {
        b.textContent = c;
        b.style.display = c > 0 ? 'flex' : 'none';
    });
}

function updateCartQuantity(id, ch) {
    const i = cart.find(x => x.id === id);
    if (i) { i.quantity += ch; if (i.quantity <= 0) cart = cart.filter(x => x.id !== id); if (i.quantity > i.maxQty) i.quantity = i.maxQty; }
    saveCartToStorage(); if (typeof showCart === 'function') showCart(); updateCartBadge();
}

function removeFromCart(id) { cart = cart.filter(x => x.id !== id); saveCartToStorage(); if (typeof showCart === 'function') showCart(); updateCartBadge(); }
function clearCart() { showConfirm('Clear your entire cart?', () => { cart = []; saveCartToStorage(); if (typeof showCart === 'function') showCart(); updateCartBadge(); }); }

// --- Feedback & Replies ---
function initFeedbackPage() {
    const p = new URLSearchParams(window.location.search);
    currentToyId = p.get('toyId') || 0;
    const titleEl = document.getElementById('feedbackTitle');
    const user = JSON.parse(localStorage.getItem('user'));

    // Hide rating form for admins
    setTimeout(() => {
        const ratingForm = document.getElementById('ratingForm');
        if (user && user.role === 'admin' && ratingForm) {
            ratingForm.style.display = 'none';
        }
    }, 100);

    if (currentToyId != 0) {
        fetch(API_URL).then(r => r.json()).then(toys => {
            const toy = toys.find(t => t.id == currentToyId);
            if (toy && titleEl) titleEl.textContent = `Reviews for ${toy.name}`;
        });
    } else if (titleEl) titleEl.textContent = 'Store Reviews';
    loadFeedbacks();
}

function loadFeedbacks() {
    const user = JSON.parse(localStorage.getItem('user'));
    fetch(`${AUTH_URL}/feedback?toy_id=${currentToyId}`).then(r => r.json()).then(fbs => {
        const list = document.getElementById('feedbackList'); if (!list) return;
        if (fbs.length === 0) {
            list.innerHTML = '<p style="text-align:center; padding:40px; color:var(--text-muted);">No reviews found matching this criteria.</p>';
            return;
        }

        let html = '';
        fbs.forEach(fb => {
            const isOwner = user && (user.email === fb.user_email || user.role === 'admin');
            const isAdmin = user && user.role === 'admin';
            let s = ''; for (let i = 0; i < 5; i++) s += `<span style="color:${i < fb.rating ? '#f59e0b' : '#e2e8f0'};">&#9733;</span>`;

            html += `
                <div class="glass-card" style="padding:24px; margin-bottom:24px;">
                    <div style="display:flex; justify-content:space-between; margin-bottom:12px;">
                        <span style="font-weight:600; font-size:0.9rem;">${fb.user_email} ${fb.toy_id == 0 ? '<span style="color:var(--secondary); font-size:10px;">[Store Review]</span>' : ''}</span>
                        <div style="display:flex; gap:12px;">
                            ${isOwner ? `<button onclick="deleteFeedback(${fb.id})" style="color:var(--danger); border:none; background:none; cursor:pointer; font-weight:600; font-size:11px;">DELETE REVIEW</button>` : ''}
                        </div>
                    </div>
                    <div style="margin-bottom:12px;">${s}</div>
                    <p style="margin-bottom:16px;">${fb.comment || '<em>No comment.</em>'}</p>
                    
                    <div id="replyContainer-${fb.id}" style="border-left: 2px solid #e2e8f0; padding-left:20px; margin-top:16px;">
                        <!-- Replies will load here -->
                    </div>

                    ${isAdmin ? `
                        <div style="margin-top:20px; display:flex; gap:8px;">
                            <input type="text" id="replyInput-${fb.id}" placeholder="Write a response..." style="flex:1; padding:10px; border-radius:8px; border:1px solid #e2e8f0; font-size:13px;">
                            <button onclick="submitReply(${fb.id})" class="btn btn-primary" style="padding:8px 16px; font-size:12px;">Reply</button>
                        </div>
                    ` : ''}
                </div>
            `;
        });
        list.innerHTML = html;
        fbs.forEach(fb => loadReplies(fb.id));
    });
}

function submitFeedback(rating, comment) {
    const user = JSON.parse(localStorage.getItem('user'));
    if (!user) return showToast('Please login to leave a review.', 'error');

    fetch(`${AUTH_URL}/feedback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_email: user.email, rating, comment, toy_id: currentToyId })
    }).then(res => res.json()).then(data => {
        showToast(data.message);
        loadFeedbacks();
    });
}

function loadReplies(feedbackId) {
    const user = JSON.parse(localStorage.getItem('user'));
    fetch(`${AUTH_URL}/feedback/${feedbackId}/replies`).then(res => res.json()).then(replies => {
        const container = document.getElementById(`replyContainer-${feedbackId}`);
        if (!container) return;
        container.innerHTML = '';
        replies.forEach(r => {
            const isAdminReply = r.role === 'admin';
            const canDelete = user && (user.email === r.user_email || user.role === 'admin');

            container.innerHTML += `
                <div style="margin-bottom:12px; background:${isAdminReply ? '#f8fafc' : '#ffffff'}; padding:12px; border-radius:10px; border:1px solid #f1f5f9;">
                    <div style="display:flex; justify-content:space-between; margin-bottom:4px;">
                        <span style="font-weight:600; font-size:0.8rem; color:${isAdminReply ? 'var(--primary)' : 'inherit'}">${r.user_email} ${isAdminReply ? '(Staff)' : ''}</span>
                        ${canDelete ? `<button onclick="deleteReply(${r.id}, ${feedbackId})" style="color:var(--danger); border:none; background:none; cursor:pointer; font-size:10px; font-weight:bold;">DELETE REPLY</button>` : ''}
                    </div>
                    <p style="font-size:0.9rem; color:var(--text-main);">${r.message}</p>
                </div>
            `;
        });
    });
}

function submitReply(feedbackId) {
    const user = JSON.parse(localStorage.getItem('user'));
    const message = document.getElementById(`replyInput-${feedbackId}`).value;
    if (!message) return showToast('Please enter a response.', 'error');

    fetch(`${AUTH_URL}/feedback/${feedbackId}/reply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_email: user.email, role: user.role, message })
    }).then(res => res.json()).then(data => {
        showToast('Response sent!');
        document.getElementById(`replyInput-${feedbackId}`).value = '';
        loadReplies(feedbackId);
    });
}

function deleteReply(replyId, feedbackId) {
    showConfirm('Delete this response?', () => {
        const u = JSON.parse(localStorage.getItem('user'));
        fetch(`${AUTH_URL}/reply/${replyId}?user_email=${u.email}&role=${u.role}`, { method: 'DELETE' })
            .then(res => res.json()).then(data => {
                showToast(data.message);
                loadReplies(feedbackId);
            });
    });
}

function deleteFeedback(id) {
    showConfirm('Delete this review?', () => {
        const u = JSON.parse(localStorage.getItem('user'));
        fetch(`${AUTH_URL}/feedback/${id}?user_email=${u.email}&role=${u.role}`, { method: 'DELETE' })
            .then(r => r.json()).then(d => { showToast(d.message); loadFeedbacks(); });
    });
}

function loadFeedbacksAdmin() { currentToyId = ""; loadFeedbacks(); }

function handleSignup(e) {
    e.preventDefault();
    const name = document.getElementById('name').value;
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    fetch(`${AUTH_URL}/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password })
    }).then(res => res.json()).then(data => {
        showToast(data.message);
        if (data.message.includes('successfully')) setTimeout(() => window.location.href = 'login.html', 1500);
    });
}

function applyFilters() {
    const term = document.getElementById('searchInput')?.value.toLowerCase() || '';
    const cat = document.getElementById('categoryFilter')?.value || '';
    const min = parseFloat(document.getElementById('minPrice')?.value) || 0;
    const max = parseFloat(document.getElementById('maxPrice')?.value) || Infinity;
    let filtered = allToys.filter(t => t.name.toLowerCase().includes(term) && (!cat || t.category === cat) && t.price >= min && t.price <= max);
    displayToys(filtered);
}
