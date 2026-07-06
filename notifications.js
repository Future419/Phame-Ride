// notifications.js
/**
 * PHAME Notifications Page
 * Features: Real-time notifications, search, filters,
 * mark as read, delete, detail view, action buttons
 */

'use strict';

// ========== DOM Elements ==========
const backBtn = document.getElementById('backBtn');
const markAllBtn = document.getElementById('markAllBtn');
const searchInput = document.getElementById('searchInput');
const clearSearchBtn = document.getElementById('clearSearchBtn');
const notificationsList = document.getElementById('notificationsList');
const loadingIndicator = document.getElementById('loadingIndicator');
const emptyState = document.getElementById('emptyState');
const filtersContainer = document.getElementById('filtersContainer');
const loadingOverlay = document.getElementById('loadingOverlay');

// Stats
const unreadCountSpan = document.getElementById('unreadCount');
const readCountSpan = document.getElementById('readCount');
const totalCountSpan = document.getElementById('totalCount');

// Detail Modal
const detailModal = document.getElementById('detailModal');
const closeDetailModal = document.getElementById('closeDetailModal');
const detailTitle = document.getElementById('detailTitle');
const detailBody = document.getElementById('detailBody');
const detailFooter = document.getElementById('detailFooter');

// Delete Modal
const deleteModal = document.getElementById('deleteModal');
const closeDeleteModal = document.getElementById('closeDeleteModal');
const cancelDeleteBtn = document.getElementById('cancelDeleteBtn');
const confirmDeleteBtn = document.getElementById('confirmDeleteBtn');

// State
let notifications = [];
let filteredNotifications = [];
let currentFilter = 'all';
let currentSearch = '';
let selectedNotificationId = null;
let notificationToDelete = null;

// ========== Mock Data ==========
function generateMockNotifications() {
    const types = ['ride', 'delivery', 'payment', 'verification', 'safety', 'announcement'];
    const titles = {
        ride: ['Rider Accepted', 'Rider Arrived', 'Trip Completed', 'Ride Cancelled'],
        delivery: ['Delivery Accepted', 'Parcel Picked Up', 'Delivery Completed', 'Delivery Delayed'],
        payment: ['Payment Confirmed', 'Payment Failed', 'Refund Processed', 'Payment Due'],
        verification: ['Verification Approved', 'Verification Rejected', 'Verification Pending'],
        safety: ['Safety Alert', 'Emergency SOS Sent', 'Safety Tip'],
        announcement: ['PHAME Announcement', 'New Feature Available', 'Service Update']
    };
    const messages = {
        ride: [
            'Your rider Kwame has accepted your trip request.',
            'Your rider has arrived at your pickup location.',
            'Your ride has been completed successfully.',
            'Your ride request has been cancelled.'
        ],
        delivery: [
            'Your delivery rider has accepted your parcel request.',
            'Your parcel has been picked up for delivery.',
            'Your parcel has been delivered successfully.',
            'Your delivery has been delayed due to traffic.'
        ],
        payment: [
            'Your payment of GH₵11.00 has been confirmed.',
            'Your payment could not be processed. Please try again.',
            'Your refund of GH₵8.00 has been processed.',
            'Your payment of GH₵15.00 is due.'
        ],
        verification: [
            'Your identity verification has been approved.',
            'Your identity verification has been rejected. Please resubmit.',
            'Your identity verification is pending review.'
        ],
        safety: [
            'Safety alert: Please verify your rider before boarding.',
            'Emergency SOS sent to your emergency contacts.',
            'Remember to share your trip with family and friends.'
        ],
        announcement: [
            'Welcome to PHAME! Your trusted ride-hailing partner.',
            'New feature: Live parcel tracking is now available!',
            'PHAME service update: Improved rider matching.'
        ]
    };
    const actions = {
        ride: ['View Ride'],
        delivery: ['Track Delivery'],
        payment: ['View Receipt'],
        verification: ['View Verification'],
        safety: ['View Safety'],
        announcement: ['Learn More']
    };
    
    const icons = {
        ride: 'fa-motorcycle',
        delivery: 'fa-box',
        payment: 'fa-money-bill-wave',
        verification: 'fa-id-card',
        safety: 'fa-shield-alt',
        announcement: 'fa-bullhorn'
    };
    
    const results = [];
    const now = Date.now();
    
    for (let i = 1; i <= 30; i++) {
        const type = types[i % types.length];
        const typeIndex = i % titles[type].length;
        const isRead = i % 3 !== 0;
        const daysAgo = i % 10;
        const hoursAgo = (i * 3) % 24;
        
        const date = new Date(now - daysAgo * 86400000 - hoursAgo * 3600000);
        
        results.push({
            id: `NOT-${String(100000 + i).padStart(6, '0')}`,
            type: type,
            title: titles[type][typeIndex],
            message: messages[type][typeIndex % messages[type].length],
            icon: icons[type],
            read: isRead,
            date: date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }),
            time: date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            timestamp: date.getTime(),
            action: actions[type][0] || 'View Details',
            actionType: type
        });
    }
    
    // Sort by date descending (newest first)
    return results.sort((a, b) => b.timestamp - a.timestamp);
}

// ========== Helper Functions ==========
function showLoading(show) {
    loadingOverlay.style.display = show ? 'flex' : 'none';
}

function getIconClass(type) {
    const map = {
        ride: 'icon-ride',
        delivery: 'icon-delivery',
        payment: 'icon-payment',
        verification: 'icon-verification',
        safety: 'icon-safety',
        announcement: 'icon-announcement'
    };
    return map[type] || 'icon-ride';
}

function getActionColor(type) {
    const map = {
        ride: 'primary',
        delivery: 'primary',
        payment: 'primary',
        verification: 'primary',
        safety: 'primary',
        announcement: 'primary'
    };
    return map[type] || 'primary';
}

function formatTime(timestamp) {
    const now = Date.now();
    const diff = now - timestamp;
    const seconds = Math.floor(diff / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);
    
    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;
    return new Date(timestamp).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

// ========== Render Functions ==========
function renderStats() {
    const unread = notifications.filter(n => !n.read).length;
    const read = notifications.filter(n => n.read).length;
    const total = notifications.length;
    
    unreadCountSpan.textContent = unread;
    readCountSpan.textContent = read;
    totalCountSpan.textContent = total;
}

function renderNotifications() {
    const filtered = filteredNotifications.length > 0 ? filteredNotifications : notifications;
    
    if (filtered.length === 0) {
        emptyState.style.display = 'block';
        notificationsList.innerHTML = '';
        return;
    }
    
    emptyState.style.display = 'none';
    
    notificationsList.innerHTML = filtered.map(notif => `
        <div class="notification-card ${notif.read ? '' : 'unread'}" data-id="${notif.id}">
            <div class="notification-card-header">
                <div class="notification-icon-title">
                    <div class="notification-icon ${getIconClass(notif.type)}">
                        <i class="fas ${notif.icon}"></i>
                    </div>
                    <span class="notification-title">${notif.title}</span>
                    ${!notif.read ? '<span class="unread-dot"></span>' : ''}
                </div>
                <span class="notification-time">${formatTime(notif.timestamp)}</span>
            </div>
            <div class="notification-message">${notif.message}</div>
            <div class="notification-actions">
                <button class="notif-action-btn primary" data-action="view" data-id="${notif.id}">${notif.action}</button>
                ${!notif.read ? `<button class="notif-action-btn outline" data-action="mark-read" data-id="${notif.id}">Mark Read</button>` : ''}
            </div>
            <div class="notification-card-footer">
                <button class="notif-icon-btn" data-action="delete" data-id="${notif.id}" title="Delete">
                    <i class="fas fa-trash-alt"></i>
                </button>
            </div>
        </div>
    `).join('');
    
    // Attach event listeners
    document.querySelectorAll('.notification-card').forEach(card => {
        card.addEventListener('click', (e) => {
            // Don't open detail if clicking on action buttons
            if (e.target.closest('.notif-action-btn') || e.target.closest('.notif-icon-btn')) return;
            const id = card.dataset.id;
            openNotificationDetail(id);
        });
    });
    
    document.querySelectorAll('.notif-action-btn[data-action="view"]').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const id = btn.dataset.id;
            openNotificationDetail(id);
        });
    });
    
    document.querySelectorAll('.notif-action-btn[data-action="mark-read"]').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const id = btn.dataset.id;
            markAsRead(id);
        });
    });
    
    document.querySelectorAll('.notif-icon-btn[data-action="delete"]').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const id = btn.dataset.id;
            openDeleteModal(id);
        });
    });
}

// ========== Filter and Search ==========
function applyFilters() {
    let result = [...notifications];
    
    // Apply type filter
    if (currentFilter !== 'all') {
        if (currentFilter === 'unread') {
            result = result.filter(n => !n.read);
        } else {
            result = result.filter(n => n.type === currentFilter);
        }
    }
    
    // Apply search
    if (currentSearch.trim()) {
        const search = currentSearch.toLowerCase().trim();
        result = result.filter(n => 
            n.title.toLowerCase().includes(search) ||
            n.message.toLowerCase().includes(search) ||
            n.date.includes(search)
        );
    }
    
    filteredNotifications = result;
    renderNotifications();
    renderStats();
}

// ========== Notification Actions ==========
function markAsRead(id) {
    const notif = notifications.find(n => n.id === id);
    if (notif && !notif.read) {
        notif.read = true;
        applyFilters();
    }
}

function markAllAsRead() {
    const unread = notifications.filter(n => !n.read);
    if (unread.length === 0) {
        alert('All notifications are already read.');
        return;
    }
    unread.forEach(n => n.read = true);
    applyFilters();
}

function openNotificationDetail(id) {
    const notif = notifications.find(n => n.id === id);
    if (!notif) return;
    
    // Mark as read
    if (!notif.read) {
        notif.read = true;
        applyFilters();
    }
    
    selectedNotificationId = id;
    detailTitle.textContent = notif.title;
    
    detailBody.innerHTML = `
        <p class="detail-message">${notif.message}</p>
        <div class="detail-meta">
            <span><i class="far fa-calendar-alt"></i> ${notif.date}</span>
            <span><i class="far fa-clock"></i> ${notif.time}</span>
            <span><i class="fas fa-tag"></i> ${notif.type.charAt(0).toUpperCase() + notif.type.slice(1)}</span>
        </div>
    `;
    
    detailFooter.innerHTML = `
        <button class="modal-btn primary-btn" data-action="detail-action">${notif.action}</button>
        <button class="modal-btn cancel-delete" id="closeDetailFooterBtn">Close</button>
    `;
    
    document.querySelector('[data-action="detail-action"]')?.addEventListener('click', () => {
        handleNotificationAction(notif);
    });
    
    document.getElementById('closeDetailFooterBtn')?.addEventListener('click', () => {
        detailModal.style.display = 'none';
    });
    
    detailModal.style.display = 'flex';
}

function handleNotificationAction(notif) {
    const actionMap = {
        'ride': () => {
            alert(`📱 Viewing ride details for notification: ${notif.title}`);
        },
        'delivery': () => {
            alert(`📦 Tracking delivery for notification: ${notif.title}`);
        },
        'payment': () => {
            alert(`💰 Viewing receipt for notification: ${notif.title}`);
        },
        'verification': () => {
            alert(`🛡️ Viewing verification for notification: ${notif.title}`);
        },
        'safety': () => {
            alert(`🛡️ Viewing safety information for notification: ${notif.title}`);
        },
        'announcement': () => {
            alert(`📢 Viewing announcement: ${notif.title}`);
        }
    };
    
    const handler = actionMap[notif.type] || actionMap['announcement'];
    handler();
    detailModal.style.display = 'none';
}

// ========== Delete Notification ==========
function openDeleteModal(id) {
    notificationToDelete = id;
    deleteModal.style.display = 'flex';
}

function confirmDelete() {
    if (notificationToDelete) {
        const index = notifications.findIndex(n => n.id === notificationToDelete);
        if (index !== -1) {
            notifications.splice(index, 1);
            applyFilters();
        }
        notificationToDelete = null;
    }
    deleteModal.style.display = 'none';
}

function cancelDelete() {
    notificationToDelete = null;
    deleteModal.style.display = 'none';
}

// ========== Event Listeners ==========
function setupEventListeners() {
    // Back button
    backBtn?.addEventListener('click', () => {
        window.location.href = 'dashboard.html';
    });
    
    // Mark all as read
    markAllBtn?.addEventListener('click', markAllAsRead);
    
    // Search
    searchInput?.addEventListener('input', (e) => {
        currentSearch = e.target.value;
        applyFilters();
    });
    
    clearSearchBtn?.addEventListener('click', () => {
        searchInput.value = '';
        currentSearch = '';
        applyFilters();
        searchInput.focus();
    });
    
    // Filter buttons
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentFilter = btn.dataset.filter;
            applyFilters();
        });
    });
    
    // Close detail modal
    closeDetailModal?.addEventListener('click', () => {
        detailModal.style.display = 'none';
    });
    
    window.addEventListener('click', (e) => {
        if (e.target === detailModal) detailModal.style.display = 'none';
        if (e.target === deleteModal) deleteModal.style.display = 'none';
    });
    
    // Delete modal
    closeDeleteModal?.addEventListener('click', cancelDelete);
    cancelDeleteBtn?.addEventListener('click', cancelDelete);
    confirmDeleteBtn?.addEventListener('click', confirmDelete);
}

// ========== Initialize ==========
function init() {
    showLoading(true);
    
    // Load mock data
    setTimeout(() => {
        notifications = generateMockNotifications();
        filteredNotifications = [...notifications];
        renderNotifications();
        renderStats();
        setupEventListeners();
        showLoading(false);
    }, 500);
}

// Start the app
init();