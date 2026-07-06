// rider-approval-pending.js
/**
 * PHAME Rider Application Status
 * Features: Dynamic status loading, progress timeline,
 * document review status, notifications, auto-redirect for approved
 */

'use strict';

// ========== DOM Elements ==========
const backBtn = document.getElementById('backBtn');
const headerStatus = document.getElementById('headerStatus');
const statusCard = document.getElementById('statusCard');
const timeline = document.getElementById('timeline');
const documentList = document.getElementById('documentList');
const notificationsList = document.getElementById('notificationsList');
const redirectOverlay = document.getElementById('redirectOverlay');
const countdownTimer = document.getElementById('countdownTimer');
const redirectNowBtn = document.getElementById('redirectNowBtn');
const loadingOverlay = document.getElementById('loadingOverlay');

// Rider info
const riderAvatar = document.getElementById('riderAvatar');
const riderName = document.getElementById('riderName');
const riderPhone = document.getElementById('riderPhone');
const applicationId = document.getElementById('applicationId');
const vehicleType = document.getElementById('vehicleType');
const submissionDate = document.getElementById('submissionDate');

// Modals
const resubmitModal = document.getElementById('resubmitModal');
const closeResubmitModal = document.getElementById('closeResubmitModal');
const cancelResubmitBtn = document.getElementById('cancelResubmitBtn');
const submitResubmitBtn = document.getElementById('submitResubmitBtn');

// Contact buttons
const callSupportBtn = document.getElementById('callSupportBtn');
const whatsappSupportBtn = document.getElementById('whatsappSupportBtn');
const emailSupportBtn = document.getElementById('emailSupportBtn');

// ========== State ==========
let applicationData = null;
let statusPollingInterval = null;
let countdownInterval = null;
let redirectCountdown = 5;

// ========== Mock Data ==========
function generateMockApplicationData(status) {
    const statuses = ['pending', 'approved', 'rejected', 'more_info', 'suspended', 'deactivated'];
    const actualStatus = status || statuses[Math.floor(Math.random() * statuses.length)];
    
    const baseData = {
        id: 'PHR-2026-000001',
        name: 'Kwame Ansah',
        phone: '+233 50 123 4567',
        vehicle: 'Okada',
        submitted: '15 June 2026',
        avatar: 'https://ui-avatars.com/api/?name=Kwame+Ansah&background=5B21B6&color=fff&bold=true&size=80',
        documents: [
            { name: 'Driver License', icon: 'fa-id-card', status: 'approved' },
            { name: 'Ghana Card', icon: 'fa-id-badge', status: 'approved' },
            { name: 'Insurance', icon: 'fa-file-alt', status: 'pending' },
            { name: 'Roadworthiness Sticker', icon: 'fa-check-circle', status: 'pending' },
            { name: 'VIT Sticker', icon: 'fa-stamp', status: 'pending' }
        ],
        notifications: [
            { text: 'Application received and is under review.', time: '15 June 2026, 2:30 PM' },
            { text: 'Document verification in progress.', time: '16 June 2026, 10:15 AM' }
        ]
    };
    
    const statusConfigs = {
        pending: {
            status: 'pending',
            label: 'Pending Review',
            icon: 'fa-clock',
            message: 'We are reviewing your documents and vehicle information.',
            eta: '24 - 72 Hours',
            timeline: [
                { label: 'Registration Submitted', completed: true },
                { label: 'Document Verification', active: true },
                { label: 'Vehicle Verification', active: false },
                { label: 'Admin Review', active: false },
                { label: 'Approved', active: false },
                { label: 'Ready To Ride', active: false }
            ],
            actions: [
                { text: 'Refresh Status', type: 'primary', action: 'refresh' },
                { text: 'Logout', type: 'secondary', action: 'logout' }
            ]
        },
        approved: {
            status: 'approved',
            label: 'Approved',
            icon: 'fa-check-circle',
            message: 'Congratulations! Your rider application has been approved.',
            eta: null,
            timeline: [
                { label: 'Registration Submitted', completed: true },
                { label: 'Document Verification', completed: true },
                { label: 'Vehicle Verification', completed: true },
                { label: 'Admin Review', completed: true },
                { label: 'Approved', completed: true },
                { label: 'Ready To Ride', active: true }
            ],
            actions: [
                { text: 'Start Riding', type: 'success', action: 'dashboard' }
            ]
        },
        rejected: {
            status: 'rejected',
            label: 'Rejected',
            icon: 'fa-times-circle',
            message: 'Your application has been rejected.',
            eta: null,
            rejection_reasons: [
                'Driver License image is blurry.',
                'Ghana Card image is unclear.',
                'Vehicle information is incomplete.'
            ],
            timeline: [
                { label: 'Registration Submitted', completed: true },
                { label: 'Document Verification', completed: true },
                { label: 'Vehicle Verification', completed: false },
                { label: 'Admin Review', completed: false },
                { label: 'Approved', completed: false },
                { label: 'Ready To Ride', completed: false }
            ],
            actions: [
                { text: 'Resubmit Documents', type: 'primary', action: 'resubmit' },
                { text: 'Contact PHAME', type: 'secondary', action: 'contact' },
                { text: 'Logout', type: 'secondary', action: 'logout' }
            ]
        },
        more_info: {
            status: 'more_info',
            label: 'More Information Required',
            icon: 'fa-exclamation-triangle',
            message: 'Additional information is needed to complete your application.',
            eta: null,
            admin_notes: [
                'Upload clearer Driver License image.',
                'Upload updated insurance document.',
                'Upload clearer profile photo.'
            ],
            timeline: [
                { label: 'Registration Submitted', completed: true },
                { label: 'Document Verification', completed: true },
                { label: 'Vehicle Verification', completed: false },
                { label: 'Admin Review', completed: false },
                { label: 'Approved', completed: false },
                { label: 'Ready To Ride', completed: false }
            ],
            actions: [
                { text: 'Upload Documents', type: 'primary', action: 'resubmit' },
                { text: 'Contact PHAME', type: 'secondary', action: 'contact' }
            ]
        },
        suspended: {
            status: 'suspended',
            label: 'Suspended',
            icon: 'fa-ban',
            message: 'Your account has been suspended pending investigation.',
            eta: null,
            reason: 'Account under investigation for policy violations.',
            timeline: [
                { label: 'Registration Submitted', completed: true },
                { label: 'Document Verification', completed: true },
                { label: 'Vehicle Verification', completed: true },
                { label: 'Admin Review', completed: true },
                { label: 'Approved', completed: false },
                { label: 'Ready To Ride', completed: false }
            ],
            actions: [
                { text: 'Contact PHAME', type: 'primary', action: 'contact' },
                { text: 'Logout', type: 'secondary', action: 'logout' }
            ]
        },
        deactivated: {
            status: 'deactivated',
            label: 'Deactivated',
            icon: 'fa-lock',
            message: 'Your account has been deactivated.',
            eta: null,
            reason: 'Account deactivated due to policy violations.',
            timeline: [
                { label: 'Registration Submitted', completed: true },
                { label: 'Document Verification', completed: true },
                { label: 'Vehicle Verification', completed: true },
                { label: 'Admin Review', completed: true },
                { label: 'Approved', completed: false },
                { label: 'Ready To Ride', completed: false }
            ],
            actions: [
                { text: 'Contact PHAME', type: 'primary', action: 'contact' },
                { text: 'Logout', type: 'secondary', action: 'logout' }
            ]
        }
    };
    
    return { ...baseData, ...statusConfigs[actualStatus] };
}

// ========== Render Functions ==========
function renderStatus(data) {
    const statusClass = data.status;
    const statusColors = {
        pending: 'pending',
        approved: 'approved',
        rejected: 'rejected',
        more_info: 'more_info',
        suspended: 'suspended',
        deactivated: 'deactivated'
    };
    
    headerStatus.textContent = data.label;
    headerStatus.className = `status-badge ${statusColors[statusClass]}`;
    
    let actionsHTML = '';
    if (data.actions) {
        actionsHTML = `<div class="status-actions">`;
        data.actions.forEach(action => {
            const btnClass = action.type === 'primary' ? 'btn-primary' :
                           action.type === 'secondary' ? 'btn-secondary' :
                           action.type === 'success' ? 'btn-success' :
                           action.type === 'danger' ? 'btn-danger' : 'btn-primary';
            actionsHTML += `<button class="btn ${btnClass}" data-action="${action.action}">${action.text}</button>`;
        });
        actionsHTML += '</div>';
    }
    
    let etaHTML = '';
    if (data.eta) {
        etaHTML = `<div class="status-eta"><i class="fas fa-clock"></i> Estimated Review Time: ${data.eta}</div>`;
    }
    
    let rejectionHTML = '';
    if (data.rejection_reasons) {
        rejectionHTML = `
            <div style="text-align:left;margin:12px 0;padding:12px;background:rgba(220,38,38,0.05);border-radius:var(--radius-sm);border-left:3px solid var(--error);">
                <strong style="font-size:0.8rem;color:var(--error);">Rejection Reasons:</strong>
                <ul style="margin-top:8px;padding-left:20px;">
                    ${data.rejection_reasons.map(r => `<li style="font-size:0.8rem;color:var(--text-muted);">${r}</li>`).join('')}
                </ul>
            </div>
        `;
    }
    
    let adminNotesHTML = '';
    if (data.admin_notes) {
        adminNotesHTML = `
            <div style="text-align:left;margin:12px 0;padding:12px;background:rgba(245,158,11,0.05);border-radius:var(--radius-sm);border-left:3px solid var(--secondary);">
                <strong style="font-size:0.8rem;color:var(--secondary);">Required Actions:</strong>
                <ul style="margin-top:8px;padding-left:20px;">
                    ${data.admin_notes.map(n => `<li style="font-size:0.8rem;color:var(--text-muted);">${n}</li>`).join('')}
                </ul>
            </div>
        `;
    }
    
    let reasonHTML = '';
    if (data.reason) {
        reasonHTML = `<p style="font-size:0.85rem;color:var(--text-muted);margin-top:8px;">${data.reason}</p>`;
    }
    
    statusCard.innerHTML = `
        <div class="status-icon ${statusClass}">
            <i class="fas ${data.icon}"></i>
        </div>
        <div class="status-title ${statusClass}">${data.label}</div>
        <p class="status-message">${data.message}</p>
        ${etaHTML}
        ${rejectionHTML}
        ${adminNotesHTML}
        ${reasonHTML}
        ${actionsHTML}
    `;
    
    // Attach action listeners
    document.querySelectorAll('.status-actions .btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const action = btn.dataset.action;
            handleAction(action);
        });
    });
}

function renderTimeline(data) {
    timeline.innerHTML = data.timeline.map(item => {
        let statusText = '';
        if (item.completed) statusText = 'Completed';
        else if (item.active) statusText = 'In Progress';
        else statusText = 'Pending';
        
        const className = item.completed ? 'completed' : item.active ? 'active' : '';
        
        return `
            <div class="timeline-item ${className}">
                <div class="timeline-dot"></div>
                <div class="timeline-content">
                    <span class="timeline-label">${item.label}</span>
                    <span class="timeline-status">${statusText}</span>
                </div>
            </div>
        `;
    }).join('');
}

function renderDocuments(data) {
    documentList.innerHTML = data.documents.map(doc => {
        const statusClass = doc.status;
        const statusLabels = {
            approved: 'Approved',
            pending: 'Pending',
            rejected: 'Rejected'
        };
        
        return `
            <div class="document-item">
                <div class="document-name">
                    <i class="fas ${doc.icon}"></i>
                    <span>${doc.name}</span>
                </div>
                <span class="document-status ${statusClass}">${statusLabels[statusClass] || statusClass}</span>
            </div>
        `;
    }).join('');
}

function renderNotifications(data) {
    notificationsList.innerHTML = data.notifications.map(notif => `
        <div class="notification-item">
            <div class="notification-icon"><i class="fas fa-bell"></i></div>
            <div class="notification-content">
                <div class="notification-text">${notif.text}</div>
                <div class="notification-time">${notif.time}</div>
            </div>
        </div>
    `).join('');
}

function renderRiderInfo(data) {
    riderAvatar.src = data.avatar;
    riderName.textContent = data.name;
    riderPhone.textContent = data.phone;
    applicationId.textContent = data.id;
    vehicleType.textContent = data.vehicle;
    submissionDate.textContent = data.submitted;
}

// ========== Status Loading ==========
async function loadApplicationStatus() {
    showLoading(true);
    
    // Mock API call to /api/rider/application-status.php
    await new Promise(resolve => setTimeout(resolve, 800));
    
    // For demo, use a random status or force a specific one for testing
    // Change this to test different statuses: 'approved', 'rejected', 'more_info', 'suspended', 'deactivated'
    const mockStatus = 'pending';
    applicationData = generateMockApplicationData(mockStatus);
    
    renderRiderInfo(applicationData);
    renderStatus(applicationData);
    renderTimeline(applicationData);
    renderDocuments(applicationData);
    renderNotifications(applicationData);
    
    showLoading(false);
    
    // If approved, start auto-redirect
    if (applicationData.status === 'approved') {
        startAutoRedirect();
    }
    
    // Start polling for status updates
    startStatusPolling();
}

// ========== Status Polling ==========
function startStatusPolling() {
    if (statusPollingInterval) clearInterval(statusPollingInterval);
    
    statusPollingInterval = setInterval(async () => {
        // Mock status check
        const response = await fetchMockStatus();
        if (response.status !== applicationData.status) {
            // Status changed, reload
            applicationData = response;
            renderStatus(applicationData);
            renderTimeline(applicationData);
            renderDocuments(applicationData);
            renderNotifications(applicationData);
            
            if (applicationData.status === 'approved') {
                startAutoRedirect();
            }
        }
    }, 10000); // Poll every 10 seconds
}

function fetchMockStatus() {
    // For demo, return current status
    return Promise.resolve(applicationData);
}

// ========== Auto Redirect ==========
function startAutoRedirect() {
    if (redirectOverlay.style.display === 'flex') return;
    
    redirectOverlay.style.display = 'flex';
    redirectCountdown = 5;
    countdownTimer.textContent = redirectCountdown;
    
    if (countdownInterval) clearInterval(countdownInterval);
    countdownInterval = setInterval(() => {
        redirectCountdown--;
        countdownTimer.textContent = redirectCountdown;
        if (redirectCountdown <= 0) {
            clearInterval(countdownInterval);
            window.location.href = 'rider-dashboard.html';
        }
    }, 1000);
}

// ========== Actions ==========
function handleAction(action) {
    switch(action) {
        case 'refresh':
            loadApplicationStatus();
            break;
        case 'logout':
            logout();
            break;
        case 'dashboard':
            window.location.href = 'rider-dashboard.html';
            break;
        case 'resubmit':
            openResubmitModal();
            break;
        case 'contact':
            contactSupport();
            break;
        default:
            break;
    }
}

function logout() {
    if (confirm('Are you sure you want to logout?')) {
        sessionStorage.clear();
        window.location.href = 'login.html';
    }
}

function contactSupport() {
    alert('📞 Contact PHAME Support:\n\nCall: +233 50 123 4567\nWhatsApp: +233 50 123 4567\nEmail: support@phame.com');
}

// ========== Resubmit Modal ==========
function openResubmitModal() {
    const reasonsContainer = document.getElementById('resubmitReasons');
    
    if (applicationData.rejection_reasons) {
        reasonsContainer.innerHTML = `
            <strong style="font-size:0.8rem;color:var(--error);">Please address these issues:</strong>
            <ul>
                ${applicationData.rejection_reasons.map(r => `<li>${r}</li>`).join('')}
            </ul>
        `;
    } else if (applicationData.admin_notes) {
        reasonsContainer.innerHTML = `
            <strong style="font-size:0.8rem;color:var(--secondary);">Required documents:</strong>
            <ul>
                ${applicationData.admin_notes.map(n => `<li>${n}</li>`).join('')}
            </ul>
        `;
    }
    
    resubmitModal.style.display = 'flex';
}

function closeResubmitModal() {
    resubmitModal.style.display = 'none';
}

function submitResubmit() {
    showLoading(true);
    setTimeout(() => {
        showLoading(false);
        closeResubmitModal();
        alert('✅ Documents resubmitted successfully. Our team will review them shortly.');
    }, 1500);
}

// ========== Event Listeners ==========
function setupEventListeners() {
    backBtn.addEventListener('click', () => {
        window.location.href = 'dashboard.html';
    });
    
    closeResubmitModal.addEventListener('click', closeResubmitModal);
    cancelResubmitBtn.addEventListener('click', closeResubmitModal);
    submitResubmitBtn.addEventListener('click', submitResubmit);
    
    redirectNowBtn.addEventListener('click', () => {
        clearInterval(countdownInterval);
        window.location.href = 'rider-dashboard.html';
    });
    
    callSupportBtn.addEventListener('click', () => {
        window.location.href = 'tel:+233501234567';
    });
    
    whatsappSupportBtn.addEventListener('click', () => {
        window.open('https://wa.me/233501234567', '_blank');
    });
    
    emailSupportBtn.addEventListener('click', () => {
        window.location.href = 'mailto:support@phame.com';
    });
    
    // Close modal on outside click
    window.addEventListener('click', (e) => {
        if (e.target === resubmitModal) closeResubmitModal();
    });
}

// ========== Show Loading ==========
function showLoading(show) {
    loadingOverlay.style.display = show ? 'flex' : 'none';
}

// ========== Initialize ==========
async function init() {
    setupEventListeners();
    await loadApplicationStatus();
}

// Start the app
init();