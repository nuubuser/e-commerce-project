// ADMIN DASHBOARD SYSTEM - FINAL VERSION
// admin.js

// Global variables
let currentAdmin = null;
let adminLevel = null;
let adminPermissions = {};
let currentTab = 'dashboard';

// Initialize admin dashboard
document.addEventListener('DOMContentLoaded', function() {
    console.log('Admin dashboard initialized');
    checkAdminStatus();
    setupDashboardEventListeners();
});

// Check if user is authenticated as admin
function checkAdminStatus() {
    auth.onAuthStateChanged((user) => {
        const loginScreen = document.getElementById('login-screen');
        const dashboard = document.getElementById('admin-dashboard');
        
        if (!user) {
            // Not logged in, show login screen
            loginScreen.style.display = 'flex';
            dashboard.style.display = 'none';
            return;
        }
        
        // Check user role in Firestore
        db.collection('users').doc(user.uid).get()
            .then((doc) => {
                if (!doc.exists) {
                    showAccessDenied();
                    return;
                }
                
                const userData = doc.data();
                
                // Check if user is admin
                if (userData.role !== 'admin' && userData.role !== 'super_admin') {
                    showAccessDenied();
                    return;
                }
                
                // Set admin data
                currentAdmin = userData;
                adminLevel = userData.level || 'admin';
                adminPermissions = userData.permissions || {
                    products: true,
                    orders: true,
                    payments: true,
                    users: false,
                    reports: true
                };
                
                // Check if admin is active
                if (userData.status === 'suspended') {
                    alert('Akun admin Anda telah ditangguhkan. Hubungi super admin.');
                    auth.signOut();
                    return;
                }
                
                // Show dashboard
                loginScreen.style.display = 'none';
                dashboard.style.display = 'block';
                
                // Load dashboard data
                loadDashboardData();
                
                // Update last login
                updateLastLogin(user.uid);
                
                // Log admin login
                logAdminActivity('login', `Admin logged in: ${userData.email}`);
                
            })
            .catch((error) => {
                console.error('Error checking admin status:', error);
                showAccessDenied();
            });
    });
}

function showAccessDenied() {
    document.getElementById('admin-loading').style.display = 'none';
    document.getElementById('access-denied').style.display = 'block';
}

function setupDashboardEventListeners() {
    // Tab switching
    document.querySelectorAll('.tab-header').forEach(tab => {
        tab.addEventListener('click', function() {
            const tabId = this.getAttribute('data-tab');
            
            // Check permission
            const permission = this.getAttribute('data-permission');
            if (permission && !adminPermissions[permission]) {
                alert('Anda tidak memiliki izin untuk mengakses fitur ini.');
                return;
            }
            
            switchTab(tabId);
        });
    });
    
    // Modal close buttons
    document.querySelectorAll('.close-modal').forEach(btn => {
        btn.addEventListener('click', function() {
            this.closest('.modal').style.display = 'none';
        });
    });
    
    // Modals close on outside click
    document.querySelectorAll('.modal').forEach(modal => {
        modal.addEventListener('click', function(e) {
            if (e.target === this) {
                this.style.display = 'none';
            }
        });
    });
    
    // Forms
    const addProductForm = document.getElementById('add-product-form');
    if (addProductForm) {
        addProductForm.addEventListener('submit', handleAddProduct);
    }
    
    const editProductForm = document.getElementById('edit-product-form');
    if (editProductForm) {
        editProductForm.addEventListener('submit', handleEditProduct);
    }
    
    const addPaymentForm = document.getElementById('add-payment-form');
    if (addPaymentForm) {
        addPaymentForm.addEventListener('submit', handleAddPayment);
    }
    
    const trackingForm = document.getElementById('tracking-form');
    if (trackingForm) {
        trackingForm.addEventListener('submit', handleTrackingUpdate);
    }
}

function switchTab(tabId) {
    currentTab = tabId;
    
    // Update active tab
    document.querySelectorAll('.tab-header').forEach(tab => {
        tab.classList.remove('active');
    });
    
    document.querySelectorAll('.tab-content').forEach(content => {
        content.classList.remove('active');
    });
    
    const activeTab = document.querySelector(`[data-tab="${tabId}"]`);
    const activeContent = document.getElementById(`tab-${tabId}`);
    
    if (activeTab) activeTab.classList.add('active');
    if (activeContent) activeContent.classList.add('active');
    
    // Load data for the tab
    switch(tabId) {
        case 'dashboard':
            loadDashboardStats();
            loadRecentOrders();
            loadRecentActivity();
            break;
        case 'products':
            loadProducts();
            break;
        case 'orders':
            loadOrders();
            break;
        case 'payments':
            loadPaymentMethods();
            break;
        case 'users':
            if (adminLevel === 'super_admin') {
                loadAdmins();
            }
            break;
    }
}

// DASHBOARD FUNCTIONS
function loadDashboardData() {
    // Hide loading, show content
    document.getElementById('admin-loading').style.display = 'none';
    document.getElementById('dashboard-content').style.display = 'block';
    
    // Display admin info
    document.getElementById('admin-name-display').textContent = currentAdmin.name;
    document.getElementById('admin-email-display').textContent = currentAdmin.email;
    
    const levelBadge = document.getElementById('admin-level-badge');
    levelBadge.textContent = adminLevel.toUpperCase();
    levelBadge.style.background = adminLevel === 'super_admin' ? '#e74c3c' : '#3498db';
    
    // Setup tabs based on permissions
    setupTabsByPermissions();
    
    // Load initial data
    loadDashboardStats();
    loadRecentOrders();
    loadRecentActivity();
}

function setupTabsByPermissions() {
    const tabs = document.querySelectorAll('.tab-header[data-permission]');
    
    tabs.forEach(tab => {
        const permission = tab.getAttribute('data-permission');
        
        // Show users tab only for super admin
        if (permission === 'users') {
            tab.style.display = adminLevel === 'super_admin' ? 'flex' : 'none';
            return;
        }
        
        // Hide tabs without permission
        if (!adminPermissions[permission]) {
            tab.style.display = 'none';
        }
    });
}

async function loadDashboardStats() {
    try {
        // Total products
        const productsSnapshot = await db.collection('products').get();
        document.getElementById('stat-products').textContent = productsSnapshot.size;
        
        // Today's orders
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const ordersSnapshot = await db.collection('orders')
            .where('createdAt', '>=', today)
            .get();
        document.getElementById('stat-today-orders').textContent = ordersSnapshot.size;
        
        // Monthly revenue
        const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
        const endOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0);
        const monthlyOrders = await db.collection('orders')
            .where('createdAt', '>=', startOfMonth)
            .where('createdAt', '<=', endOfMonth)
            .where('status', 'in', ['paid', 'processing', 'shipped', 'delivered'])
            .get();
        
        let monthlyRevenue = 0;
        monthlyOrders.forEach(doc => {
            monthlyRevenue += doc.data().total || 0;
        });
        
        document.getElementById('stat-monthly-revenue').textContent = 
            'Rp ' + monthlyRevenue.toLocaleString('id-ID');
        
        // Total users
        const usersSnapshot = await db.collection('users').get();
        document.getElementById('stat-total-users').textContent = usersSnapshot.size;
        
    } catch (error) {
        console.error('Error loading dashboard stats:', error);
    }
}

async function loadRecentOrders() {
    try {
        const ordersSnapshot = await db.collection('orders')
            .orderBy('createdAt', 'desc')
            .limit(10)
            .get();
        
        const tableBody = document.getElementById('recent-orders-table');
        tableBody.innerHTML = '';
        
        if (ordersSnapshot.empty) {
            tableBody.innerHTML = `
                <tr>
                    <td colspan="6" style="text-align: center; padding: 20px;">
                        Belum ada pesanan
                    </td>
                </tr>
            `;
            return;
        }
        
        ordersSnapshot.forEach(doc => {
            const order = doc.data();
            const orderDate = order.createdAt?.toDate() || new Date();
            
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${doc.id.substring(0, 8)}</td>
                <td>${order.customerName || 'Tidak ada nama'}</td>
                <td>Rp ${order.total?.toLocaleString('id-ID') || '0'}</td>
                <td>
                    <span class="status-badge status-${order.status || 'pending'}">
                        ${getOrderStatusText(order.status)}
                    </span>
                </td>
                <td>${orderDate.toLocaleDateString('id-ID')}</td>
                <td>
                    <button class="action-btn view" onclick="viewOrderDetail('${doc.id}')">
                        <i class="fas fa-eye"></i>
                    </button>
                    ${adminPermissions.orders ? `
                        <button class="action-btn edit" onclick="updateOrderStatusPrompt('${doc.id}')">
                            <i class="fas fa-edit"></i>
                        </button>
                    ` : ''}
                </td>
            `;
            
            tableBody.appendChild(row);
        });
        
    } catch (error) {
        console.error('Error loading recent orders:', error);
    }
}

async function loadRecentActivity() {
    try {
        const activitySnapshot = await db.collection('admin_logs')
            .orderBy('timestamp', 'desc')
            .limit(10)
            .get();
        
        const activityContainer = document.getElementById('recent-activity');
        activityContainer.innerHTML = '';
        
        if (activitySnapshot.empty) {
            activityContainer.innerHTML = '<p>Belum ada aktivitas</p>';
            return;
        }
        
        activitySnapshot.forEach(doc => {
            const activity = doc.data();
            const time = activity.timestamp?.toDate() || new Date();
            
            const activityItem = document.createElement('div');
            activityItem.className = 'activity-item';
            activityItem.innerHTML = `
                <div class="activity-action">${getActivityText(activity.action)}</div>
                <div class="activity-time">${time.toLocaleString('id-ID')}</div>
                ${activity.email ? `<div>Oleh: ${activity.email}</div>` : ''}
            `;
            
            activityContainer.appendChild(activityItem);
        });
        
    } catch (error) {
        console.error('Error loading recent activity:', error);
    }
}

// PRODUCT MANAGEMENT
async function loadProducts() {
    try {
        const productsSnapshot = await db.collection('products')
            .orderBy('createdAt', 'desc')
            .get();
        
        const tableBody = document.getElementById('products-table');
        tableBody.innerHTML = '';
        
        if (productsSnapshot.empty) {
            tableBody.innerHTML = `
                <tr>
                    <td colspan="6" style="text-align: center; padding: 20px;">
                        Belum ada produk
                    </td>
                </tr>
            `;
            return;
        }
        
        productsSnapshot.forEach(doc => {
            const product = doc.data();
            
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>
                    <img src="${product.image || 'images/placeholder.jpg'}" 
                         alt="${product.name}" 
                         class="image-preview">
                </td>
                <td>${product.name}</td>
                <td>Rp ${product.price?.toLocaleString('id-ID') || '0'}</td>
                <td>${product.stock || 0}</td>
                <td>${getCategoryName(product.category)}</td>
                <td>
                    ${adminPermissions.products ? `
                        <button class="action-btn edit" onclick="editProduct('${doc.id}')">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="action-btn delete" onclick="deleteProduct('${doc.id}')">
                            <i class="fas fa-trash"></i>
                        </button>
                    ` : ''}
                </td>
            `;
            
            tableBody.appendChild(row);
        });
        
    } catch (error) {
        console.error('Error loading products:', error);
    }
}

async function handleAddProduct(e) {
    e.preventDefault();
    
    if (!adminPermissions.products) {
        alert('Anda tidak memiliki izin untuk menambah produk.');
        return;
    }
    
    const name = document.getElementById('product-name').value;
    const price = parseFloat(document.getElementById('product-price').value);
    const stock = parseInt(document.getElementById('product-stock').value);
    const category = document.getElementById('product-category').value;
    const description = document.getElementById('product-description').value;
    const imageFile = document.getElementById('product-image').files[0];
    
    if (!name || !price || !stock || !category) {
        alert('Harap isi semua field yang wajib!');
        return;
    }
    
    const btn = e.target.querySelector('button[type="submit"]');
    const originalText = btn.innerHTML;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Menyimpan...';
    btn.disabled = true;
    
    try {
        let imageUrl = '';
        
        // Upload image if exists
        if (imageFile) {
            const storageRef = storage.ref('products/' + Date.now() + '_' + imageFile.name);
            await storageRef.put(imageFile);
            imageUrl = await storageRef.getDownloadURL();
        }
        
        // Save product to Firestore
        const productData = {
            name: name,
            price: price,
            stock: stock,
            category: category,
            description: description,
            image: imageUrl,
            createdAt: firebase.firestore.FieldValue.serverTimestamp(),
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        };
        
        await db.collection('products').add(productData);
        
        alert('Produk berhasil ditambahkan!');
        e.target.reset();
        document.getElementById('product-image-preview').innerHTML = '';
        
        // Reload products
        loadProducts();
        
        // Log activity
        logAdminActivity('add_product', `Added product: ${name}`);
        
    } catch (error) {
        console.error('Error adding product:', error);
        alert('Gagal menambahkan produk: ' + error.message);
    } finally {
        btn.innerHTML = originalText;
        btn.disabled = false;
    }
}

async function editProduct(productId) {
    try {
        const doc = await db.collection('products').doc(productId).get();
        
        if (!doc.exists) {
            alert('Produk tidak ditemukan');
            return;
        }
        
        const product = doc.data();
        
        // Fill edit form
        document.getElementById('edit-product-id').value = productId;
        document.getElementById('edit-product-name').value = product.name || '';
        document.getElementById('edit-product-price').value = product.price || '';
        document.getElementById('edit-product-stock').value = product.stock || '';
        document.getElementById('edit-product-category').value = product.category || '';
        document.getElementById('edit-product-description').value = product.description || '';
        
        // Show current image
        const currentImage = document.getElementById('current-image-preview');
        currentImage.src = product.image || 'images/placeholder.jpg';
        
        // Switch to edit section
        document.getElementById('add-product-form').style.display = 'none';
        document.getElementById('edit-product-section').style.display = 'block';
        
        // Scroll to edit section
        document.getElementById('edit-product-section').scrollIntoView();
        
    } catch (error) {
        console.error('Error loading product for edit:', error);
        alert('Gagal memuat data produk');
    }
}

async function handleEditProduct(e) {
    e.preventDefault();
    
    const productId = document.getElementById('edit-product-id').value;
    const name = document.getElementById('edit-product-name').value;
    const price = parseFloat(document.getElementById('edit-product-price').value);
    const stock = parseInt(document.getElementById('edit-product-stock').value);
    const category = document.getElementById('edit-product-category').value;
    const description = document.getElementById('edit-product-description').value;
    const imageFile = document.getElementById('edit-product-image').files[0];
    
    const btn = e.target.querySelector('button[type="submit"]');
    const originalText = btn.innerHTML;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Memperbarui...';
    btn.disabled = true;
    
    try {
        const updateData = {
            name: name,
            price: price,
            stock: stock,
            category: category,
            description: description,
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        };
        
        // Upload new image if exists
        if (imageFile) {
            const storageRef = storage.ref('products/' + Date.now() + '_' + imageFile.name);
            await storageRef.put(imageFile);
            updateData.image = await storageRef.getDownloadURL();
        }
        
        await db.collection('products').doc(productId).update(updateData);
        
        alert('Produk berhasil diperbarui!');
        cancelEditProduct();
        loadProducts();
        
        // Log activity
        logAdminActivity('edit_product', `Edited product: ${name}`);
        
    } catch (error) {
        console.error('Error updating product:', error);
        alert('Gagal memperbarui produk: ' + error.message);
    } finally {
        btn.innerHTML = originalText;
        btn.disabled = false;
    }
}

function cancelEditProduct() {
    document.getElementById('edit-product-form').reset();
    document.getElementById('edit-product-section').style.display = 'none';
    document.getElementById('add-product-form').style.display = 'block';
    document.getElementById('edit-product-image-preview').innerHTML = '';
}

async function deleteProduct(productId) {
    if (!confirm('Apakah Anda yakin ingin menghapus produk ini?')) return;
    
    try {
        await db.collection('products').doc(productId).delete();
        alert('Produk berhasil dihapus!');
        loadProducts();
        
        // Log activity
        logAdminActivity('delete_product', `Deleted product ID: ${productId}`);
        
    } catch (error) {
        console.error('Error deleting product:', error);
        alert('Gagal menghapus produk');
    }
}

// ORDER MANAGEMENT
async function loadOrders() {
    try {
        const ordersSnapshot = await db.collection('orders')
            .orderBy('createdAt', 'desc')
            .get();
        
        const tableBody = document.getElementById('orders-table');
        tableBody.innerHTML = '';
        
        if (ordersSnapshot.empty) {
            tableBody.innerHTML = `
                <tr>
                    <td colspan="6" style="text-align: center; padding: 20px;">
                        Belum ada pesanan
                    </td>
                </tr>
            `;
            return;
        }
        
        ordersSnapshot.forEach(doc => {
            const order = doc.data();
            const orderDate = order.createdAt?.toDate() || new Date();
            
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${doc.id.substring(0, 8)}</td>
                <td>${order.customerName || 'Tidak ada nama'}</td>
                <td>Rp ${order.total?.toLocaleString('id-ID') || '0'}</td>
                <td>
                    <span class="status-badge status-${order.status || 'pending'}">
                        ${getOrderStatusText(order.status)}
                    </span>
                </td>
                <td>${orderDate.toLocaleDateString('id-ID')}</td>
                <td>
                    <div class="action-buttons">
                        <button class="action-btn view" onclick="viewOrderDetail('${doc.id}')">
                            <i class="fas fa-eye"></i>
                        </button>
                        ${adminPermissions.orders ? `
                            <button class="action-btn edit" onclick="updateOrderStatusPrompt('${doc.id}')">
                                <i class="fas fa-edit"></i>
                            </button>
                            <button class="action-btn edit" onclick="showTrackingModal('${doc.id}')">
                                <i class="fas fa-truck"></i>
                            </button>
                        ` : ''}
                    </div>
                </td>
            `;
            
            tableBody.appendChild(row);
        });
        
    } catch (error) {
        console.error('Error loading orders:', error);
    }
}

async function viewOrderDetail(orderId) {
    try {
        const doc = await db.collection('orders').doc(orderId).get();
        
        if (!doc.exists) {
            alert('Pesanan tidak ditemukan');
            return;
        }
        
        const order = doc.data();
        const orderDate = order.createdAt?.toDate() || new Date();
        
        let itemsHtml = '';
        if (order.items && Array.isArray(order.items)) {
            order.items.forEach(item => {
                itemsHtml += `
                    <div style="display: flex; margin-bottom: 10px; padding: 10px; background: #f9f9f9; border-radius: 4px;">
                        <img src="${item.image || 'images/placeholder.jpg'}" 
                             style="width: 50px; height: 50px; object-fit: cover; margin-right: 10px; border-radius: 4px;">
                        <div>
                            <strong>${item.name}</strong><br>
                            ${item.quantity} x Rp ${item.price?.toLocaleString('id-ID') || '0'}
                        </div>
                    </div>
                `;
            });
        }
        
        const modalContent = document.getElementById('order-detail-content');
        modalContent.innerHTML = `
            <div style="margin-bottom: 20px;">
                <strong>ID Pesanan:</strong> ${orderId}<br>
                <strong>Tanggal:</strong> ${orderDate.toLocaleString('id-ID')}<br>
                <strong>Pelanggan:</strong> ${order.customerName || '-'}<br>
                <strong>Email:</strong> ${order.customerEmail || '-'}<br>
                <strong>Telepon:</strong> ${order.customerPhone || '-'}<br>
                <strong>Alamat:</strong> ${order.shippingAddress || '-'}
            </div>
            
            <div style="margin-bottom: 20px;">
                <strong>Status:</strong> 
                <span class="status-badge status-${order.status || 'pending'}">
                    ${getOrderStatusText(order.status)}
                </span><br>
                <strong>Metode Pembayaran:</strong> ${order.paymentMethod || '-'}<br>
                <strong>Total:</strong> Rp ${order.total?.toLocaleString('id-ID') || '0'}
            </div>
            
            <div style="margin-bottom: 20px;">
                <strong>Item Pesanan:</strong>
                ${itemsHtml || '<p>Tidak ada item</p>'}
            </div>
            
            ${order.paymentProof ? `
                <div style="margin-bottom: 20px;">
                    <strong>Bukti Pembayaran:</strong><br>
                    <a href="${order.paymentProof}" target="_blank" style="color: #3498db;">
                        Lihat bukti pembayaran
                    </a>
                </div>
            ` : ''}
        `;
        
        document.getElementById('order-detail-modal').style.display = 'flex';
        
    } catch (error) {
        console.error('Error loading order details:', error);
        alert('Gagal memuat detail pesanan');
    }
}

async function updateOrderStatusPrompt(orderId) {
    const newStatus = prompt('Masukkan status baru (pending/paid/processing/shipped/delivered/cancelled):');
    
    if (!newStatus) return;
    
    const validStatuses = ['pending', 'paid', 'processing', 'shipped', 'delivered', 'cancelled'];
    if (!validStatuses.includes(newStatus.toLowerCase())) {
        alert('Status tidak valid!');
        return;
    }
    
    try {
        await db.collection('orders').doc(orderId).update({
            status: newStatus.toLowerCase(),
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        });
        
        alert('Status pesanan berhasil diperbarui!');
        
        // Reload orders
        if (currentTab === 'dashboard') loadRecentOrders();
        if (currentTab === 'orders') loadOrders();
        
        // Log activity
        logAdminActivity('update_order', `Updated order ${orderId} to ${newStatus}`);
        
    } catch (error) {
        console.error('Error updating order status:', error);
        alert('Gagal memperbarui status pesanan');
    }
}

function showTrackingModal(orderId) {
    document.getElementById('tracking-order-id').value = orderId;
    document.getElementById('tracking-modal').style.display = 'flex';
}

async function handleTrackingUpdate(e) {
    e.preventDefault();
    
    const orderId = document.getElementById('tracking-order-id').value;
    const status = document.getElementById('tracking-status').value;
    const description = document.getElementById('tracking-description').value;
    const trackingNumber = document.getElementById('tracking-number').value;
    
    if (!status || !description) {
        alert('Harap isi status dan deskripsi');
        return;
    }
    
    const btn = e.target.querySelector('button[type="submit"]');
    const originalText = btn.innerHTML;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Menyimpan...';
    btn.disabled = true;
    
    try {
        // Save tracking update
        const trackingData = {
            orderId: orderId,
            status: status,
            description: description,
            trackingNumber: trackingNumber,
            updatedBy: currentAdmin.email,
            createdAt: firebase.firestore.FieldValue.serverTimestamp()
        };
        
        await db.collection('tracking_updates').add(trackingData);
        
        // Also update order status if different from current
        const orderDoc = await db.collection('orders').doc(orderId).get();
        const currentStatus = orderDoc.data()?.status;
        
        if (status !== currentStatus) {
            await db.collection('orders').doc(orderId).update({
                status: status,
                updatedAt: firebase.firestore.FieldValue.serverTimestamp()
            });
        }
        
        alert('Update tracking berhasil disimpan!');
        document.getElementById('tracking-modal').style.display = 'none';
        e.target.reset();
        
        // Reload orders
        if (currentTab === 'dashboard') loadRecentOrders();
        if (currentTab === 'orders') loadOrders();
        
        // Log activity
        logAdminActivity('update_tracking', `Updated tracking for order ${orderId}`);
        
    } catch (error) {
        console.error('Error saving tracking update:', error);
        alert('Gagal menyimpan update tracking');
    } finally {
        btn.innerHTML = originalText;
        btn.disabled = false;
    }
}

// PAYMENT METHODS
async function loadPaymentMethods() {
    try {
        const paymentsSnapshot = await db.collection('payment_methods')
            .orderBy('createdAt', 'desc')
            .get();
        
        const tableBody = document.getElementById('payment-methods-table');
        tableBody.innerHTML = '';
        
        if (paymentsSnapshot.empty) {
            tableBody.innerHTML = `
                <tr>
                    <td colspan="6" style="text-align: center; padding: 20px;">
                        Belum ada metode pembayaran
                    </td>
                </tr>
            `;
            return;
        }
        
        paymentsSnapshot.forEach(doc => {
            const payment = doc.data();
            
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${payment.type === 'qris' ? 'QRIS' : 'Bank Transfer'}</td>
                <td>${payment.name}</td>
                <td>${payment.account}</td>
                <td>${payment.accountName || '-'}</td>
                <td>
                    <span class="status-badge ${payment.isActive ? 'status-active' : 'status-pending'}">
                        ${payment.isActive ? 'Aktif' : 'Nonaktif'}
                    </span>
                </td>
                <td>
                    ${payment.qrCode ? `
                        <button class="action-btn view" onclick="viewQRCode('${payment.qrCode}')">
                            <i class="fas fa-qrcode"></i>
                        </button>
                    ` : ''}
                    <button class="action-btn delete" onclick="deletePaymentMethod('${doc.id}')">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            `;
            
            tableBody.appendChild(row);
        });
        
    } catch (error) {
        console.error('Error loading payment methods:', error);
    }
}

async function handleAddPayment(e) {
    e.preventDefault();
    
    if (!adminPermissions.payments) {
        alert('Anda tidak memiliki izin untuk menambah metode pembayaran.');
        return;
    }
    
    const type = document.getElementById('payment-type').value;
    const name = document.getElementById('payment-name').value;
    const account = document.getElementById('payment-account').value;
    const accountName = document.getElementById('payment-account-name').value;
    const qrFile = document.getElementById('payment-qr').files[0];
    
    if (!type || !name || !account || !accountName) {
        alert('Harap isi semua field!');
        return;
    }
    
    if (type === 'qris' && !qrFile) {
        alert('Untuk QRIS, harap upload gambar QR Code');
        return;
    }
    
    const btn = e.target.querySelector('button[type="submit"]');
    const originalText = btn.innerHTML;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Menyimpan...';
    btn.disabled = true;
    
    try {
        let qrCodeUrl = '';
        
        // Upload QR code if exists
        if (qrFile) {
            const storageRef = storage.ref('qr_codes/' + Date.now() + '_' + qrFile.name);
            await storageRef.put(qrFile);
            qrCodeUrl = await storageRef.getDownloadURL();
        }
        
        // Save payment method
        const paymentData = {
            type: type,
            name: name,
            account: account,
            accountName: accountName,
            qrCode: qrCodeUrl,
            isActive: true,
            createdAt: firebase.firestore.FieldValue.serverTimestamp()
        };
        
        await db.collection('payment_methods').add(paymentData);
        
        alert('Metode pembayaran berhasil ditambahkan!');
        e.target.reset();
        document.getElementById('qr-preview').innerHTML = '';
        document.getElementById('qr-upload-row').style.display = 'none';
        
        // Reload payment methods
        loadPaymentMethods();
        
        // Log activity
        logAdminActivity('add_payment', `Added payment method: ${name}`);
        
    } catch (error) {
        console.error('Error adding payment method:', error);
        alert('Gagal menambahkan metode pembayaran: ' + error.message);
    } finally {
        btn.innerHTML = originalText;
        btn.disabled = false;
    }
}

function viewQRCode(qrCodeUrl) {
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.style.display = 'flex';
    modal.innerHTML = `
        <div class="modal-content">
            <span class="close-modal" onclick="this.parentElement.parentElement.style.display='none'">&times;</span>
            <h3>QR Code</h3>
            <img src="${qrCodeUrl}" alt="QR Code" style="max-width: 300px; margin: 20px auto; display: block;">
            <p style="text-align: center;">Scan untuk pembayaran</p>
        </div>
    `;
    
    document.body.appendChild(modal);
    
    modal.addEventListener('click', function(e) {
        if (e.target === this) {
            this.style.display = 'none';
        }
    });
}

async function deletePaymentMethod(paymentId) {
    if (!confirm('Apakah Anda yakin ingin menghapus metode pembayaran ini?')) return;
    
    try {
        await db.collection('payment_methods').doc(paymentId).delete();
        alert('Metode pembayaran berhasil dihapus!');
        loadPaymentMethods();
        
        // Log activity
        logAdminActivity('delete_payment', `Deleted payment method ID: ${paymentId}`);
        
    } catch (error) {
        console.error('Error deleting payment method:', error);
        alert('Gagal menghapus metode pembayaran');
    }
}

// ADMIN MANAGEMENT (Super Admin Only)
async function loadAdmins() {
    if (adminLevel !== 'super_admin') return;
    
    try {
        const adminsSnapshot = await db.collection('users')
            .where('role', 'in', ['admin', 'super_admin'])
            .get();
        
        const tableBody = document.getElementById('admins-table');
        tableBody.innerHTML = '';
        
        if (adminsSnapshot.empty) {
            tableBody.innerHTML = `
                <tr>
                    <td colspan="6" style="text-align: center; padding: 20px;">
                        Belum ada admin
                    </td>
                </tr>
            `;
            return;
        }
        
        adminsSnapshot.forEach(doc => {
            const admin = doc.data();
            const lastLogin = admin.lastLogin?.toDate();
            
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${admin.name}</td>
                <td>${admin.email}</td>
                <td>
                    <span class="status-badge ${admin.level === 'super_admin' ? 'status-delivered' : 'status-active'}">
                        ${admin.level || 'admin'}
                    </span>
                </td>
                <td>
                    <span class="status-badge ${admin.status === 'active' ? 'status-active' : 'status-cancelled'}">
                        ${admin.status || 'active'}
                    </span>
                </td>
                <td>${lastLogin ? lastLogin.toLocaleDateString('id-ID') : 'Belum pernah'}</td>
                <td>
                    ${admin.email !== currentAdmin.email ? `
                        <button class="action-btn edit" onclick="editAdmin('${doc.id}')">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="action-btn delete" onclick="suspendAdmin('${doc.id}')">
                            <i class="fas fa-ban"></i>
                        </button>
                    ` : '-'}
                </td>
            `;
            
            tableBody.appendChild(row);
        });
        
    } catch (error) {
        console.error('Error loading admins:', error);
    }
}

async function suspendAdmin(adminId) {
    if (adminLevel !== 'super_admin') {
        alert('Hanya super admin yang dapat menangguhkan admin lain.');
        return;
    }
    
    if (!confirm('Apakah Anda yakin ingin menangguhkan admin ini?')) return;
    
    try {
        await db.collection('users').doc(adminId).update({
            status: 'suspended',
            suspendedAt: firebase.firestore.FieldValue.serverTimestamp(),
            suspendedBy: currentAdmin.email
        });
        
        alert('Admin berhasil ditangguhkan!');
        loadAdmins();
        
        // Log activity
        logAdminActivity('suspend_admin', `Suspended admin ID: ${adminId}`);
        
    } catch (error) {
        console.error('Error suspending admin:', error);
        alert('Gagal menangguhkan admin');
    }
}

// UTILITY FUNCTIONS
function getCategoryName(category) {
    const categories = {
        'elektronik': 'Elektronik',
        'fashion': 'Fashion',
        'rumah-tangga': 'Rumah Tangga',
        'olahraga': 'Olahraga',
        'hobi': 'Hobi',
        'makanan': 'Makanan & Minuman',
        'kecantikan': 'Kecantikan',
        'lainnya': 'Lainnya'
    };
    
    return categories[category] || category;
}

function getOrderStatusText(status) {
    const statusMap = {
        'pending': 'Menunggu Pembayaran',
        'paid': 'Sudah Dibayar',
        'processing': 'Sedang Diproses',
        'shipped': 'Dalam Pengiriman',
        'delivered': 'Terkirim',
        'cancelled': 'Dibatalkan'
    };
    
    return statusMap[status] || status;
}

function getActivityText(action) {
    const actionMap = {
        'login': 'Login ke sistem',
        'logout': 'Logout dari sistem',
        'add_product': 'Menambah produk',
        'edit_product': 'Mengedit produk',
        'delete_product': 'Menghapus produk',
        'update_order': 'Memperbarui pesanan',
        'update_tracking': 'Memperbarui tracking',
        'add_payment': 'Menambah metode pembayaran',
        'delete_payment': 'Menghapus metode pembayaran',
        'suspend_admin': 'Menangguhkan admin'
    };
    
    return actionMap[action] || action;
}

function updateLastLogin(userId) {
    db.collection('users').doc(userId).update({
        lastLogin: firebase.firestore.FieldValue.serverTimestamp()
    })
    .catch((error) => {
        console.error('Error updating last login:', error);
    });
}

function logAdminActivity(action, details) {
    const logData = {
        action: action,
        email: currentAdmin.email,
        level: adminLevel,
        details: details,
        timestamp: firebase.firestore.FieldValue.serverTimestamp()
    };
    
    db.collection('admin_logs').add(logData)
        .catch((error) => {
            console.error('Error logging activity:', error);
        });
}