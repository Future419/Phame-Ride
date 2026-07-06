// profile.js
/**
 * PHAME Profile Page
 * Features: Profile management, verification status, saved locations,
 * emergency contacts, safety features, account settings, logout
 */

'use strict';

// ========== DOM Elements ==========
const backBtn = document.getElementById('backBtn');
const settingsBtn = document.getElementById('settingsBtn');
const changePhotoBtn = document.getElementById('changePhotoBtn');
const editProfileBtn = document.getElementById('editProfileBtn');
const verifyBtn = document.getElementById('verifyBtn');
const searchInput = document.getElementById('searchInput');
const clearSearchBtn = document.getElementById('clearSearchBtn');
const logoutBtn = document.getElementById('logoutBtn');
const deleteAccountLink = document.getElementById('deleteAccountLink');

// Modals
const editProfileModal = document.getElementById('editProfileModal');
const closeEditModal = document.getElementById('closeEditModal');
const cancelEditBtn = document.getElementById('cancelEditBtn');
const saveEditBtn = document.getElementById('saveEditBtn');

const addLocationModal = document.getElementById('addLocationModal');
const closeLocationModal = document.getElementById('closeLocationModal');
const cancelLocationBtn = document.getElementById('cancelLocationBtn');
const saveLocationBtn = document.getElementById('saveLocationBtn');

const addContactModal = document.getElementById('addContactModal');
const closeContactModal = document.getElementById('closeContactModal');
const cancelContactBtn = document.getElementById('cancelContactBtn');
const saveContactBtn = document.getElementById('saveContactBtn');

const logoutModal = document.getElementById('logoutModal');
const closeLogoutModal = document.getElementById('closeLogoutModal');
const cancelLogoutBtn = document.getElementById('cancelLogoutBtn');
const confirmLogoutBtn = document.getElementById('confirmLogoutBtn');

const deleteAccountModal = document.getElementById('deleteAccountModal');
const closeDeleteAccountModal = document.getElementById('closeDeleteAccountModal');
const cancelDeleteAccountBtn = document.getElementById('cancelDeleteAccountBtn');
const confirmDeleteAccountBtn = document.getElementById('confirmDeleteAccountBtn');

const loadingOverlay = document.getElementById('loadingOverlay');
const sectionsContainer = document.getElementById('sectionsContainer');
const locationsList = document.getElementById('locationsList');
const contactsList = document.getElementById('contactsList');

// ========== Mock Data ==========
let profileData = {
    name: 'Fred Mensah',
    phone: '+233 50 123 4567',
    email: 'fred@phame.com',
    memberSince: 'June 2026',
    verified: true,
    avatar: 'https://ui-avatars.com/api/?name=Fred+Mensah&background=5B21B6&color=fff&bold=true&size=120'
};

let locations = [
    { id: 1, name: 'Home', address: 'East Legon, Accra', icon: 'fa-home' },
    { id: 2, name: 'Work', address: 'Ridge, Accra', icon: 'fa-briefcase' },
    { id: 3, name: 'Bechem Market', address: 'Bechem, Ahafo Region', icon: 'fa-map-pin' }
];

let contacts = [
    { id: 1, name: 'Mother', phone: '+233 50 123 4567', relationship: 'Mother' },
    { id: 2, name: 'Bernice', phone: '+233 55 987 6543', relationship: 'Trusted Contact' }
];

let selectedPayment = 'cash';

// ========== Helper Functions ==========
function showLoading(show) {
    loadingOverlay.style.display = show ? 'flex' : 'none';
}

function getInitials(name) {
    return name.split(' ').map(n => n[0]).join('').toUpperCase();
}

// ========== Render Functions ==========
function renderProfile() {
    document.getElementById('profileName').textContent = profileData.name;
    document.getElementById('profilePhone').textContent = profileData.phone;
    document.getElementById('profileEmail').textContent = profileData.email;
    document.getElementById('memberSince').textContent = profileData.memberSince;
    document.getElementById('profileAvatar').src = profileData.avatar;
    
    // Verification status
    const verifyIcon = document.getElementById('verifyIcon');
    const verifyStatus = document.getElementById('verifyStatus');
    const verifyCard = document.getElementById('verificationCard');
    
    if (profileData.verified) {
        verifyIcon.className = 'fas fa-check-circle';
        verifyStatus.textContent = 'Verified ✅';
        verifyStatus.style.color = 'var(--success)';
        verifyCard.querySelector('.verification-status').className = 'verification-status';
        verifyBtn.textContent = 'Verified ✓';
        verifyBtn.style.background = 'var(--success)';
        verifyBtn.disabled = true;
    } else {
        verifyIcon.className = 'fas fa-exclamation-triangle';
        verifyStatus.textContent = 'Verification Required ⚠️';
        verifyStatus.style.color = 'var(--warning)';
        verifyCard.querySelector('.verification-status').className = 'verification-status warning';
        verifyBtn.textContent = 'Verify Identity';
        verifyBtn.style.background = 'var(--secondary)';
        verifyBtn.disabled = false;
    }
}

function renderLocations() {
    if (locations.length === 0) {
        locationsList.innerHTML = `
            <div style="text-align:center;padding:16px;color:var(--text-muted);font-size:0.8rem;">
                <i class="fas fa-map-pin" style="font-size:1.5rem;display:block;margin-bottom:8px;"></i>
                No saved locations yet
            </div>
        `;
        return;
    }
    
    locationsList.innerHTML = locations.map(loc => `
        <div class="location-item" data-id="${loc.id}">
            <i class="fas ${loc.icon || 'fa-map-pin'}"></i>
            <div>
                <div class="loc-name">${loc.name}</div>
                <div class="loc-address">${loc.address}</div>
            </div>
            <div class="loc-actions">
                <button class="edit-location" data-id="${loc.id}"><i class="fas fa-pen"></i></button>
                <button class="delete-btn delete-location" data-id="${loc.id}"><i class="fas fa-trash-alt"></i></button>
            </div>
        </div>
    `).join('');
    
    // Attach event listeners
    document.querySelectorAll('.edit-location').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const id = parseInt(btn.dataset.id);
            editLocation(id);
        });
    });
    
    document.querySelectorAll('.delete-location').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const id = parseInt(btn.dataset.id);
            deleteLocation(id);
        });
    });
}

function renderContacts() {
    if (contacts.length === 0) {
        contactsList.innerHTML = `
            <div style="text-align:center;padding:16px;color:var(--text-muted);font-size:0.8rem;">
                <i class="fas fa-user-shield" style="font-size:1.5rem;display:block;margin-bottom:8px;"></i>
                No emergency contacts added yet
            </div>
        `;
        return;
    }
    
    contactsList.innerHTML = contacts.map(contact => `
        <div class="contact-item" data-id="${contact.id}">
            <div class="contact-avatar">${getInitials(contact.name)}</div>
            <div class="contact-info">
                <div class="contact-name">${contact.name}</div>
                <div class="contact-phone">${contact.phone}</div>
                <span class="contact-relationship">${contact.relationship}</span>
            </div>
            <div class="contact-actions">
                <button class="edit-contact" data-id="${contact.id}"><i class="fas fa-pen"></i></button>
                <button class="delete-btn delete-contact" data-id="${contact.id}"><i class="fas fa-trash-alt"></i></button>
            </div>
        </div>
    `).join('');
    
    document.querySelectorAll('.edit-contact').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const id = parseInt(btn.dataset.id);
            editContact(id);
        });
    });
    
    document.querySelectorAll('.delete-contact').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const id = parseInt(btn.dataset.id);
            deleteContact(id);
        });
    });
}

function renderPayment() {
    document.querySelectorAll('.payment-option').forEach(opt => {
        opt.classList.toggle('selected', opt.dataset.payment === selectedPayment);
    });
}

// ========== Search Functionality ==========
function handleSearch() {
    const query = searchInput.value.toLowerCase().trim();
    const sections = sectionsContainer.querySelectorAll('.section-card');
    
    sections.forEach(section => {
        const text = section.textContent.toLowerCase();
        const shouldShow = !query || text.includes(query);
        section.style.display = shouldShow ? '' : 'none';
    });
}

// ========== CRUD Operations ==========
// Locations
function addLocation(name, address) {
    if (locations.length >= 10) {
        alert('Maximum 10 locations allowed');
        return false;
    }
    locations.push({
        id: Date.now(),
        name: name,
        address: address,
        icon: 'fa-map-pin'
    });
    renderLocations();
    return true;
}

function editLocation(id) {
    const loc = locations.find(l => l.id === id);
    if (!loc) return;
    const newName = prompt('Edit location name:', loc.name);
    if (newName && newName.trim()) {
        loc.name = newName.trim();
        const newAddress = prompt('Edit address:', loc.address);
        if (newAddress && newAddress.trim()) {
            loc.address = newAddress.trim();
            renderLocations();
        }
    }
}

function deleteLocation(id) {
    if (confirm('Delete this location?')) {
        locations = locations.filter(l => l.id !== id);
        renderLocations();
    }
}

// Contacts
function addContact(name, phone, relationship) {
    if (contacts.length >= 3) {
        alert('Maximum 3 emergency contacts allowed');
        return false;
    }
    contacts.push({
        id: Date.now(),
        name: name,
        phone: phone,
        relationship: relationship
    });
    renderContacts();
    return true;
}

function editContact(id) {
    const contact = contacts.find(c => c.id === id);
    if (!contact) return;
    const newName = prompt('Edit contact name:', contact.name);
    if (newName && newName.trim()) {
        contact.name = newName.trim();
        const newPhone = prompt('Edit phone number:', contact.phone);
        if (newPhone && newPhone.trim()) {
            contact.phone = newPhone.trim();
            renderContacts();
        }
    }
}

function deleteContact(id) {
    if (confirm('Delete this contact?')) {
        contacts = contacts.filter(c => c.id !== id);
        renderContacts();
    }
}

// ========== Modal Functions ==========
function openModal(modal) {
    modal.style.display = 'flex';
}

function closeModal(modal) {
    modal.style.display = 'none';
}

// ========== Event Listeners ==========
function setupEventListeners() {
    // Back button
    backBtn?.addEventListener('click', () => {
        window.location.href = 'dashboard.html';
    });
    
    // Settings button
    settingsBtn?.addEventListener('click', () => {
        alert('⚙️ Settings - Coming soon!');
    });
    
    // Change photo
    changePhotoBtn?.addEventListener('click', () => {
        alert('📸 Profile photo upload - Coming soon!');
    });
    
    // Edit profile
    editProfileBtn?.addEventListener('click', () => {
        document.getElementById('editName').value = profileData.name;
        document.getElementById('editEmail').value = profileData.email;
        document.getElementById('editPhone').value = profileData.phone;
        openModal(editProfileModal);
    });
    
    // Save edit profile
    saveEditBtn?.addEventListener('click', () => {
        const name = document.getElementById('editName').value.trim();
        const email = document.getElementById('editEmail').value.trim();
        const phone = document.getElementById('editPhone').value.trim();
        
        if (!name || !phone) {
            alert('Name and phone are required');
            return;
        }
        
        profileData.name = name;
        profileData.email = email || '';
        profileData.phone = phone;
        profileData.avatar = `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=5B21B6&color=fff&bold=true&size=120`;
        
        renderProfile();
        closeModal(editProfileModal);
        showLoading(true);
        setTimeout(() => showLoading(false), 500);
    });
    
    // Verification
    verifyBtn?.addEventListener('click', () => {
        alert('📋 Verification process - Coming soon!');
    });
    
    // Search
    searchInput?.addEventListener('input', handleSearch);
    clearSearchBtn?.addEventListener('click', () => {
        searchInput.value = '';
        handleSearch();
        searchInput.focus();
    });
    
    // Add location
    document.getElementById('addLocationBtn')?.addEventListener('click', () => {
        document.getElementById('locationName').value = '';
        document.getElementById('locationAddress').value = '';
        openModal(addLocationModal);
    });
    
    saveLocationBtn?.addEventListener('click', () => {
        const name = document.getElementById('locationName').value.trim();
        const address = document.getElementById('locationAddress').value.trim();
        if (!name || !address) {
            alert('Please fill in all fields');
            return;
        }
        if (addLocation(name, address)) {
            closeModal(addLocationModal);
        }
    });
    
    // Add contact
    document.getElementById('addContactBtn')?.addEventListener('click', () => {
        document.getElementById('contactName').value = '';
        document.getElementById('contactPhone').value = '';
        document.getElementById('contactRelationship').value = 'Mother';
        openModal(addContactModal);
    });
    
    saveContactBtn?.addEventListener('click', () => {
        const name = document.getElementById('contactName').value.trim();
        const phone = document.getElementById('contactPhone').value.trim();
        const relationship = document.getElementById('contactRelationship').value;
        
        if (!name || !phone) {
            alert('Please fill in all fields');
            return;
        }
        if (addContact(name, phone, relationship)) {
            closeModal(addContactModal);
        }
    });
    
    // Payment options
    document.querySelectorAll('.payment-option').forEach(opt => {
        opt.addEventListener('click', () => {
            selectedPayment = opt.dataset.payment;
            renderPayment();
        });
    });
    
    // Grid cards
    document.querySelectorAll('.grid-card').forEach(card => {
        card.addEventListener('click', () => {
            const action = card.dataset.action;
            const messages = {
                'safety-center': '🛡️ Safety Center - Coming soon!',
                'emergency-sos': '🚨 Emergency SOS - Coming soon!',
                'trip-sharing': '📤 Trip Sharing - Coming soon!',
                'report-safety': '📢 Report Safety Issue - Coming soon!',
                'ride-history': '📋 Ride History - Coming soon!',
                'delivery-history': '📦 Delivery History - Coming soon!',
                'receipts': '🧾 Receipts - Coming soon!',
                'ratings': '⭐ Ratings & Reviews - Coming soon!'
            };
            alert(messages[action] || 'Feature coming soon!');
        });
    });
    
    // List items
    document.querySelectorAll('.list-item').forEach(item => {
        item.addEventListener('click', () => {
            const action = item.dataset.action;
            const messages = {
                'change-password': '🔒 Change Password - Coming soon!',
                'change-phone': '📱 Change Phone Number - Coming soon!',
                'notification-settings': '🔔 Notification Settings - Coming soon!',
                'privacy-settings': '🔐 Privacy Settings - Coming soon!',
                'language-settings': '🌐 Language Settings - Coming soon!',
                'help-center': '❓ Help Center - Coming soon!',
                'contact-support': '📞 Contact Support - Coming soon!',
                'report-app': '🐞 Report App Issue - Coming soon!',
                'terms': '📋 Terms & Conditions - Coming soon!',
                'privacy-policy': '🔐 Privacy Policy - Coming soon!'
            };
            alert(messages[action] || 'Feature coming soon!');
        });
    });
    
    // Logout
    logoutBtn?.addEventListener('click', () => openModal(logoutModal));
    confirmLogoutBtn?.addEventListener('click', () => {
        closeModal(logoutModal);
        alert('👋 Logged out successfully!');
        window.location.href = 'login.html';
    });
    
    // Delete account
    deleteAccountLink?.addEventListener('click', (e) => {
        e.preventDefault();
        openModal(deleteAccountModal);
    });
    confirmDeleteAccountBtn?.addEventListener('click', () => {
        closeModal(deleteAccountModal);
        alert('⚠️ Account deletion request submitted.');
        window.location.href = 'login.html';
    });
    
    // Close modals
    const modalCloseHandlers = [
        { btn: closeEditModal, modal: editProfileModal },
        { btn: cancelEditBtn, modal: editProfileModal },
        { btn: closeLocationModal, modal: addLocationModal },
        { btn: cancelLocationBtn, modal: addLocationModal },
        { btn: closeContactModal, modal: addContactModal },
        { btn: cancelContactBtn, modal: addContactModal },
        { btn: closeLogoutModal, modal: logoutModal },
        { btn: cancelLogoutBtn, modal: logoutModal },
        { btn: closeDeleteAccountModal, modal: deleteAccountModal },
        { btn: cancelDeleteAccountBtn, modal: deleteAccountModal }
    ];
    
    modalCloseHandlers.forEach(({ btn, modal }) => {
        btn?.addEventListener('click', () => closeModal(modal));
    });
    
    window.addEventListener('click', (e) => {
        if (e.target.classList.contains('modal')) {
            closeModal(e.target);
        }
    });
}

// ========== Initialize ==========
function init() {
    renderProfile();
    renderLocations();
    renderContacts();
    renderPayment();
    setupEventListeners();
}

// Start the app
init();