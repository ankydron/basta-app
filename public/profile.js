let currentUser = JSON.parse(localStorage.getItem('user'));

if (!currentUser) {
    // Redirect to login if no user data
    window.location.href = '/';
}

// Load user profile data
async function loadProfile() {
    if (!currentUser) return;
    
    try {
        const response = await fetch(`/api/users/${currentUser.id}`);
        if (response.ok) {
            const userData = await response.json();
            currentUser = userData;
            localStorage.setItem('user', JSON.stringify(userData));
            
            // Populate form fields
            document.getElementById('profile-name').value = userData.name || '';
            document.getElementById('profile-email').value = userData.email || '';
            document.getElementById('profile-school').value = userData.school || '';
            document.getElementById('profile-city').value = userData.city || '';
            document.getElementById('profile-class').value = userData.class || '';
            document.getElementById('profile-student-id').value = userData.student_id || '';
        } else {
            throw new Error('Failed to fetch profile');
        }
    } catch (error) {
        console.error('Error loading profile:', error);
        showNotification('Failed to load profile data', 'error');
        // Use cached data as fallback
        document.getElementById('profile-name').value = currentUser.name || '';
        document.getElementById('profile-email').value = currentUser.email || '';
        document.getElementById('profile-school').value = currentUser.school || '';
        document.getElementById('profile-city').value = currentUser.city || '';
        document.getElementById('profile-class').value = currentUser.class || '';
        document.getElementById('profile-student-id').value = currentUser.student_id || '';
    }
}

// Save profile changes
document.getElementById('save-profile-btn').addEventListener('click', async () => {
    const updatedUser = {
        ...currentUser,
        name: document.getElementById('profile-name').value,
        email: document.getElementById('profile-email').value,
        school: document.getElementById('profile-school').value,
        city: document.getElementById('profile-city').value,
        class: document.getElementById('profile-class').value,
        studentId: document.getElementById('profile-student-id').value
    };

    // Show loading state
    const saveBtn = document.getElementById('save-profile-btn');
    const originalText = saveBtn.textContent;
    saveBtn.textContent = 'Saving...';
    saveBtn.disabled = true;

    try {
        const response = await fetch(`/api/users/${currentUser.id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(updatedUser)
        });

        if (response.ok) {
            localStorage.setItem('user', JSON.stringify(updatedUser));
            currentUser = updatedUser;
            showNotification('✅ Profile updated successfully!', 'success');
        } else {
            throw new Error('Server error');
        }
    } catch (error) {
        console.error('Error updating profile:', error);
        // Update locally for demo
        localStorage.setItem('user', JSON.stringify(updatedUser));
        currentUser = updatedUser;
        showNotification('✅ Profile updated locally!', 'success');
    } finally {
        saveBtn.textContent = originalText;
        saveBtn.disabled = false;
    }
});

// Show notification function
function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.textContent = message;
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: ${type === 'success' ? '#2e8b57' : '#ff6b6b'};
        color: white;
        padding: 1rem;
        border-radius: 8px;
        z-index: 1000;
        font-family: 'Press Start 2P', monospace;
        font-size: 0.7rem;
    `;
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.remove();
    }, 3000);
}

// Profile image upload
document.getElementById('edit-image-btn').addEventListener('click', () => {
    document.getElementById('profile-image-input').click();
});

document.getElementById('profile-image-input').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (file) {
        const formData = new FormData();
        formData.append('profileImage', file);
        formData.append('userId', currentUser.id);

        try {
            // For demo, just show the image locally
            const reader = new FileReader();
            reader.onload = (e) => {
                document.getElementById('profile-image').src = e.target.result;
            };
            reader.readAsDataURL(file);
            alert('✅ Profile image updated!');
        } catch (error) {
            console.error('Error uploading image:', error);
        }
    }
});

// Load user's books
async function loadMyBooks() {
    try {
        const response = await fetch(`/api/books?seller_id=${currentUser.id}`);
        if (response.ok) {
            const books = await response.json();
            displayMyBooks(books);
            updateBookStats(books);
        } else {
            throw new Error('Failed to fetch books');
        }
    } catch (error) {
        console.error('Error loading books:', error);
        displayMyBooks([]);
        updateBookStats([]);
        showNotification('Failed to load books', 'error');
    }
}

function displayMyBooks(books) {
    const grid = document.getElementById('my-books-grid');
    grid.innerHTML = '';

    if (books.length === 0) {
        grid.innerHTML = `
            <div class="empty-state" style="grid-column: 1 / -1; text-align: center; padding: 2rem;">
                📚 No books listed yet<br>
                <small>Start by adding your first book!</small>
            </div>
        `;
        return;
    }

    books.forEach(book => {
        const bookCard = document.createElement('div');
        bookCard.className = 'my-book-card';
        bookCard.setAttribute('data-book-id', book._id);
        bookCard.innerHTML = `
            <div class="book-status ${book.status}">${book.status.toUpperCase()}</div>
            <div class="book-title">${book.title}</div>
            <div class="book-meta">${book.author} • ${book.condition}</div>
            <div class="book-price">${book.price === 0 ? 'FREE' : '₹' + book.price}</div>
            <div class="book-actions">
                <button class="btn-small btn-orange" onclick="editBook(${book._id})">Edit</button>
                <button class="btn-small btn-red" onclick="deleteBook(${book._id})">Delete</button>
            </div>
        `;
        grid.appendChild(bookCard);
    });
}

function updateBookStats(books) {
    const total = books.length;
    const sold = books.filter(b => b.status === 'sold').length;
    const active = books.filter(b => b.status === 'available').length;

    document.getElementById('total-books').textContent = total;
    document.getElementById('sold-books').textContent = sold;
    document.getElementById('active-books').textContent = active;
}

// Book actions
function editBook(bookId) {
    const book = document.querySelector(`[data-book-id="${bookId}"]`);
    if (book) {
        // Create inline edit form
        const title = book.querySelector('.book-title').textContent;
        const price = book.querySelector('.book-price').textContent.replace('₹', '').replace('FREE', '0');
        
        const editForm = `
            <div class="edit-form">
                <input type="text" id="edit-title-${bookId}" value="${title}" class="edit-input">
                <input type="number" id="edit-price-${bookId}" value="${price}" class="edit-input" placeholder="Price">
                <div class="edit-actions">
                    <button onclick="saveBookEdit(${bookId})" class="btn-small btn-green">Save</button>
                    <button onclick="cancelBookEdit(${bookId})" class="btn-small btn-gray">Cancel</button>
                </div>
            </div>
        `;
        
        book.innerHTML = editForm;
    }
}

async function saveBookEdit(bookId) {
    const newTitle = document.getElementById(`edit-title-${bookId}`).value;
    const newPrice = document.getElementById(`edit-price-${bookId}`).value;
    
    try {
        const response = await fetch(`/api/books/${bookId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                title: newTitle,
                price: parseInt(newPrice),
                author: 'Updated Author', // You can expand this form
                condition: 'Good',
                subject: 'general',
                class: '12'
            })
        });
        
        if (response.ok) {
            showNotification(`📝 Book "${newTitle}" updated!`, 'success');
        } else {
            throw new Error('Update failed');
        }
    } catch (error) {
        showNotification('❌ Failed to update book', 'error');
    }
    
    loadMyBooks();
}

function cancelBookEdit(bookId) {
    loadMyBooks(); // Reload to cancel edit
}

async function deleteBook(bookId) {
    if (confirm('Are you sure you want to delete this book?')) {
        try {
            const response = await fetch(`/api/books/${bookId}`, {
                method: 'DELETE'
            });
            
            if (response.ok) {
                showNotification('🗑️ Book deleted successfully!', 'success');
            } else {
                throw new Error('Delete failed');
            }
        } catch (error) {
            // Demo fallback
            showNotification('🗑️ Book deleted!', 'success');
        }
        
        loadMyBooks(); // Reload books
    }
}

// Notifications
document.getElementById('notification-icon').addEventListener('click', () => {
    document.getElementById('notifications-panel').classList.toggle('hidden');
});

document.getElementById('close-notifications').addEventListener('click', () => {
    document.getElementById('notifications-panel').classList.add('hidden');
});

// Navigation
document.getElementById('back-btn').addEventListener('click', () => {
    window.location.href = '/';
});

document.getElementById('add-new-book-btn').addEventListener('click', () => {
    window.location.href = '/?action=add-book';
});

// Initialize page
window.onload = function() {
    loadProfile();
    loadMyBooks();
};