// activity.js
/**
 * PHAME Activity Page
 * Features: Timeline grouping, search, filters, activity details,
 * load more, stats summary
 */

'use strict';

// ========== DOM Elements ==========
const backBtn = document.getElementById('backBtn');
const filterToggleBtn = document.getElementById('filterToggleBtn');
const filtersSection = document.getElementById('filtersSection');
const searchInput = document.getElementById('searchInput');
const clearSearchBtn = document.getElementById('clearSearchBtn');
const timelineContainer = document.getElementById('timelineContainer');
const loadMoreBtn = document.getElementById('loadMoreBtn');
const loadingIndicator = document.getElementById('loadingIndicator');
const emptyState = document.getElementById('emptyState');
const bookRideBtn = document.getElementById('bookRideBtn');

// Stats
const totalActivitiesSpan = document.getElementById('totalActivities');
const totalRidesSpan = document.getElementById('totalRides');
const totalDeliveriesSpan = document.getElementById('totalDeliveries');
const totalReportsSpan = document.getElementById('totalReports');

// Modal
const detailModal = document.getElementById('detailModal');
const closeDetailModal = document.getElementById('closeDetailModal');
const detailTitle = document.getElementById('detailTitle');
const detailBody = document.getElementById('detailBody');
const detailFooter = document.getElementById('detailFooter');

const loadingOverlay = document.getElementById('loadingOverlay');

// ========== State ==========
let allActivities = [];
let filteredActivities = [];
let displayedActivities = [];
let currentPage = 0;
const ACTIVITIES_PER_PAGE = 20;
let currentFilter = 'all';
let currentSearch = '';
let selectedActivity = null;

// ========== Mock Data ==========
function generateMockActivities() {
    const types = ['ride', 'delivery', 'payment', 'verification', 'safety', 'report', 'profile'];
    const statuses = ['completed', 'pending', 'rejected', 'approved', 'delivered', 'cancelled', 'successful', 'under_review', 'updated'];
    
    const titles = {
        ride: ['Ride Completed', 'Ride Cancelled', 'Ride Started'],
        delivery: ['Delivery Completed', 'Delivery Delivered', 'Parcel Picked Up'],
        payment: ['Payment Received', 'Payment Successful', 'Refund Processed'],
        verification: ['Verification Approved', 'Verification Rejected', 'Verification Pending'],
        safety: ['Safety Report Submitted', 'Emergency Contact Updated', 'SOS Alert Sent'],
        report: ['Report Submitted', 'Report Reviewed', 'Report Resolved'],
        profile: ['Profile Updated', 'Phone Number Changed', 'Email Verified']
    };
    
    const descriptions = {
        ride: [
            'Bechem Market → Presbyterian Junction',
            'Circle → Madina Estate',
            'Goaso Station → Bechem SHS'
        ],
        delivery: [
            'Bechem → Techiman',
            'Accra Mall → East Legon',
            'Bechem Market → Ahafo Regional Hospital'
        ],
        payment: [
            'Payment for ride #RID-2026-0001',
            'Payment for delivery #DLV-2026-0001',
            'Refund for cancelled ride'
        ],
        verification: [
            'Identity verification completed successfully',
            'ID verification was rejected - Please resubmit',
            'Verification is pending review'
        ],
        safety: [
            'Safety concern reported',
            'Emergency contact added: Mother',
            'SOS alert triggered'
        ],
        report: [
            'Rider behaviour report submitted',
            'Safety concern report reviewed',
            'Report #REP-2026-0001 resolved'
        ],
        profile: [
            'Profile information updated',
            'Phone number changed to +233 50 123 4567',
            'Email address verified'
        ]
    };
    
    const amounts = {
        ride: ['GH₵8.00', 'GH₵12.00', 'GH₵6.00'],
        delivery: ['GH₵12.00', 'GH₵15.00', 'GH₵8.00'],
        payment: ['GH₵8.00', 'GH₵12.00', 'GH₵15.00'],
        verification: ['', '', ''],
        safety: ['', '', ''],
        report: ['', '', ''],
        profile: ['', '', '']
    };
    
    const activities = [];
    const now = Date.now();
    
    for (let i = 1; i <= 45; i++) {
        const typeIndex = i % types.length;
        const type = types[typeIndex];
        const statusIndex = i % statuses.length;
        const status = statuses[statusIndex];
        const titleIndex = i % titles[type].length;
        
        const daysAgo = Math.floor(i / 3);
        const hoursAgo = (i * 7) % 24;
        const minutesAgo = (i * 13) % 60;
        
        const date = new Date(now - daysAgo * 86400000 - hoursAgo * 3600000 - minutesAgo * 60000);
        
        const amount = amounts[type][titleIndex] || '';
        const description = descriptions[type][titleIndex] || titles[type][titleIndex];
        
        let displayStatus = status;
        if (type === 'ride' && status === 'completed') displayStatus = 'completed';
        else if (type === 'delivery' && status === 'completed') displayStatus = 'delivered';
        else if (type === 'verification' && status === 'completed') displayStatus = 'approved';
        else if (type === 'payment' && status === 'completed') displayStatus = 'successful';
        
        activities.push({
            id: `ACT-${String(100000 + i).padStart(6, '0')}`,
            type: type,
            title: titles[type][titleIndex] || 'Activity',
            description: description,
            status: displayStatus,
            raw_status: status,
            amount: amount,
            date: date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }),
            time: date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            timestamp: date.getTime(),
            reference: type === 'ride' ? `RID-${String(1000 + i).padStart(6, '0')}` :
                       type === 'delivery' ? `DLV-${String(1000 + i).padStart(6, '0')}` :
                       type === 'report' ? `REP-${String(1000 + i).padStart(6, '0')}` :
                       `REF-${String(1000 + i).padStart(6, '0')}`,
            icon: getIconForType(type),
            color: getColorForType(type)
        });
    }
    
    return activities.sort((a, b) => b.timestamp - a.timestamp);
}

function getIconForType(type) {
    const map = {
        'ride': 'fa-motorcycle',
        'delivery': 'fa-box',
        'payment': 'fa-credit-card',
        'verification': 'fa-id-card',
        'safety': 'fa-shield-alt',
        'report': 'fa-flag',
        'profile': 'fa-user-edit'
    };
    return map[type] || 'fa-circle';
}

function getColorForType(type) {
    const map = {
        'ride': 'ride',
        'delivery': 'delivery',
        'payment': 'payment',
        'verification': 'verification',
        'safety': 'safety',
        'report': 'report',
        'profile': 'profile'
    };
    return map[type] || 'profile';
}

function getStatusClass(status) {
    const map = {
        'completed': 'completed',
        'delivered': 'delivered',
        'approved': 'approved',
        'successful': 'successful',
        'pending': 'pending',
        'under_review': 'under_review',
        'rejected': 'rejected',
        'cancelled': 'cancelled',
        'updated': 'updated'
    };
    return map[status] || 'pending';
}

function formatDateGroup(timestamp) {
    const now = Date.now();
    const diff = now - timestamp;
    const days = Math.floor(diff / 86400000);
    
    if (days === 0) return 'Today';
    if (days === 1) return 'Yesterday';
    if (days < 7) return 'This Week';
    if (days < 14) return 'Last Week';
    if (days < 30) return 'This Month';
    return 'Older';
}

// ========== Helper Functions ==========
function showLoading(show) {
    loadingOverlay.style.display = show ? 'flex' : 'none';
}

// ========== Render Functions ==========
function renderStats() {
    const total = allActivities.length;
    const rides = allActivities.filter(a => a.type === 'ride').length;
    const deliveries = allActivities.filter(a => a.type === 'delivery').length;
    const reports = allActivities.filter(a => a.type === 'report' || a.type === 'safety').length;
    
    totalActivitiesSpan.textContent = total;
    totalRidesSpan.textContent = rides;
    totalDeliveriesSpan.textContent = deliveries;
    totalReportsSpan.textContent = reports;
}

function renderActivities() {
    const start = currentPage * ACTIVITIES_PER_PAGE;
    const end = start + ACTIVITIES_PER_PAGE;
    const pageActivities = filteredActivities.slice(start, end);
    
    if (currentPage === 0) {
        timelineContainer.innerHTML = '';
    }
    
    if (filteredActivities.length === 0 && currentPage === 0) {
        emptyState.style.display = 'block';
        timelineContainer.style.display = 'none';
        loadMoreBtn.style.display = 'none';
        return;
    }
    
    emptyState.style.display = 'none';
    timelineContainer.style.display = 'flex';
    
    // Group by date
    const grouped = {};
    pageActivities.forEach(activity => {
        const group = formatDateGroup(activity.timestamp);
        if (!grouped[group]) grouped[group] = [];
        grouped[group].push(activity);
    });
    
    // Render each group
    Object.keys(grouped).forEach(groupName => {
        const groupDiv = document.createElement('div');
        groupDiv.className = 'date-group';
        
        const label = document.createElement('div');
        label.className = 'date-label';
        label.textContent = groupName;
        groupDiv.appendChild(label);
        
        grouped[groupName].forEach(activity => {
            const item = document.createElement('div');
            item.className = 'activity-item';
            item.dataset.id = activity.id;
            
            const statusClass = getStatusClass(activity.status);
            const colorClass = getColorForType(activity.type);
            
            item.innerHTML = `
                <div class="activity-icon-wrap ${colorClass}">
                    <i class="fas ${activity.icon}"></i>
                </div>
                <div class="activity-content">
                    <div class="activity-title">${activity.title}</div>
                    <div class="activity-description">${activity.description}</div>
                    <div class="activity-meta">
                        <span>${activity.time}</span>
                        <span class="activity-status ${statusClass}">${activity.status.charAt(0).toUpperCase() + activity.status.slice(1)}</span>
                    </div>
                </div>
                ${activity.amount ? `<div class="activity-amount">${activity.amount}</div>` : ''}
            `;
            
            item.addEventListener('click', () => {
                openDetailModal(activity.id);
            });
            
            groupDiv.appendChild(item);
        });
        
        timelineContainer.appendChild(groupDiv);
    });
    
    // Show/hide load more
    const hasMore = end < filteredActivities.length;
    loadMoreBtn.style.display = hasMore ? 'block' : 'none';
}

// ========== Filter and Search ==========
function applyFilters() {
    let result = [...allActivities];
    
    // Apply type filter
    if (currentFilter !== 'all') {
        result = result.filter(a => a.type === currentFilter);
    }
    
    // Apply search
    if (currentSearch.trim()) {
        const search = currentSearch.toLowerCase().trim();
        result = result.filter(a => 
            a.title.toLowerCase().includes(search) ||
            a.description.toLowerCase().includes(search) ||
            a.reference.toLowerCase().includes(search) ||
            a.type.toLowerCase().includes(search) ||
            a.date.includes(search)
        );
    }
    
    filteredActivities = result;
    currentPage = 0;
    renderActivities();
}

// ========== Detail Modal ==========
function openDetailModal(activityId) {
    const activity = allActivities.find(a => a.id === activityId);
    if (!activity) return;
    
    selectedActivity = activity;
    detailTitle.textContent = `${activity.type.charAt(0).toUpperCase() + activity.type.slice(1)} Details`;
    
    detailBody.innerHTML = `
        <div class="detail-row"><span class="label">Activity ID</span><span class="value">${activity.id}</span></div>
        <div class="detail-row"><span class="label">Type</span><span class="value">${activity.type.charAt(0).toUpperCase() + activity.type.slice(1)}</span></div>
        <div class="detail-row"><span class="label">Date</span><span class="value">${activity.date}</span></div>
        <div class="detail-row"><span class="label">Time</span><span class="value">${activity.time}</span></div>
        <div class="detail-description">${activity.description}</div>
        <div class="detail-row"><span class="label">Status</span><span class="value"><span class="activity-status ${getStatusClass(activity.status)}">${activity.status.charAt(0).toUpperCase() + activity.status.slice(1)}</span></span></div>
        <div class="detail-row"><span class="label">Reference</span><span class="value">${activity.reference}</span></div>
        ${activity.amount ? `<div class="detail-row"><span class="label">Amount</span><span class="value">${activity.amount}</span></div>` : ''}
    `;
    
    detailFooter.innerHTML = `
        <button class="modal-btn primary-btn" data-action="view">View Details</button>
        <button class="modal-btn" id="closeDetailFooterBtn">Close</button>
    `;
    
    document.querySelector('[data-action="view"]')?.addEventListener('click', () => {
        const actionMap = {
            'ride': () => alert(`🚴 View ride details for ${activity.reference}`),
            'delivery': () => alert(`📦 View delivery details for ${activity.reference}`),
            'payment': () => alert(`💳 View receipt for ${activity.reference}`),
            'verification': () => alert(`🛡️ View verification for ${activity.reference}`),
            'safety': () => alert(`🛡️ View safety report for ${activity.reference}`),
            'report': () => alert(`🚩 View report ${activity.reference}`),
            'profile': () => alert(`👤 View profile update`)
        };
        (actionMap[activity.type] || actionMap['profile'])();
        detailModal.style.display = 'none';
    });
    
    document.getElementById('closeDetailFooterBtn')?.addEventListener('click', () => {
        detailModal.style.display = 'none';
    });
    
    detailModal.style.display = 'flex';
}

// ========== Event Listeners ==========
function setupEventListeners() {
    // Back button
    backBtn?.addEventListener('click', () => {
        window.location.href = 'dashboard.html';
    });
    
    // Filter toggle
    filterToggleBtn?.addEventListener('click', () => {
        filtersSection.classList.toggle('visible');
    });
    
    // Search
    searchInput?.addEventListener('input', function() {
        currentSearch = this.value;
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
    
    // Load more
    loadMoreBtn?.addEventListener('click', () => {
        currentPage++;
        renderActivities();
    });
    
    // Book ride
    bookRideBtn?.addEventListener('click', () => {
        window.location.href = 'ride-route.html';
    });
    
    // Close detail modal
    closeDetailModal?.addEventListener('click', () => {
        detailModal.style.display = 'none';
    });
    
    window.addEventListener('click', (e) => {
        if (e.target === detailModal) detailModal.style.display = 'none';
    });
}

// ========== Initialize ==========
function init() {
    showLoading(true);
    
    setTimeout(() => {
        allActivities = generateMockActivities();
        filteredActivities = [...allActivities];
        renderStats();
        renderActivities();
        setupEventListeners();
        showLoading(false);
    }, 500);
}

// Start the app
init();