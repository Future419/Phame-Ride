// account-restriction.js
/**
 * PHAME Passenger Account Restriction Page
 * Features: Dynamic account status, restriction details,
 * appeal system, admin notes, notifications, verification required
 */

'use strict';

// ========== DOM Elements ==========
const backBtn = document.getElementById('backBtn');
const headerStatus = document.getElementById('headerStatus');
const statusDot = document.getElementById('statusDot');
const statusCard = document.getElementById('statusCard');
const restrictionGrid = document.getElementById('restrictionGrid');
const impactList = document.getElementById('impactList');
const adminNotes = document.getElementById('adminNotes');
const adminNotesCard = document.getElementById('adminNotesCard');
const notificationsList = document.getElementById('notificationsList');
const appealText = document.getElementById('appealText');
const charCounter = document.getElementById('charCounter');
const submitAppealBtn = document.getElementById('submitAppealBtn');
const appealStatus = document.getElementById('appealStatus');
const appealCard = document.getElementById('appealCard');
const verificationCard = document.getElementById('verificationCard');
const verifyBtn = document.getElementById('verifyBtn');
const reactivationCard = document.getElementById('reactivationCard');
const reactivateBtn = document.getElementById('reactivateBtn');

// User info
const userAvatar = document.getElementById('userAvatar');
const userName = document.getElementById('userName');
const userPhone = document.getElementById('userPhone');
const accountId = document.getElementById('accountId');
const verificationStatus = document.getElementById('verificationStatus');
const memberSince = document.getElementById('memberSince');

// Loading
const loadingOverlay = document.getElementById('loadingOverlay');

// ========== State ==========
let accountData = null;
let statusPollingInterval = null;

// ========== Mock Data ==========
function generateMockAccountData(status) {
    const statuses = ['restricted', 'suspended', 'banned', 'investigation', 'verification_required', 'active'];
    const actualStatus = status || statuses[Math.floor(Math.random() * statuses.length)];
    
    const baseData = {
        id: 'PHM-2026-0001',
        name: 'Jane Mensah',
        phone: '+233 50 123 4567',
        avatar: 'https://ui-avatars.com/api/?name=Jane+Mensah&background=5B21B6&color=fff&bold=true&size=80',
        verified: true,
        memberSince: 'June 2026'
    };
    
    const statusConfigs = {
        restricted: {
            status: 'restricted',
            label: 'Restricted',
            icon: 'fa-exclamation-triangle',
            message: 'Your account has limited access to PHAME services.',
            dotColor: 'restricted',
            restriction: {
                type: 'Account Restriction',
                reason: 'Multiple ride cancellations',
                dateIssued: '15 June 2026',
                issuedBy: 'Admin Team',
                reference: 'RES-2026-0452',
                expectedResolution: '15 July 2026'
            },
            impact: [
                { text: 'Night rides unavailable' },
                { text: 'Long-distance rides unavailable' },
                { text: 'Delivery requests restricted' }
            ],
            adminNotes: [
                { text: 'Please reduce ride cancellations to avoid further restrictions.', date: '15 June 2026' },
                { text: 'Your restriction will be reviewed on 15 July 2026.', date: '16 June 2026' }
            ],
            notifications: [
                { text: 'Your account has been restricted.', time: '15 June 2026, 2:30 PM' },
                { text: 'Restriction reason: Multiple ride cancellations.', time: '15 June 2026, 2:35 PM' }
            ],
            allowAppeal: true,
            appealStatus: null,
            reactivationEligible: false,
            verificationRequired: false
        },
        suspended: {
            status: 'suspended',
            label: 'Suspended',
            icon: 'fa-ban',
            message: 'Your account has been temporarily suspended.',
            dotColor: 'suspended',
            restriction: {
                type: 'Suspension',
                reason: 'Abusive behavior toward riders',
                dateIssued: '15 June 2026',
                issuedBy: 'Admin Team',
                reference: 'SUS-2026-0892',
                suspensionEnd: '15 July 2026',
                duration: '30 days'
            },
            impact: [
                { text: 'Book rides unavailable' },
                { text: 'Send parcels unavailable' },
                { text: 'Access PHAME services restricted' }
            ],
            adminNotes: [
                { text: 'We received multiple complaints regarding inappropriate behavior.', date: '15 June 2026' },
                { text: 'Your suspension will be reviewed on 15 July 2026.', date: '16 June 2026' }
            ],
            notifications: [
                { text: 'Your account has been suspended.', time: '15 June 2026, 2:30 PM' },
                { text: 'Suspension reason: Abusive behavior toward riders.', time: '15 June 2026, 2:35 PM' }
            ],
            allowAppeal: true,
            appealStatus: null,
            reactivationEligible: false,
            verificationRequired: false
        },
        banned: {
            status: 'banned',
            label: 'Permanently Banned',
            icon: 'fa-times-circle',
            message: 'Your PHAME account has been permanently disabled.',
            dotColor: 'banned',
            restriction: {
                type: 'Permanent Ban',
                reason: 'Fraudulent activity detected',
                dateIssued: '15 June 2026',
                issuedBy: 'Admin Team',
                reference: 'BAN-2026-0456'
            },
            impact: [
                { text: 'Account Access Disabled' },
                { text: 'Unable to use PHAME services' }
            ],
            adminNotes: [
                { text: 'Fraudulent payment activity detected on your account.', date: '15 June 2026' },
                { text: 'Appeal rejected - evidence confirmed.', date: '20 June 2026' }
            ],
            notifications: [
                { text: 'Your account has been permanently banned.', time: '15 June 2026, 2:30 PM' },
                { text: 'Ban reason: Fraudulent activity detected.', time: '15 June 2026, 2:35 PM' }
            ],
            allowAppeal: false,
            appealStatus: 'rejected',
            reactivationEligible: false,
            verificationRequired: false
        },
        investigation: {
            status: 'investigation',
            label: 'Under Investigation',
            icon: 'fa-search',
            message: 'We are reviewing activity associated with your account.',
            dotColor: 'investigation',
            restriction: {
                type: 'Investigation',
                reason: 'Suspicious account activity',
                dateIssued: '15 June 2026',
                issuedBy: 'Admin Team',
                reference: 'INV-2026-0321',
                caseNumber: 'CASE-2026-045',
                expectedReview: '25 June 2026'
            },
            impact: [
                { text: 'Temporary account restriction' },
                { text: 'Unable to book rides during investigation' },
                { text: 'Unable to send parcels during investigation' }
            ],
            adminNotes: [
                { text: 'Investigation in progress. Please provide any additional information.', date: '15 June 2026' }
            ],
            notifications: [
                { text: 'Your account is under investigation.', time: '15 June 2026, 2:30 PM' },
                { text: 'Case number: CASE-2026-045', time: '15 June 2026, 2:35 PM' }
            ],
            allowAppeal: true,
            appealStatus: null,
            reactivationEligible: false,
            verificationRequired: false
        },
        verification_required: {
            status: 'verification_required',
            label: 'Verification Required',
            icon: 'fa-shield-alt',
            message: 'Identity verification is required to continue using certain PHAME services.',
            dotColor: 'verification_required',
            restriction: {
                type: 'Verification Required',
                reason: 'Identity verification incomplete',
                dateIssued: '15 June 2026',
                issuedBy: 'Admin Team',
                reference: 'VER-2026-0678'
            },
            impact: [
                { text: 'Night rides unavailable' },
                { text: 'Long-distance rides unavailable' }
            ],
            adminNotes: [
                { text: 'Please complete identity verification to restore full access.', date: '15 June 2026' }
            ],
            notifications: [
                { text: 'Identity verification required to use all PHAME features.', time: '15 June 2026, 2:30 PM' },
                { text: 'Night rides and long-distance rides are temporarily unavailable.', time: '15 June 2026, 2:35 PM' }
            ],
            allowAppeal: false,
            appealStatus: null,
            reactivationEligible: false,
            verificationRequired: true
        },
        active: {
            status: 'active',
            label: 'Active',
            icon: 'fa-check-circle',
            message: 'Your account is active and in good standing.',
            dotColor: 'active',
            restriction: {
                type: 'None',
                reason: 'Account in good standing',
                dateIssued: '-',
                issuedBy: '-',
                reference: '-'
            },
            impact: [],
            adminNotes: [],
            notifications: [],
            allowAppeal: false,
            appealStatus: null,
            reactivationEligible: false,
            verificationRequired: false
        }
    };
    
    return { ...baseData, ...statusConfigs[actualStatus] };
}

// ========== Render Functions ==========
function renderUserInfo(data) {
    userAvatar.src = data.avatar;
    userName.textContent = data.name;
    userPhone.textContent = data.phone;
    accountId.textContent = data.id;
    verificationStatus.textContent = data.verified ? 'Verified' : 'Not Verified';
    verificationStatus.style.color = data.verified ? 'var(--success)' : 'var(--error)';
    memberSince.textContent = data.memberSince;
    statusDot.className = `status-dot ${data.dotColor}`;
}

function renderStatus(data) {
    const statusClass = data.status;
    headerStatus.textContent = data.label;
    headerStatus.className = `status-badge ${statusClass}`;
    
    let datesHTML = '';
    if (data.restriction.suspensionEnd || data.restriction.expectedResolution || data.restriction.expectedReview) {
        datesHTML = `
            <div class="status-dates">
                ${data.restriction.dateIssued ? `
                    <div class="date-item">
                        <span class="date-label">Issued</span>
                        <span class="date-value">${data.restriction.dateIssued}</span>
                    </div>
                ` : ''}
                ${data.restriction.suspensionEnd ? `
                    <div class="date-item">
                        <span class="date-label">Suspension End</span>
                        <span class="date-value">${data.restriction.suspensionEnd}</span>
                    </div>
                ` : ''}
                ${data.restriction.expectedResolution ? `
                    <div class="date-item">
                        <span class="date-label">Expected Resolution</span>
                        <span class="date-value">${data.restriction.expectedResolution}</span>
                    </div>
                ` : ''}
                ${data.restriction.expectedReview ? `
                    <div class="date-item">
                        <span class="date-label">Expected Review</span>
                        <span class="date-value">${data.restriction.expectedReview}</span>
                    </div>
                ` : ''}
                ${data.restriction.duration ? `
                    <div class="date-item">
                        <span class="date-label">Duration</span>
                        <span class="date-value">${data.restriction.duration}</span>
                    </div>
                ` : ''}
            </div>
        `;
    }
    
    statusCard.innerHTML = `
        <div class="status-icon ${statusClass}">
            <i class="fas ${data.icon}"></i>
        </div>
        <div class="status-title ${statusClass}">${data.label}</div>
        <p class="status-message">${data.message}</p>
        ${datesHTML}
    `;
}

function renderRestriction(data) {
    const items = [
        { label: 'Restriction Type', value: data.restriction.type },
        { label: 'Reason', value: data.restriction.reason },
        { label: 'Date Issued', value: data.restriction.dateIssued },
        { label: 'Issued By', value: data.restriction.issuedBy },
        { label: 'Reference Number', value: data.restriction.reference }
    ];
    
    if (data.restriction.caseNumber) {
        items.push({ label: 'Case Number', value: data.restriction.caseNumber });
    }
    
    restrictionGrid.innerHTML = items.map(item => `
        <div class="restriction-item">
            <span class="label">${item.label}</span>
            <span class="value">${item.value}</span>
        </div>
    `).join('');
}

function renderImpact(data) {
    if (data.impact && data.impact.length > 0) {
        impactList.innerHTML = data.impact.map(item => `
            <div class="impact-item">
                <i class="fas fa-times-circle"></i>
                <span>${item.text}</span>
            </div>
        `).join('');
    } else {
        impactList.innerHTML = `
            <div class="impact-item" style="color:var(--success);">
                <i class="fas fa-check-circle" style="color:var(--success);"></i>
                <span>No restrictions. Your account is fully active.</span>
            </div>
        `;
    }
}

function renderAdminNotes(data) {
    if (data.adminNotes && data.adminNotes.length > 0) {
        adminNotesCard.style.display = 'block';
        adminNotes.innerHTML = data.adminNotes.map(note => `
            <div class="admin-note">
                <div class="note-text">${note.text}</div>
                <span class="note-date">${note.date}</span>
            </div>
        `).join('');
    } else {
        adminNotesCard.style.display = 'none';
    }
}

function renderNotifications(data) {
    if (data.notifications && data.notifications.length > 0) {
        notificationsList.innerHTML = data.notifications.map(notif => `
            <div class="notification-item">
                <div class="notification-icon"><i class="fas fa-bell"></i></div>
                <div class="notification-content">
                    <div class="notification-text">${notif.text}</div>
                    <div class="notification-time">${notif.time}</div>
                </div>
            </div>
        `).join('');
    } else {
        notificationsList.innerHTML = `
            <div style="text-align:center;padding:12px;color:var(--text-muted);font-size:0.8rem;">
                No notifications at this time.
            </div>
        `;
    }
}

function renderAppeal(data) {
    if (data.allowAppeal) {
        appealCard.style.display = 'block';
        
        if (data.appealStatus) {
            const statusLabels = {
                pending: 'Pending Review',
                approved: 'Approved',
                rejected: 'Rejected'
            };
            const statusClasses = {
                pending: 'pending',
                approved: 'approved',
                rejected: 'rejected'
            };
            
            appealStatus.style.display = 'block';
            appealStatus.innerHTML = `
                <div class="status-label">Appeal Status</div>
                <div class="status-value ${statusClasses[data.appealStatus]}">${statusLabels[data.appealStatus] || data.appealStatus}</div>
            `;
            document.querySelector('.appeal-info').style.display = 'none';
            submitAppealBtn.disabled = true;
        } else {
            appealStatus.style.display = 'none';
            document.querySelector('.appeal-info').style.display = 'block';
            submitAppealBtn.disabled = false;
        }
    } else {
        appealCard.style.display = 'none';
    }
}

function renderVerification(data) {
    if (data.verificationRequired) {
        verificationCard.style.display = 'block';
    } else {
        verificationCard.style.display = 'none';
    }
}

function renderReactivation(data) {
    if (data.reactivationEligible) {
        reactivationCard.style.display = 'block';
    } else {
        reactivationCard.style.display = 'none';
    }
}

// ========== Load Account Status ==========
async function loadAccountStatus() {
    showLoading(true);
    
    // Mock API call
    await new Promise(resolve => setTimeout(resolve, 800));
    
    // For demo - change this to test different statuses
    // 'restricted', 'suspended', 'banned', 'investigation', 'verification_required', 'active'
    const mockStatus = 'suspended';
    accountData = generateMockAccountData(mockStatus);
    
    renderUserInfo(accountData);
    renderStatus(accountData);
    renderRestriction(accountData);
    renderImpact(accountData);
    renderAdminNotes(accountData);
    renderNotifications(accountData);
    renderAppeal(accountData);
    renderVerification(accountData);
    renderReactivation(accountData);
    
    showLoading(false);
    startStatusPolling();
}

// ========== Status Polling ==========
function startStatusPolling() {
    if (statusPollingInterval) clearInterval(statusPollingInterval);
    
    statusPollingInterval = setInterval(async () => {
        // Mock status check
        const response = await fetchMockStatus();
        if (response.status !== accountData.status) {
            accountData = response;
            renderStatus(accountData);
            renderRestriction(accountData);
            renderImpact(accountData);
            renderAdminNotes(accountData);
            renderNotifications(accountData);
            renderAppeal(accountData);
            renderVerification(accountData);
            renderReactivation(accountData);
        }
    }, 30000);
}

function fetchMockStatus() {
    return Promise.resolve(accountData);
}

// ========== Appeal Functions ==========
function setupAppeal() {
    appealText.addEventListener('input', function() {
        const count = this.value.length;
        charCounter.textContent = `${count} / 1000`;
        if (count >= 1000) {
            charCounter.style.color = 'var(--error)';
        } else {
            charCounter.style.color = 'var(--text-muted)';
        }
    });
    
    submitAppealBtn.addEventListener('click', submitAppeal);
}

function submitAppeal() {
    const text = appealText.value.trim();
    if (!text) {
        alert('Please write your appeal before submitting.');
        return;
    }
    
    if (text.length < 50) {
        alert('Please provide more details (minimum 50 characters).');
        return;
    }
    
    showLoading(true);
    setTimeout(() => {
        showLoading(false);
        accountData.appealStatus = 'pending';
        renderAppeal(accountData);
        alert('✅ Your appeal has been submitted successfully. You will be notified when it is reviewed.');
    }, 1500);
}

// ========== Reactivation ==========
function setupReactivation() {
    reactivateBtn.addEventListener('click', reactivateAccount);
}

function reactivateAccount() {
    if (confirm('Are you sure you want to reactivate your account?')) {
        showLoading(true);
        setTimeout(() => {
            showLoading(false);
            alert('✅ Your account has been reactivated successfully! Redirecting to dashboard...');
            window.location.href = 'dashboard.html';
        }, 1500);
    }
}

// ========== Verification ==========
function setupVerification() {
    verifyBtn.addEventListener('click', () => {
        window.location.href = 'identity-verification.html';
    });
}

// ========== Event Listeners ==========
function setupEventListeners() {
    backBtn.addEventListener('click', () => {
        window.location.href = 'dashboard.html';
    });
}

// ========== Show Loading ==========
function showLoading(show) {
    loadingOverlay.style.display = show ? 'flex' : 'none';
}

// ========== Initialize ==========
async function init() {
    setupEventListeners();
    setupAppeal();
    setupReactivation();
    setupVerification();
    await loadAccountStatus();
}

// Start the app
init();