// Inisialisasi
document.addEventListener('DOMContentLoaded', function() {
    // Cek status login
    checkAuthStatus();
    
    // Load produk
    loadProducts();
    
    // Event Listeners
    setupEventListeners();
    
    // Update cart count
    updateCartCount();
});

// Setup Event Listeners
function setupEventListeners() {
    // Modal login/register
    const loginBtn = document.getElementById('login-btn');
    const registerBtn = document.getElementById('register-btn');
    const showRegister = document.getElementById('show-register');
    const showLogin = document.getElementById('show-login');
    const closeModals = document.querySelectorAll('.close-modal');
    const modals = document.querySelectorAll('.modal');
    
    if (loginBtn) loginBtn.addEventListener('click', () => showModal('login-modal'));
    if (registerBtn) registerBtn.addEventListener('click', () => showModal('register-modal'));
    if (showRegister) showRegister.addEventListener('click', (e) => {
        e.preventDefault();
        hideModal('login-modal');
        showModal('register-modal');
    });
    if (showLogin) showLogin.addEventListener('click', (e) => {
        e.preventDefault();
        hideModal('register-modal');
        showModal('login-modal');
    });
    
    closeModals.forEach(closeBtn => {
        closeBtn.addEventListener('click', function() {
            this.closest('.modal').style.display = 'none';
        });
    });
    
    modals.forEach(modal => {
        modal.addEventListener('click', function(e) {
            if (e.target === this) {
                this.style.display = 'none';
            }
        });
    });
    
    // Login form
    const loginForm = document.getElementById('login-form');
    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }
    
    // Register form
    const registerForm = document.getElementById('register-form');
    if (registerForm) {
        registerForm.addEventListener('submit', handleRegister);
    }
    
    // Logout
    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', handleLogout);
    }
    
    // Menu toggle mobile
    const menuToggle = document.querySelector('.menu-toggle');
    if (menuToggle) {
        menuToggle.addEventListener('click', function() {
            document.querySelector('.nav-menu').classList.toggle('active');
        });
    }
}

// Modal Functions
function showModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) modal.style.display = 'flex';
}

function hideModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) modal.style.display = 'none';
}

// Authentication Functions
function handleLogin(e) {
    e.preventDefault();
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;
    
    auth.signInWithEmailAndPassword(email, password)
        .then((userCredential) => {
            alert('Login berhasil!');
            hideModal('login-modal');
            checkAuthStatus();
        })
        .catch((error) => {
            alert('Login gagal: ' + error.message);
        });
}

function handleRegister(e) {
    e.preventDefault();
    const name = document.getElementById('register-name').value;
    const email = document.getElementById('register-email').value;
    const password = document.getElementById('register-password').value;
    const confirmPassword = document.getElementById('register-confirm').value;
    
    if (password !== confirmPassword) {
        alert('Password tidak cocok!');
        return;
    }
    
    auth.createUserWithEmailAndPassword(email, password)
        .then((userCredential) => {
            // Simpan data user tambahan
            const user = userCredential.user;
            return db.collection('users').doc(user.uid).set({
                name: name,
                email: email,
                createdAt: firebase.firestore.FieldValue.serverTimestamp(),
                role: 'user'
            });
        })
        .then(() => {
            alert('Registrasi berhasil!');
            hideModal('register-modal');
            showModal('login-modal');
        })
        .catch((error) => {
            alert('Registrasi gagal: ' + error.message);
        });
}

function handleLogout() {
    auth.signOut().then(() => {
        alert('Logout berhasil!');
        checkAuthStatus();
    });
}

function checkAuthStatus() {
    auth.onAuthStateChanged((user) => {
        const loginBtn = document.getElementById('login-btn');
        const registerBtn = document.getElementById('register-btn');
        const logoutBtn = document.getElementById('logout-btn');
        const adminLink = document.getElementById('admin-link');
        
        if (user) {
            // User logged in
            if (loginBtn) loginBtn.style.display = 'none';
            if (registerBtn) registerBtn.style.display = 'none';
            if (logoutBtn) logoutBtn.style.display = 'block';
            
            // Check if user is admin
            db.collection('users').doc(user.uid).get()
                .then((doc) => {
                    if (doc.exists && doc.data().role === 'admin') {
                        if (adminLink) adminLink.style.display = 'block';
                    }
                });
        } else {
            // User not logged in
            if (loginBtn) loginBtn.style.display = 'block';
            if (registerBtn) registerBtn.style.display = 'block';
            if (logoutBtn) logoutBtn.style.display = 'none';
            if (adminLink) adminLink.style.display = 'none';
        }
    });
}

// Product Functions
function loadProducts() {
    const productContainer = document.getElementById('product-container');
    if (!productContainer) return;
    
    db.collection('products').where('stock', '>', 0).limit(12).get()
        .then((querySnapshot) => {
            productContainer.innerHTML = '';
            
            if (querySnapshot.empty) {
                productContainer.innerHTML = '<p>Belum ada produk tersedia.</p>';
                return;
            }
            
            querySnapshot.forEach((doc) => {
                const product = doc.data();
                product.id = doc.id;
                
                const productCard = createProductCard(product);
                productContainer.appendChild(productCard);
            });
        })
        .catch((error) => {
            console.error('Error loading products:', error);
            productContainer.innerHTML = '<p>Error memuat produk.</p>';
        });
}

function createProductCard(product) {
    const card = document.createElement('div');
    card.className = 'product-card';
    card.innerHTML = `
        <div class="product-image">
            <img src="${product.image || 'images/placeholder.jpg'}" alt="${product.name}">
        </div>
        <div class="product-info">
            <h3 class="product-title">${product.name}</h3>
            <p class="product-price">Rp ${product.price.toLocaleString('id-ID')}</p>
            <p class="product-stock">Stok: ${product.stock}</p>
            <div class="product-actions">
                <button class="btn btn-small add-to-cart" data-id="${product.id}">
                    <i class="fas fa-cart-plus"></i> Keranjang
                </button>
                <button class="btn btn-small btn-outline add-to-wishlist" data-id="${product.id}">
                    <i class="far fa-heart"></i> Wishlist
                </button>
            </div>
        </div>
    `;
    
    // Add event listeners to buttons
    card.querySelector('.add-to-cart').addEventListener('click', () => addToCart(product.id));
    card.querySelector('.add-to-wishlist').addEventListener('click', () => addToWishlist(product.id));
    
    return card;
}

// Cart Functions
function addToCart(productId) {
    if (!auth.currentUser) {
        alert('Silakan login terlebih dahulu!');
        showModal('login-modal');
        return;
    }
    
    const userId = auth.currentUser.uid;
    const cartRef = db.collection('carts').doc(`${userId}_${productId}`);
    
    cartRef.get()
        .then((doc) => {
            if (doc.exists) {
                // Update quantity
                const currentQty = doc.data().quantity || 1;
                return cartRef.update({
                    quantity: currentQty + 1,
                    updatedAt: firebase.firestore.FieldValue.serverTimestamp()
                });
            } else {
                // Add new item
                return cartRef.set({
                    userId: userId,
                    productId: productId,
                    quantity: 1,
                    addedAt: firebase.firestore.FieldValue.serverTimestamp()
                });
            }
        })
        .then(() => {
            alert('Produk ditambahkan ke keranjang!');
            updateCartCount();
        })
        .catch((error) => {
            console.error('Error adding to cart:', error);
            alert('Gagal menambahkan ke keranjang.');
        });
}

function updateCartCount() {
    if (!auth.currentUser) {
        document.querySelectorAll('.cart-count').forEach(el => el.textContent = '0');
        return;
    }
    
    const userId = auth.currentUser.uid;
    db.collection('carts').where('userId', '==', userId).get()
        .then((querySnapshot) => {
            const count = querySnapshot.size;
            document.querySelectorAll('.cart-count').forEach(el => el.textContent = count);
        })
        .catch((error) => {
            console.error('Error updating cart count:', error);
        });
}

function addToWishlist(productId) {
    if (!auth.currentUser) {
        alert('Silakan login terlebih dahulu!');
        showModal('login-modal');
        return;
    }
    
    const userId = auth.currentUser.uid;
    const wishlistRef = db.collection('wishlists').doc(`${userId}_${productId}`);
    
    wishlistRef.set({
        userId: userId,
        productId: productId,
        addedAt: firebase.firestore.FieldValue.serverTimestamp()
    })
    .then(() => {
        alert('Produk ditambahkan ke wishlist!');
    })
    .catch((error) => {
        console.error('Error adding to wishlist:', error);
        alert('Gagal menambahkan ke wishlist.');
    });
}

// Format currency
function formatCurrency(amount) {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0
    }).format(amount);
}