// reports.js
/**
 * PHAME Reports Page
 * Features: Report management, search, filters, detailed view,
 * timeline, support communication, new report submission
 */

'use strict';

// ========== DOM Elements ==========
const backBtn = document.getElementById('backBtn');
const newReportBtn = document.getElementById('newReportBtn');
const searchInput = document.getElementById('searchInput');
const clearSearchBtn = document.getElementById('clearSearchBtn');
const reportsList = document.getElementById('reportsList');
const loadMoreBtn = document.getElementById('loadMoreBtn');
const loadingIndicator = document.getElementById('loadingIndicator');
const emptyState = document.getElementById('emptyState');
const createReportBtn = document.getElementById('createReportBtn');

// Stats
const totalReportsSpan = document.getElementById('totalReports');
const openReportsSpan = document.getElementById('openReports');
const resolvedReportsSpan = document.getElementById('resolvedReports');
const closedReportsSpan = document.getElementById('closedReports');

// Detail Modal
const detailModal = document.getElementById('detailModal');
const closeDetailModal = document.getElementById('closeDetailModal');
const detailTitle = document.getElementById('detailTitle');
const detailBody = document.getElementById('detailBody');
const detailFooter = document.getElementById('detailFooter');

// New Report Modal
const newReportModal = document.getElementById('newReportModal');
const closeNewReportModal = document.getElementById('closeNewReportModal');
const cancelNewReportBtn = document.getElementById('cancelNewReportBtn');
const submitReportBtn = document.getElementById('submitReportBtn');

// Reply Modal
const replyModal = document.getElementById('replyModal');
const closeReplyModal = document.getElementById('closeReplyModal');
const cancelReplyBtn = document.getElementById('cancelReplyBtn');
const sendReplyBtn = document.getElementById('sendReplyBtn');

const loadingOverlay = document.getElementById('loadingOverlay');

// ========== State ==========
let allReports = [];
let filteredReports = [];
let currentPage = 0;
const REPORTS_PER_PAGE = 10;
let currentFilter = 'all';
let currentSearch = '';
let selectedReportId = null;
let uploadedEvidence = [];

// ========== Mock Data ==========
function generateMockReports() {
    const categories = ['rider', 'passenger', 'vehicle', 'delivery', 'payment', 'safety', 'other'];
    const statuses = ['submitted', 'under_review', 'resolved', 'closed', 'rejected'];
    const descriptions = [
        'Rider was rude and unprofessional during the trip.',
        'Passenger was disrespectful and aggressive.',
        'Vehicle was in poor condition with safety issues.',
        'Delivery was delayed by over 2 hours.',
        'Payment was deducted but ride was not completed.',
        'I felt unsafe during the ride.',
        'Rider took a wrong route and overcharged me.',
        'Delivery rider mishandled the parcel.',
        'The vehicle was not the one shown in the app.'
    ];
    
    const supportReplies = [
        'Thank you for your report. Our team is investigating this issue.',
        'We apologize for the inconvenience. We are looking into this matter.',
        'We have escalated this issue to the relevant department.',
        'Thank you for your patience. We are working on resolving this.',
        'We have taken action based on your report.'
    ];
    
    const reports = [];
    const now = Date.now();
    
    for (let i = 1; i <= 35; i++) {
        const category = categories[i % categories.length];
        const status = statuses[i % statuses.length];
        const descIndex = i % descriptions.length;
        
        const daysAgo = Math.floor(i / 3);
        const hoursAgo = (i * 5) % 24;
        const minutesAgo = (i * 11) % 60;
        
        const date = new Date(now - daysAgo * 86400000 - hoursAgo * 3600000 - minutesAgo * 60000);
        
        const hasRide = i % 3 !== 0;
        const hasDelivery = i % 4 === 0;
        
        const replies = [];
        if (status === 'under_review' || status === 'resolved' || status === 'closed') {
            replies.push({
                from: 'support',
                message: supportReplies[i % supportReplies.length],
                time: new Date(date.getTime() + 3600000 * (1 + i % 3)).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            });
        }
        if (status === 'resolved' || status === 'closed') {
            replies.push({
                from: 'support',
                message: 'We have resolved this issue. Thank you for your cooperation.',
                time: new Date(date.getTime() + 3600000 * (4 + i % 2)).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            });
        }
        if (status === 'closed') {
            replies.push({
                from: 'support',
                message: 'This report has been closed. Please contact support if you have any further questions.',
                time: new Date(date.getTime() + 3600000 * (6 + i % 3)).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            });
        }
        
        reports.push({
            id: `REP-${String(100000 + i).padStart(6, '0')}`,
            category: category,
            status: status,
            description: descriptions[descIndex],
            date: date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }),
            time: date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            timestamp: date.getTime(),
            related_ride: hasRide ? `RID-${String(1000 + i * 3).padStart(6, '0')}` : null,
            related_delivery: hasDelivery ? `DLV-${String(1000 + i * 7).padStart(6, '0')}` : null,
            support_replies: replies,
            timeline: [
                { status: 'submitted', label: 'Report Submitted', time: date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) },
                { status: 'under_review', label: 'Under Review', time: new Date(date.getTime() + 1800000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }
            ]
        });
    }
    
    // Add timeline items based on status
    reports.forEach(report => {
        if (report.status === 'resolved' || report.status === 'closed') {
            report.timeline.push({
                status: 'resolved',
                label: 'Resolved',
                time: new Date(report.timestamp + 3600000 * 3).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            });
        }
        if (report.status === 'closed') {
            report.timeline.push({
                status: 'closed',
                label: 'Closed',
                time: new Date(report.timestamp + 3600000 * 6).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            });
        }
    });
    
    return reports.sort((a, b) => b.timestamp - a.timestamp);
}

function getStatusClass(status) {
    const map = {
        'submitted': 'submitted',
        'under_review': 'under_review',
        'resolved': 'resolved',
        'closed': 'closed',
        'rejected': 'rejected'
    };
    return map[status] || 'submitted';
}

function getCategoryLabel(category) {
    const map = {
        'rider': '🚴 Rider Complaint',
        'passenger': '🙍 Passenger Complaint',
        'vehicle': '🛵 Vehicle Complaint',
        'delivery': '📦 Delivery Issue',
        'payment': '💳 Payment Issue',
        'safety': '🛡 Safety Concern',
        'other': '⚠ Other'
    };
    return map[category] || category;
}

function getCategoryIcon(category) {
    const map = {
        'rider': 'fa-motorcycle',
        'passenger': 'fa-user',
        'vehicle': 'fa-car',
        'delivery': 'fa-box',
        'payment': 'fa-credit-card',
        'safety': 'fa-shield-alt',
        'other': 'fa-exclamation-circle'
    };
    return map[category] || 'fa-file-alt';
}

// ========== Helper Functions ==========
function showLoading(show) {
    loadingOverlay.style.display = show ? 'flex' : 'none';
}

// ========== Render Functions ==========
function renderStats() {
    const total = allReports.length;
    const open = allReports.filter(r => r.status === 'submitted' || r.status === 'under_review').length;
    const resolved = allReports.filter(r => r.status === 'resolved').length;
    const closed = allReports.filter(r => r.status === 'closed').length;
    
    totalReportsSpan.textContent = total;
    openReportsSpan.textContent = open;
    resolvedReportsSpan.textContent = resolved;
    closedReportsSpan.textContent = closed;
}

function renderReports() {
    const start = currentPage * REPORTS_PER_PAGE;
    const end = start + REPORTS_PER_PAGE;
    const pageReports = filteredReports.slice(start, end);
    
    if (currentPage === 0) {
        reportsList.innerHTML = '';
    }
    
    if (filteredReports.length === 0 && currentPage === 0) {
        emptyState.style.display = 'block';
        reportsList.style.display = 'none';
        loadMoreBtn.style.display = 'none';
        return;
    }
    
    emptyState.style.display = 'none';
    reportsList.style.display = 'flex';
    
    pageReports.forEach(report => {
        const card = document.createElement('div');
        card.className = 'report-card';
        card.dataset.id = report.id;
        
        const statusClass = getStatusClass(report.status);
        const categoryLabel = getCategoryLabel(report.category);
        const icon = getCategoryIcon(report.category);
        
        card.innerHTML = `
            <div class="report-header">
                <span class="report-id">${report.id}</span>
                <span class="report-status ${statusClass}">${report.status.replace('_', ' ').charAt(0).toUpperCase() + report.status.replace('_', ' ').slice(1)}</span>
            </div>
            <div class="report-type">
                <i class="fas ${icon}"></i> ${categoryLabel}
            </div>
            <div class="report-description">${report.description}</div>
            <div class="report-footer">
                <span class="report-date">${report.date} · ${report.time}</span>
                <button class="view-report-btn" data-id="${report.id}">View Report</button>
            </div>
        `;
        
        reportsList.appendChild(card);
    });
    
    // Attach view handlers
    document.querySelectorAll('.view-report-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const id = btn.dataset.id;
            openDetailModal(id);
        });
    });
    
    document.querySelectorAll('.report-card').forEach(card => {
        card.addEventListener('click', () => {
            const id = card.dataset.id;
            openDetailModal(id);
        });
    });
    
    // Show/hide load more
    const hasMore = end < filteredReports.length;
    loadMoreBtn.style.display = hasMore ? 'block' : 'none';
}

// ========== Filter and Search ==========
function applyFilters() {
    let result = [...allReports];
    
    // Apply type filter
    if (currentFilter !== 'all') {
        if (['submitted', 'under_review', 'resolved', 'closed', 'rejected'].includes(currentFilter)) {
            result = result.filter(r => r.status === currentFilter);
        } else {
            result = result.filter(r => r.category === currentFilter);
        }
    }
    
    // Apply search
    if (currentSearch.trim()) {
        const search = currentSearch.toLowerCase().trim();
        result = result.filter(r => 
            r.id.toLowerCase().includes(search) ||
            r.category.toLowerCase().includes(search) ||
            r.description.toLowerCase().includes(search) ||
            r.status.toLowerCase().includes(search)
        );
    }
    
    filteredReports = result;
    currentPage = 0;
    renderReports();
}

// ========== Detail Modal ==========
function openDetailModal(reportId) {
    const report = allReports.find(r => r.id === reportId);
    if (!report) return;
    
    selectedReportId = reportId;
    detailTitle.textContent = `Report ${report.id}`;
    
    const statusClass = getStatusClass(report.status);
    const categoryLabel = getCategoryLabel(report.category);
    const icon = getCategoryIcon(report.category);
    
    // Build timeline HTML
    let timelineHTML = '';
    if (report.timeline) {
        timelineHTML = '<div class="timeline">';
        report.timeline.forEach((item, index) => {
            const isCompleted = index < report.timeline.length - 1;
            const isActive = index === report.timeline.length - 1 && report.status !== 'closed' && report.status !== 'resolved';
            timelineHTML += `
                <div class="timeline-item ${isCompleted ? 'completed' : ''} ${isActive ? 'active' : ''}">
                    <div class="timeline-dot"></div>
                    <div>
                        <span class="timeline-title">${item.label}</span>
                        <span class="timeline-time">${item.time}</span>
                    </div>
                </div>
            `;
        });
        timelineHTML += '</div>';
    }
    
    // Build support messages
    let messagesHTML = '';
    if (report.support_replies && report.support_replies.length > 0) {
        messagesHTML = '<div class="support-messages">';
        report.support_replies.forEach(msg => {
            messagesHTML += `
                <div class="support-message ${msg.from === 'support' ? 'support' : 'user'}">
                    <div class="msg-text">${msg.message}</div>
                    <span class="msg-time">${msg.time}</span>
                </div>
            `;
        });
        messagesHTML += '</div>';
    }
    
    detailBody.innerHTML = `
        <div class="detail-row"><span class="label">Report ID</span><span class="value">${report.id}</span></div>
        <div class="detail-row"><span class="label">Category</span><span class="value">${categoryLabel}</span></div>
        <div class="detail-row"><span class="label">Date Submitted</span><span class="value">${report.date}</span></div>
        <div class="detail-row"><span class="label">Status</span><span class="value"><span class="report-status ${statusClass}">${report.status.replace('_', ' ').charAt(0).toUpperCase() + report.status.replace('_', ' ').slice(1)}</span></span></div>
        ${report.related_ride ? `<div class="detail-row"><span class="label">Related Ride</span><span class="value">${report.related_ride}</span></div>` : ''}
        ${report.related_delivery ? `<div class="detail-row"><span class="label">Related Delivery</span><span class="value">${report.related_delivery}</span></div>` : ''}
        <div class="detail-description"><strong>Description</strong><br>${report.description}</div>
        ${messagesHTML}
        <div class="detail-description"><strong>Timeline</strong></div>
        ${timelineHTML}
    `;
    
    detailFooter.innerHTML = `
        ${report.status !== 'closed' && report.status !== 'resolved' ? `<button class="modal-btn reply-btn" id="replyToReportBtn"><i class="fas fa-reply"></i> Reply to Support</button>` : ''}
        <button class="modal-btn cancel-btn" id="closeDetailFooterBtn">Close</button>
    `;
    
    document.getElementById('replyToReportBtn')?.addEventListener('click', () => {
        detailModal.style.display = 'none';
        setTimeout(() => {
            openReplyModal(reportId);
        }, 300);
    });
    
    document.getElementById('closeDetailFooterBtn')?.addEventListener('click', () => {
        detailModal.style.display = 'none';
    });
    
    detailModal.style.display = 'flex';
}

// ========== Reply Modal ==========
function openReplyModal(reportId) {
    selectedReportId = reportId;
    document.getElementById('replyMessage').value = '';
    replyModal.style.display = 'flex';
}

function sendReply() {
    const message = document.getElementById('replyMessage').value.trim();
    if (!message) {
        alert('Please type your reply');
        return;
    }
    
    const report = allReports.find(r => r.id === selectedReportId);
    if (!report) return;
    
    if (!report.support_replies) report.support_replies = [];
    report.support_replies.push({
        from: 'user',
        message: message,
        time: 'Just now'
    });
    
    replyModal.style.display = 'none';
    alert('✅ Your reply has been sent to support.');
    
    // Refresh detail view
    setTimeout(() => {
        openDetailModal(selectedReportId);
    }, 300);
}

// ========== New Report ==========
function openNewReport() {
    document.getElementById('reportCategory').value = '';
    document.getElementById('relatedRide').value = '';
    document.getElementById('relatedDelivery').value = '';
    document.getElementById('reportDescription').value = '';
    uploadedEvidence = [];
    document.getElementById('uploadedFiles').innerHTML = '';
    newReportModal.style.display = 'flex';
}

function submitNewReport() {
    const category = document.getElementById('reportCategory').value;
    const description = document.getElementById('reportDescription').value.trim();
    
    if (!category) {
        alert('Please select a report category');
        return;
    }
    
    if (!description) {
        alert('Please describe the issue');
        return;
    }
    
    showLoading(true);
    
    setTimeout(() => {
        const newReport = {
            id: `REP-${String(100000 + allReports.length + 1).padStart(6, '0')}`,
            category: category,
            status: 'submitted',
            description: description,
            date: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }),
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            timestamp: Date.now(),
            related_ride: document.getElementById('relatedRide').value || null,
            related_delivery: document.getElementById('relatedDelivery').value || null,
            support_replies: [],
            timeline: [
                { status: 'submitted', label: 'Report Submitted', time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }
            ]
        };
        
        allReports.unshift(newReport);
        filteredReports = [...allReports];
        applyFilters();
        renderStats();
        
        showLoading(false);
        newReportModal.style.display = 'none';
        alert('✅ Your report has been submitted successfully. We will review it shortly.');
    }, 1000);
}

// ========== Event Listeners ==========
function setupEventListeners() {
    // Back button
    backBtn?.addEventListener('click', () => {
        window.location.href = 'dashboard.html';
    });
    
    // New report button
    newReportBtn?.addEventListener('click', openNewReport);
    createReportBtn?.addEventListener('click', openNewReport);
    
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
        renderReports();
    });
    
    // Close detail modal
    closeDetailModal?.addEventListener('click', () => {
        detailModal.style.display = 'none';
    });
    
    // Close new report modal
    closeNewReportModal?.addEventListener('click', () => {
        newReportModal.style.display = 'none';
    });
    cancelNewReportBtn?.addEventListener('click', () => {
        newReportModal.style.display = 'none';
    });
    submitReportBtn?.addEventListener('click', submitNewReport);
    
    // Close reply modal
    closeReplyModal?.addEventListener('click', () => {
        replyModal.style.display = 'none';
    });
    cancelReplyBtn?.addEventListener('click', () => {
        replyModal.style.display = 'none';
    });
    sendReplyBtn?.addEventListener('click', sendReply);
    
    // Evidence upload
    document.querySelector('#evidenceUpload input')?.addEventListener('change', function(e) {
        const files = this.files;
        const container = document.getElementById('uploadedFiles');
        
        for (let file of files) {
            uploadedEvidence.push(file);
            const div = document.createElement('div');
            div.className = 'file-item';
            div.innerHTML = `
                <i class="fas fa-file"></i>
                <span>${file.name}</span>
                <span class="remove-file" data-name="${file.name}"><i class="fas fa-times"></i></span>
            `;
            container.appendChild(div);
            
            div.querySelector('.remove-file').addEventListener('click', function() {
                const name = this.dataset.name;
                const index = uploadedEvidence.findIndex(f => f.name === name);
                if (index !== -1) uploadedEvidence.splice(index, 1);
                this.closest('.file-item').remove();
            });
        }
        this.value = '';
    });
    
    // Reply upload
    document.querySelector('#replyUpload input')?.addEventListener('change', function(e) {
        alert(`📎 ${this.files.length} file(s) attached to reply.`);
        this.value = '';
    });
    
    // Close modals on outside click
    window.addEventListener('click', (e) => {
        if (e.target === detailModal) detailModal.style.display = 'none';
        if (e.target === newReportModal) newReportModal.style.display = 'none';
        if (e.target === replyModal) replyModal.style.display = 'none';
    });
}

// ========== Initialize ==========
function init() {
    showLoading(true);
    
    setTimeout(() => {
        allReports = generateMockReports();
        filteredReports = [...allReports];
        renderStats();
        renderReports();
        setupEventListeners();
        showLoading(false);
    }, 500);
}

// Start the app
init();