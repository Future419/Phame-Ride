// safety-center.js
/**
 * PHAME Safety Center
 * Features: Emergency SOS, contacts management, trip sharing,
 * safety reporting, verification status, support access
 */

'use strict';

// ========== DOM Elements ==========
const backBtn = document.getElementById('backBtn');
const helpBtn = document.getElementById('helpBtn');
const sosBtn = document.getElementById('sosBtn');
const addContactBtn = document.getElementById('addContactBtn');
const shareTripBtn = document.getElementById('shareTripBtn');
const viewVerificationBtn = document.getElementById('viewVerificationBtn');
const searchInput = document.getElementById('searchInput');
const clearSearchBtn = document.getElementById('clearSearchBtn');

// Stats
const contactCountSpan = document.getElementById('contactCount');
const reportCountSpan = document.getElementById('reportCount');

// Modals
const sosModal = document.getElementById('sosModal');
const closeSosModal = document.getElementById('closeSosModal');
const cancelSosBtn = document.getElementById('cancelSosBtn');

const addContactModal = document.getElementById('addContactModal');
const closeContactModal = document.getElementById('closeContactModal');
const cancelContactBtn = document.getElementById('cancelContactBtn');
const saveContactBtn = document.getElementById('saveContactBtn');

const reportModal = document.getElementById('reportModal');
const closeReportModal = document.getElementById('closeReportModal');
const cancelReportBtn = document.getElementById('cancelReportBtn');
const submitReportBtn = document.getElementById('submitReportBtn');

const shareTripModal = document.getElementById('shareTripModal');
const closeShareTripModal = document.getElementById('closeShareTripModal');
const closeShareTripFooter = document.getElementById('closeShareTripFooter');
const copyShareLinkBtn = document.getElementById('copyShareLinkBtn');

const loadingOverlay = document.getElementById('loadingOverlay');

// ========== Mock Data ==========
let contacts = [
    { id: 1, name: 'Mother', phone: '+233 50 123 4567', relationship: 'Mother' },
    { id: 2, name: 'Bernice', phone: '+233 55 987 6543', relationship: 'Trusted Contact' }
];

let safetyActivity = [
    { id: 1, type: 'safety', title: 'Safety Report Submitted', date: '12 June 2026', status: 'resolved' },
    { id: 2, type: 'contact', title: 'Emergency Contact Updated', date: '10 June 2026', status: 'pending' }
];

let verificationStatus = {
    status: 'verified', // 'verified', 'pending', 'rejected'
    text: 'Your identity is verified. You can access all PHAME features.'
};

// ========== Helper Functions ==========
function showLoading(show) {
    loadingOverlay.style.display = show ? 'flex' : 'none';
}

function getInitials(name) {
    return name.split(' ').map(n => n[0]).join('').toUpperCase();
}

// ========== Render Functions ==========
function renderContacts() {
    const contactsList = document.getElementById('contactsList');
    if (contacts.length === 0) {
        contactsList.innerHTML = `
            <div style="text-align:center;padding:16px;color:var(--text-muted);font-size:0.8rem;">
                <i class="fas fa-user-shield" style="font-size:1.5rem;display:block;margin-bottom:8px;"></i>
                No emergency contacts added yet
            </div>
        `;
    } else {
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
    }
    
    contactCountSpan.textContent = `${contacts.length} Saved`;
    
    // Attach event listeners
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

function renderActivity() {
    const activityList = document.getElementById('activityList');
    if (safetyActivity.length === 0) {
        activityList.innerHTML = `
            <div style="text-align:center;padding:16px;color:var(--text-muted);font-size:0.8rem;">
                <i class="fas fa-history" style="font-size:1.5rem;display:block;margin-bottom:8px;"></i>
                No safety activity yet
            </div>
        `;
        return;
    }
    
    activityList.innerHTML = safetyActivity.map(activity => `
        <div class="activity-item">
            <div class="activity-icon ${activity.type}">
                <i class="fas fa-${activity.type === 'safety' ? 'shield-alt' : activity.type === 'contact' ? 'user-edit' : 'exclamation-triangle'}"></i>
            </div>
            <div class="activity-info">
                <div class="activity-title">${activity.title}</div>
                <div class="activity-date">${activity.date}</div>
            </div>
            <span class="activity-status ${activity.status}">${activity.status.charAt(0).toUpperCase() + activity.status.slice(1)}</span>
        </div>
    `).join('');
}

function renderVerification() {
    const statusDiv = document.getElementById('verificationStatus');
    const badge = statusDiv.querySelector('.verification-badge');
    const text = statusDiv.querySelector('.verification-text');
    
    const statusMap = {
        'verified': { class: 'verified', icon: 'fa-check-circle', text: 'Verified' },
        'pending': { class: 'pending', icon: 'fa-clock', text: 'Pending' },
        'rejected': { class: 'rejected', icon: 'fa-times-circle', text: 'Rejected' }
    };
    
    const info = statusMap[verificationStatus.status] || statusMap['pending'];
    badge.className = `verification-badge ${info.class}`;
    badge.innerHTML = `<i class="fas ${info.icon}"></i><span>${info.text}</span>`;
    text.textContent = verificationStatus.text;
}

// ========== Contacts CRUD ==========
function addContact(name, phone, relationship) {
    if (contacts.length >= 3) {
        alert('Maximum 3 emergency contacts allowed');
        return false;
    }
    contacts.push({ id: Date.now(), name, phone, relationship });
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

// ========== Report Functions ==========
function openReport(type) {
    const titles = {
        'rider': 'Report Rider',
        'passenger': 'Report Passenger',
        'safety': 'Report Safety Concern'
    };
    document.getElementById('reportModalTitle').textContent = titles[type] || 'Report Issue';
    document.getElementById('reportCategory').value = titles[type] || 'General';
    openModal(reportModal);
}

function submitReport() {
    const description = document.getElementById('reportDescription').value.trim();
    const location = document.getElementById('reportLocation').value.trim();
    
    if (!description) {
        alert('Please describe the issue');
        return;
    }
    
    showLoading(true);
    setTimeout(() => {
        showLoading(false);
        alert('✅ Report submitted successfully. Our team will review it within 24 hours.');
        closeModal(reportModal);
        document.getElementById('reportDescription').value = '';
        document.getElementById('reportLocation').value = '';
    }, 1000);
}

// ========== SOS Functions ==========
function triggerSOS(action) {
    closeModal(sosModal);
    showLoading(true);
    setTimeout(() => {
        showLoading(false);
        const messages = {
            'emergency_contact': '📞 Emergency contact alerted!',
            'support': '📞 PHAME Support notified!',
            'location': '📍 Live location shared with emergency contacts!',
            'alert': '🚨 Emergency alert activated! All contacts and support notified.'
        };
        alert(messages[action] || 'Emergency action triggered!');
    }, 800);
}

// ========== Trip Sharing ==========
function shareTrip() {
    openModal(shareTripModal);
}

function copyShareLink() {
    const input = document.getElementById('shareLinkInput');
    input.select();
    document.execCommand('copy');
    alert('🔗 Tracking link copied to clipboard!');
}

// ========== Event Listeners ==========
function setupEventListeners() {
    // Back button
    backBtn?.addEventListener('click', () => {
        window.location.href = 'profile.html';
    });
    
    // Help button
    helpBtn?.addEventListener('click', () => {
        alert('🛡️ Safety Center Help\n\nEmergency SOS: Use only in genuine emergencies.\nTrusted Contacts: Add up to 3 contacts for safety.\nTrip Sharing: Share your live location during trips.\nReports: Submit safety concerns to our team.');
    });
    
    // Search
    searchInput?.addEventListener('input', function() {
        const query = this.value.toLowerCase().trim();
        const sections = document.querySelectorAll('.section-card');
        sections.forEach(section => {
            const text = section.textContent.toLowerCase();
            section.style.display = (!query || text.includes(query)) ? '' : 'none';
        });
    });
    
    clearSearchBtn?.addEventListener('click', () => {
        searchInput.value = '';
        searchInput.dispatchEvent(new Event('input'));
        searchInput.focus();
    });
    
    // SOS
    sosBtn?.addEventListener('click', () => openModal(sosModal));
    closeSosModal?.addEventListener('click', () => closeModal(sosModal));
    cancelSosBtn?.addEventListener('click', () => closeModal(sosModal));
    
    document.getElementById('sosEmergencyContact')?.addEventListener('click', () => triggerSOS('emergency_contact'));
    document.getElementById('sosSupport')?.addEventListener('click', () => triggerSOS('support'));
    document.getElementById('sosShareLocation')?.addEventListener('click', () => triggerSOS('location'));
    document.getElementById('sosEmergencyAlert')?.addEventListener('click', () => triggerSOS('alert'));
    
    // Add contact
    addContactBtn?.addEventListener('click', () => {
        document.getElementById('contactName').value = '';
        document.getElementById('contactPhone').value = '';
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
    
    closeContactModal?.addEventListener('click', () => closeModal(addContactModal));
    cancelContactBtn?.addEventListener('click', () => closeModal(addContactModal));
    
    // Report buttons
    document.querySelectorAll('.report-card').forEach(card => {
        card.addEventListener('click', () => {
            const type = card.dataset.report;
            openReport(type);
        });
    });
    
    submitReportBtn?.addEventListener('click', submitReport);
    closeReportModal?.addEventListener('click', () => closeModal(reportModal));
    cancelReportBtn?.addEventListener('click', () => closeModal(reportModal));
    
    // Trip sharing
    shareTripBtn?.addEventListener('click', shareTrip);
    closeShareTripModal?.addEventListener('click', () => closeModal(shareTripModal));
    closeShareTripFooter?.addEventListener('click', () => closeModal(shareTripModal));
    copyShareLinkBtn?.addEventListener('click', copyShareLink);
    
    // Share link buttons
    document.querySelectorAll('.share-option-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const platform = btn.className.includes('whatsapp') ? 'WhatsApp' :
                            btn.className.includes('sms') ? 'SMS' : 'Telegram';
            alert(`📤 Share via ${platform} - Coming soon!`);
            closeModal(shareTripModal);
        });
    });
    
    document.querySelectorAll('.share-link-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            if (btn.className.includes('copy')) {
                copyShareLink();
            } else {
                alert(`📤 Share via ${btn.className.includes('whatsapp') ? 'WhatsApp' : 'SMS'}`);
            }
        });
    });
    
    // View verification
    viewVerificationBtn?.addEventListener('click', () => {
        window.location.href = 'identity-verification.html';
    });
    
    // Support buttons
    document.getElementById('callSupportBtn')?.addEventListener('click', () => {
        alert('📞 Calling PHAME Support: +233 50 123 4567');
    });
    document.getElementById('emailSupportBtn')?.addEventListener('click', () => {
        alert('📧 Email Support: support@phame.com');
    });
    
    // Toggle switches
    document.querySelectorAll('.toggle-switch input').forEach(toggle => {
        toggle.addEventListener('change', function() {
            const label = this.closest('.setting-item').querySelector('.setting-label');
            const status = this.checked ? 'enabled' : 'disabled';
            console.log(`${label.textContent}: ${status}`);
        });
    });
    
    // Close modals on outside click
    window.addEventListener('click', (e) => {
        if (e.target.classList.contains('modal')) {
            closeModal(e.target);
        }
    });
}

// ========== Initialize ==========
function init() {
    renderContacts();
    renderActivity();
    renderVerification();
    setupEventListeners();
    
    // Update report count
    reportCountSpan.textContent = `${safetyActivity.filter(a => a.status === 'pending').length} Open Reports`;
}

// Start the app
init();