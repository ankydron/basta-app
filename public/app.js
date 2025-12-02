const socket = io();
let currentUser = null;
let allBooks = [];
let currentFilter = 'all';
let currentChatBookId = null;

// --- Auth & Navigation ---

function skipLogin() {
    currentUser = null;
    showMainApp();
}

function showLogin() {
    document.getElementById('auth-view').classList.remove('hidden');
    document.getElementById('app-view').classList.add('hidden');

    // Toggle cards
    document.querySelector('.auth-card:not(#register-card)').classList.remove('hidden');
    document.getElementById('register-card').classList.add('hidden');
}

function showRegister() {
    document.querySelector('.auth-card:not(#register-card)').classList.add('hidden');
    document.getElementById('register-card').classList.remove('hidden');
}

// Event Listeners for Auth Switch
document.getElementById('show-register').addEventListener('click', (e) => {
    e.preventDefault();
    showRegister();
});

document.getElementById('show-login').addEventListener('click', (e) => {
    e.preventDefault();
    showLogin();
});

// Login Form Submit
document.getElementById('login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;

    try {
        const response = await fetch('/api/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });

        const data = await response.json();
        if (response.ok) {
            currentUser = data.user;
            localStorage.setItem('token', data.token);
            localStorage.setItem('user', JSON.stringify(data.user));
            showMainApp();
        } else {
            alert(data.error);
        }
    } catch (error) {
        console.error(error);
        alert('Login failed. Please try again.');
    }
});

// Register Form Submit
document.getElementById('register-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const userData = {
        name: document.getElementById('reg-name').value,
        email: document.getElementById('reg-email').value,
        password: document.getElementById('reg-password').value,
        school: document.getElementById('reg-college').value,
        city: document.getElementById('reg-city').value,
        class: document.getElementById('reg-class').value,
        studentId: document.getElementById('reg-student-id').value
    };

    try {
        const response = await fetch('/api/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(userData)
        });

        const data = await response.json();
        if (response.ok) {
            alert('🎉 Welcome to Basta! Login to start exchanging books.');
            showLogin();
        } else {
            alert(data.error);
        }
    } catch (error) {
        console.error(error);
        alert('Registration failed. Please try again.');
    }
});

function showMainApp() {
    document.getElementById('auth-view').classList.add('hidden');
    document.getElementById('app-view').classList.remove('hidden');

    const logoutBtn = document.getElementById('logout-btn');
    const sellBtn = document.getElementById('sell-btn');
    const profileBtn = document.getElementById('profile-btn');

    if (currentUser) {
        document.getElementById('user-name-display').textContent = currentUser.name;
        document.getElementById('user-campus-display').textContent = `${currentUser.school} • ${currentUser.city}`;

        logoutBtn.textContent = 'Logout';
        logoutBtn.onclick = logout;
        sellBtn.style.display = 'inline-flex';
        profileBtn.style.display = 'inline-flex';
    } else {
        document.getElementById('user-name-display').textContent = 'Guest';
        document.getElementById('user-campus-display').textContent = 'Viewing as guest';

        logoutBtn.textContent = 'Login';
        logoutBtn.onclick = logout;
        sellBtn.style.display = 'none'; // Guests can't sell
        profileBtn.style.display = 'none';
    }

    loadBooks();
}

function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    currentUser = null;
    showLogin();
}

// --- Books Logic ---

async function loadBooks(query = '', sellerId = null) {
    try {
        let url = '/api/books';
        const params = new URLSearchParams();

        if (sellerId) {
            params.append('seller_id', sellerId);
        } else if (currentUser && currentFilter === 'my-school') {
            params.append('school', currentUser.school);
            params.append('city', currentUser.city);
        }

        if (query) {
            params.append('q', query);
        }

        // Add category filter to database query
        if (currentFilter && currentFilter !== 'all' && currentFilter !== 'my-school') {
            params.append('subject', currentFilter);
        }

        if (Array.from(params).length > 0) {
            url += `?${params.toString()}`;
        }

        const response = await fetch(url);
        allBooks = await response.json();
        displayBooks();
        
        // Update search results count
        updateSearchResults(query, allBooks.length);
    } catch (error) {
        console.error('Error loading books:', error);
        document.getElementById('book-grid').innerHTML = '<div class="empty-state">[ ! ] Error loading student books.</div>';
    }
}

function updateSearchResults(query, count) {
    const searchInput = document.getElementById('search-input');
    if (query) {
        searchInput.placeholder = `Found ${count} books for "${query}"`;
        setTimeout(() => {
            searchInput.placeholder = 'Search books...';
        }, 3000);
    }
}

function displayBooks() {
    const bookGrid = document.getElementById('book-grid');
    bookGrid.innerHTML = '';

    if (allBooks.length === 0) {
        bookGrid.innerHTML = `
            <div class="empty-state">
                [ ! ] No books found.<br>
                <span style="color: #2e8b57;">>> List your old books to help other students! <<</span>
            </div>`;
        return;
    }

    allBooks.forEach(book => {
        const isSchoolmate = currentUser ? book.school === currentUser.school : false;
        const isCitymate = currentUser ? book.city === currentUser.city : false;
        const isRelevant = book.relevanceScore > 0;

        const bookCard = document.createElement('div');
        bookCard.className = `book-card ${isRelevant ? 'search-match' : ''}`;
        bookCard.onclick = () => showBookDetails(book);

        const imageHtml = book.imageUrl
            ? `<div style="height: 200px; margin: -1rem -1rem 1rem -1rem; overflow: hidden; border-bottom: 2px solid #5c1898;"><img src="${book.imageUrl}" style="width: 100%; height: 100%; object-fit: cover;"></div>`
            : `<div style="height: 200px; margin: -1rem -1rem 1rem -1rem; background: #2a0e45; display: flex; align-items: center; justify-content: center; font-size: 3rem; border-bottom: 2px solid #5c1898;">📚</div>`;

        const isNCERT = book.author && book.author.toLowerCase().includes('ncert');
        
        bookCard.innerHTML = `
            ${imageHtml}
            <div class="book-title">${book.title}</div>
            <div class="book-meta">${book.author} • ${book.class || 'N/A'}</div>
            <div style="display: flex; justify-content: space-between; align-items: center; margin-top: auto;">
                <div class="book-price">${book.price === 0 ? '🎁 FREE' : '₹' + book.price}</div>
                <div>
                    ${isNCERT ? '<span class="ncert-badge">📚 NCERT</span>' : ''}
                    ${isRelevant ? '<span class="search-badge">🔍 Match</span>' : ''}
                    ${isSchoolmate ? '<span class="campus-badge">🏫 Campus</span>' : ''}
                    ${isCitymate ? '<span class="priority-badge">📍 City</span>' : ''}
                </div>
            </div>
        `;
        bookGrid.appendChild(bookCard);
    });
}

// --- Filters ---
document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentFilter = btn.dataset.category;
        
        // Always reload from database with filter
        loadBooks(document.getElementById('search-input').value);
    });
});

// --- Search ---
let searchTimeout;
document.getElementById('search-input').addEventListener('input', (e) => {
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(() => {
        loadBooks(e.target.value);
    }, 300);
});

// --- Add Book Modal ---
document.getElementById('sell-btn').addEventListener('click', () => {
    document.getElementById('add-book-modal').classList.remove('hidden');
});

document.getElementById('close-add-book').addEventListener('click', () => {
    document.getElementById('add-book-modal').classList.add('hidden');
});

document.getElementById('add-book-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!currentUser) return;

    const submitBtn = e.target.querySelector('button[type="submit"]');
    const originalText = submitBtn.textContent;
    submitBtn.textContent = 'Adding...';
    submitBtn.disabled = true;

    const formData = new FormData();
    formData.append('image', document.getElementById('book-image').files[0]);
    formData.append('title', document.getElementById('book-title').value);
    formData.append('author', document.getElementById('book-author').value);
    formData.append('class', document.getElementById('book-class').value);
    formData.append('price', document.getElementById('book-price').value);
    formData.append('subject', document.getElementById('book-category').value);
    formData.append('condition', document.getElementById('book-condition').value);
    formData.append('sellerId', currentUser.id);
    formData.append('school', currentUser.school);
    formData.append('city', currentUser.city);

    try {
        const response = await fetch('/api/books', {
            method: 'POST',
            body: formData
        });

        if (response.ok) {
            // Show success notification
            const notification = document.createElement('div');
            notification.textContent = '🎉 Book added! Now visible to all students.';
            notification.style.cssText = `
                position: fixed; top: 20px; left: 50%; transform: translateX(-50%);
                background: #2e8b57; color: white; padding: 1rem; border-radius: 8px;
                font-family: 'Press Start 2P', monospace; font-size: 10px; z-index: 1000;
            `;
            document.body.appendChild(notification);
            setTimeout(() => notification.remove(), 3000);
            
            document.getElementById('add-book-modal').classList.add('hidden');
            document.getElementById('add-book-form').reset();
            loadBooks();
        } else {
            throw new Error('Failed to add book');
        }
    } catch (error) {
        console.error(error);
        alert('Error listing book.');
    } finally {
        submitBtn.textContent = originalText;
        submitBtn.disabled = false;
    }
});

// --- Product Details Modal ---
function showBookDetails(book) {
    const modal = document.getElementById('product-modal');
    document.getElementById('modal-book-image').src = book.imageUrl || '';
    document.getElementById('modal-book-title').textContent = book.title;
    document.getElementById('modal-book-price').textContent = book.price === 0 ? '🎁 FREE' : '₹' + book.price;
    document.getElementById('modal-book-category').textContent = book.subject;
    document.getElementById('modal-book-condition').textContent = book.condition;
    document.getElementById('modal-seller-name').textContent = book.sellerName || 'Unknown Seller';
    document.getElementById('modal-seller-campus').textContent = `${book.school}, ${book.city}`;

    // Chat Setup
    currentChatBookId = book._id;
    const chatBtn = document.getElementById('chat-seller-btn');

    if (currentUser && book.sellerId === currentUser.id) {
        chatBtn.textContent = 'Manage My Listing';
        chatBtn.onclick = () => alert('Manage your book listing - feature coming soon!');
    } else {
        chatBtn.textContent = 'Message Seller';
        chatBtn.onclick = initiateChat;
    }

    modal.classList.remove('hidden');
}

document.getElementById('close-product').addEventListener('click', () => {
    document.getElementById('product-modal').classList.add('hidden');
});

// --- Chat ---
async function initiateChat() {
    if (!currentUser) {
        alert('Please login to contact other students.');
        return;
    }
    document.getElementById('product-modal').classList.add('hidden');
    document.getElementById('chat-widget').classList.remove('hidden');

    socket.emit('join-chat', currentChatBookId);
    loadChatHistory();
}

document.getElementById('close-chat').addEventListener('click', () => {
    document.getElementById('chat-widget').classList.add('hidden');
});

async function loadChatHistory() {
    const chatMessages = document.getElementById('chat-messages');
    chatMessages.innerHTML = '<div style="text-align: center; color: #666;">Loading...</div>';

    try {
        const response = await fetch(`/api/chats/${currentChatBookId}`);
        const messages = await response.json();
        chatMessages.innerHTML = '';

        messages.forEach(msg => {
            appendMessage(msg.message, msg.sender_id === currentUser.id ? 'sent' : 'received');
        });
    } catch (error) {
        console.error(error);
    }
}

document.getElementById('chat-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = document.getElementById('chat-input');
    const message = input.value.trim();

    if (message) {
        appendMessage(message, 'sent');
        socket.emit('send-message', {
            bookId: currentChatBookId,
            message: message,
            senderId: currentUser.id
        });
        input.value = '';
    }
});

function appendMessage(text, type) {
    const div = document.createElement('div');
    div.className = `message ${type}`;
    div.textContent = text;
    document.getElementById('chat-messages').appendChild(div);
    document.getElementById('chat-messages').scrollTop = document.getElementById('chat-messages').scrollHeight;
}

socket.on('new-message', (data) => {
    if (data.senderId !== currentUser.id) {
        appendMessage(data.message, 'received');
    }
});

// Listen for new books added by other users
socket.on('new-book-added', (newBook) => {
    // Add to current books array
    allBooks.unshift(newBook);
    
    // Animate live indicator
    const liveIndicator = document.getElementById('live-indicator');
    if (liveIndicator) {
        liveIndicator.style.animation = 'none';
        liveIndicator.style.background = 'rgba(46, 139, 87, 0.3)';
        liveIndicator.style.padding = '0.5rem';
        liveIndicator.style.borderRadius = '20px';
        setTimeout(() => {
            liveIndicator.style.background = 'transparent';
            liveIndicator.style.padding = '0';
        }, 2000);
    }
    
    // Show notification
    showBookNotification(newBook);
    
    // Refresh display if on main page
    if (document.getElementById('book-grid')) {
        displayBooks();
    }
});

function showBookNotification(book) {
    const notification = document.createElement('div');
    notification.className = 'book-notification';
    notification.innerHTML = `
        <div class="notification-content">
            <strong>📚 New Book Added!</strong><br>
            <span>${book.title}</span> by ${book.sellerName}<br>
            <small>${book.price === 0 ? 'FREE' : '₹' + book.price} • ${book.school}</small>
        </div>
    `;
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: linear-gradient(135deg, #5c1898, #2e8b57);
        color: white;
        padding: 1rem;
        border-radius: 8px;
        z-index: 1000;
        font-family: 'Press Start 2P', monospace;
        font-size: 8px;
        max-width: 300px;
        cursor: pointer;
        animation: slideIn 0.3s ease-out;
    `;
    
    // Click to view book
    notification.onclick = () => {
        showBookDetails(book);
        notification.remove();
    };
    
    document.body.appendChild(notification);
    
    // Auto remove after 5 seconds
    setTimeout(() => {
        if (notification.parentNode) {
            notification.remove();
        }
    }, 5000);
}

// Profile navigation
document.addEventListener('DOMContentLoaded', () => {
    const profileBtn = document.getElementById('profile-btn');
    if (profileBtn) {
        profileBtn.addEventListener('click', () => {
            window.location.href = '/profile';
        });
    }
});

// --- Initialization ---
window.onload = function () {
    // Check for Google OAuth redirect
    const urlParams = new URLSearchParams(window.location.search);
    const tokenFromUrl = urlParams.get('token');
    const userFromUrl = urlParams.get('user');
    
    if (tokenFromUrl && userFromUrl) {
        localStorage.setItem('token', tokenFromUrl);
        localStorage.setItem('user', userFromUrl);
        currentUser = JSON.parse(decodeURIComponent(userFromUrl));
        // Clean URL
        window.history.replaceState({}, document.title, window.location.pathname);
        showMainApp();
        return;
    }
    
    const token = localStorage.getItem('token');
    const user = localStorage.getItem('user');

    if (token && user) {
        currentUser = JSON.parse(user);
        showMainApp();
    } else {
        showLogin();
    }
    
    // Add skip login event listener
    setTimeout(() => {
        const skipBtn = document.getElementById('skip-login');
        if (skipBtn) {
            skipBtn.addEventListener('click', (e) => {
                e.preventDefault();
                skipLogin();
            });
        }
    }, 100);
};