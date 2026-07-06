// ride-complete.js
/**
 * PHAME Ride Complete Page
 * Features: Success animation, trip summary, fare breakdown,
 * rating system, review submission, receipt generation, safety follow-up
 */

'use strict';

// ========== DOM Elements ==========
const pickupAddressSpan = document.getElementById('pickupAddress');
const destAddressSpan = document.getElementById('destAddress');
const tripDistanceSpan = document.getElementById('tripDistance');
const tripDurationSpan = document.getElementById('tripDuration');
const tripDateTimeSpan = document.getElementById('tripDateTime');
const rideIdSpan = document.getElementById('rideId');
const baseFareSpan = document.getElementById('baseFare');
const distanceChargeSpan = document.getElementById('distanceCharge');
const totalFareSpan = document.getElementById('totalFare');
const paymentMethodSpan = document.getElementById('paymentMethod');
const paymentIcon = document.getElementById('paymentIcon');
const riderAvatar = document.getElementById('riderAvatar');
const riderNameSpan = document.getElementById('riderName');
const vehicleTypeSpan = document.getElementById('vehicleType');
const vehicleNumberSpan = document.getElementById('vehicleNumber');
const riderRatingSpan = document.getElementById('riderRating');

const starsContainer = document.getElementById('starsContainer');
const reviewText = document.getElementById('reviewText');
const submitRatingBtn = document.getElementById('submitRatingBtn');
const viewReceiptBtn = document.getElementById('viewReceiptBtn');
const reportLink = document.getElementById('reportLink');
const dashboardBtn = document.getElementById('dashboardBtn');
const historyBtn = document.getElementById('historyBtn');
const sendBtn = document.getElementById('sendBtn');
const safetyCenterBtn = document.getElementById('safetyCenterBtn');
const safetyYesBtn = document.getElementById('safetyYesBtn');
const safetyNoBtn = document.getElementById('safetyNoBtn');

// Modal elements
const receiptModal = document.getElementById('receiptModal');
const reportModal = document.getElementById('reportModal');
const loadingOverlay = document.getElementById('loadingOverlay');

// Ride data
let rideData = null;
let selectedRating = 0;
let ratingSubmitted = false;

// ========== Helper Functions ==========
function showLoading(show) {
    loadingOverlay.style.display = show ? 'flex' : 'none';
}

function showConfetti() {
    canvasConfetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#5B21B6', '#F97316', '#10B981']
    });
    setTimeout(() => {
        canvasConfetti({
            particleCount: 50,
            spread: 100,
            origin: { y: 0.7 },
            startVelocity: 25
        });
    }, 200);
}

// Load ride data from sessionStorage
function loadRideData() {
    const stored = sessionStorage.getItem('phame_ride_match');
    if (stored) {
        rideData = JSON.parse(stored);
    } else {
        // Fallback demo data
        rideData = {
            ride_id: 'PHM-' + new Date().getFullYear() + '-' + Math.floor(Math.random() * 1000000).toString().padStart(6, '0'),
            rider: {
                name: 'Kwame Ansah',
                rating: 4.9,
                vehicle: 'Okada',
                vehicle_number: 'GW 1234-25',
                phone: '+233 50 123 4567',
                avatar: 'https://ui-avatars.com/api/?name=Kwame+Ansah&background=5B21B6&color=fff&bold=true&size=80'
            },
            pickup: { address: 'Bechem Market' },
            destination: { address: 'Presbyterian Junction' },
            vehicle: { name: 'Okada', icon: 'fa-motorcycle' },
            payment_method: 'cash',
            estimated_fare: { min: 8, max: 12 },
            distance: 2.4,
            duration: 7,
            base_fare: 5.00,
            distance_charge: 6.00,
            total_fare: 11.00,
            discount: 0,
            additional_charges: 0
        };
    }
    
    // Update UI
    if (pickupAddressSpan) pickupAddressSpan.textContent = rideData.pickup?.address || 'Pickup location';
    if (destAddressSpan) destAddressSpan.textContent = rideData.destination?.address || 'Destination';
    if (tripDistanceSpan) tripDistanceSpan.textContent = `${rideData.distance || 2.4} km`;
    if (tripDurationSpan) tripDurationSpan.textContent = `${rideData.duration || 7} mins`;
    
    const now = new Date();
    const formattedDate = now.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    const formattedTime = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    if (tripDateTimeSpan) tripDateTimeSpan.textContent = `${formattedDate}, ${formattedTime}`;
    
    if (rideIdSpan) rideIdSpan.textContent = rideData.ride_id || `PHM-${now.getFullYear()}-${Math.floor(Math.random() * 1000000)}`;
    if (baseFareSpan) baseFareSpan.textContent = `GH₵${rideData.base_fare?.toFixed(2) || '5.00'}`;
    if (distanceChargeSpan) distanceChargeSpan.textContent = `GH₵${rideData.distance_charge?.toFixed(2) || '6.00'}`;
    if (totalFareSpan) totalFareSpan.textContent = `GH₵${rideData.total_fare?.toFixed(2) || '11.00'}`;
    
    // Payment method display
    const isCash = rideData.payment_method === 'cash';
    if (paymentMethodSpan) paymentMethodSpan.textContent = isCash ? 'Cash' : 'Mobile Money';
    if (paymentIcon) paymentIcon.className = isCash ? 'fas fa-money-bill-wave' : 'fas fa-mobile-alt';
    
    // Rider info
    if (riderNameSpan) riderNameSpan.textContent = rideData.rider?.name || 'Rider';
    if (vehicleTypeSpan) vehicleTypeSpan.textContent = rideData.rider?.vehicle || rideData.vehicle?.name || 'Okada';
    if (vehicleNumberSpan) vehicleNumberSpan.textContent = rideData.rider?.vehicle_number || 'GW 1234-25';
    if (riderRatingSpan) riderRatingSpan.textContent = rideData.rider?.rating || '4.9';
    if (riderAvatar) riderAvatar.src = rideData.rider?.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(rideData.rider?.name || 'Rider')}&background=5B21B6&color=fff&bold=true&size=80`;
}

// ========== Rating System ==========
function setupStars() {
    const stars = document.querySelectorAll('.stars-container i');
    stars.forEach(star => {
        star.addEventListener('click', () => {
            const rating = parseInt(star.dataset.rating);
            selectedRating = rating;
            stars.forEach((s, index) => {
                if (index < rating) {
                    s.className = 'fas fa-star active';
                } else {
                    s.className = 'far fa-star';
                }
            });
        });
        
        star.addEventListener('mouseenter', () => {
            const rating = parseInt(star.dataset.rating);
            stars.forEach((s, index) => {
                if (index < rating) {
                    s.className = 'fas fa-star';
                }
            });
        });
        
        star.addEventListener('mouseleave', () => {
            stars.forEach((s, index) => {
                if (index < selectedRating) {
                    s.className = 'fas fa-star active';
                } else {
                    s.className = 'far fa-star';
                }
            });
        });
    });
}

async function submitRating() {
    if (ratingSubmitted) {
        alert('You have already rated this ride.');
        return;
    }
    
    if (selectedRating === 0) {
        alert('Please select a rating for your rider');
        return;
    }
    
    showLoading(true);
    
    const review = reviewText.value.trim();
    const ratingData = {
        ride_id: rideData.ride_id,
        rider_id: rideData.rider?.name || 'unknown',
        rating: selectedRating,
        review: review,
        timestamp: new Date().toISOString()
    };
    
    // Mock API call
    await new Promise(resolve => setTimeout(resolve, 800));
    
    showLoading(false);
    ratingSubmitted = true;
    submitRatingBtn.textContent = '✓ Rating Submitted';
    submitRatingBtn.disabled = true;
    submitRatingBtn.style.opacity = '0.6';
    
    alert(`Thank you for rating! You gave ${selectedRating} star${selectedRating > 1 ? 's' : ''}.`);
}

// ========== Receipt Generation ==========
function generateReceiptHTML() {
    const now = new Date();
    return `
        <div style="text-align: center; margin-bottom: 20px;">
            <h2 style="color: #5B21B6;">PHAME</h2>
            <p style="font-size: 0.7rem; color: #6B7280;">Ride. Send. Move.</p>
        </div>
        <div class="receipt-row"><strong>Ride ID:</strong> <span>${rideData.ride_id}</span></div>
        <div class="receipt-row"><strong>Date:</strong> <span>${now.toLocaleDateString()}</span></div>
        <div class="receipt-row"><strong>Time:</strong> <span>${now.toLocaleTimeString()}</span></div>
        <div class="receipt-row"><strong>Pickup:</strong> <span>${rideData.pickup?.address || 'Pickup location'}</span></div>
        <div class="receipt-row"><strong>Destination:</strong> <span>${rideData.destination?.address || 'Destination'}</span></div>
        <div class="receipt-row"><strong>Distance:</strong> <span>${rideData.distance || 2.4} km</span></div>
        <div class="receipt-row"><strong>Duration:</strong> <span>${rideData.duration || 7} mins</span></div>
        <div class="receipt-row"><strong>Rider:</strong> <span>${rideData.rider?.name || 'Rider'}</span></div>
        <div class="receipt-row"><strong>Vehicle:</strong> <span>${rideData.rider?.vehicle || rideData.vehicle?.name || 'Okada'} (${rideData.rider?.vehicle_number || 'GW 1234-25'})</span></div>
        <div class="receipt-row"><strong>Payment Method:</strong> <span>${rideData.payment_method === 'cash' ? 'Cash' : 'Mobile Money'}</span></div>
        <hr style="margin: 15px 0; border-color: #E5E7EB;">
        <div class="receipt-row"><strong>Base Fare:</strong> <span>GH₵${rideData.base_fare?.toFixed(2) || '5.00'}</span></div>
        <div class="receipt-row"><strong>Distance Charge:</strong> <span>GH₵${rideData.distance_charge?.toFixed(2) || '6.00'}</span></div>
        ${rideData.discount > 0 ? `<div class="receipt-row"><strong>Discount:</strong> <span>-GH₵${rideData.discount.toFixed(2)}</span></div>` : ''}
        <div class="receipt-row receipt-total"><strong>Total Paid:</strong> <span>GH₵${rideData.total_fare?.toFixed(2) || '11.00'}</span></div>
        <hr style="margin: 15px 0; border-color: #E5E7EB;">
        <div style="text-align: center; font-size: 0.7rem; color: #9CA3AF;">
            <p>Thank you for riding with PHAME!</p>
            <p>Safe travels!</p>
        </div>
    `;
}

function viewReceipt() {
    const receiptDetails = document.getElementById('receiptDetails');
    if (receiptDetails) {
        receiptDetails.innerHTML = generateReceiptHTML();
    }
    receiptModal.style.display = 'flex';
}

function closeReceiptModal() {
    receiptModal.style.display = 'none';
}

function downloadReceipt() {
    const receiptHTML = generateReceiptHTML();
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
        <html>
        <head>
            <title>PHAME Receipt - ${rideData.ride_id}</title>
            <style>
                body { font-family: 'Poppins', sans-serif; padding: 40px; max-width: 500px; margin: 0 auto; }
                h2 { color: #5B21B6; }
                .receipt-row { display: flex; justify-content: space-between; margin-bottom: 10px; }
                .receipt-total { font-weight: bold; font-size: 1.1rem; padding-top: 10px; border-top: 1px solid #ccc; margin-top: 10px; }
                hr { margin: 15px 0; }
            </style>
        </head>
        <body>${receiptHTML}</body>
        </html>
    `);
    printWindow.document.close();
    printWindow.print();
}

// ========== Report Rider ==========
function openReportModal() {
    reportModal.style.display = 'flex';
}

function closeReportModal() {
    reportModal.style.display = 'none';
    document.querySelectorAll('.report-reason').forEach(btn => btn.classList.remove('selected'));
    document.getElementById('reportDetails').value = '';
}

function submitReport() {
    const selectedReason = document.querySelector('.report-reason.selected');
    const details = document.getElementById('reportDetails').value;
    
    if (!selectedReason) {
        alert('Please select a reason for reporting');
        return;
    }
    
    showLoading(true);
    
    // Mock API call
    setTimeout(() => {
        showLoading(false);
        alert(`✅ Report submitted successfully.\nReason: ${selectedReason.dataset.reason}\nOur team will review this within 24 hours.`);
        closeReportModal();
    }, 800);
}

// Setup report reason selection
function setupReportReasons() {
    document.querySelectorAll('.report-reason').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.report-reason').forEach(b => b.classList.remove('selected'));
            btn.classList.add('selected');
        });
    });
}

// ========== Safety Follow-up ==========
function setupSafetyFollowup() {
    safetyYesBtn?.addEventListener('click', () => {
        alert('👍 Thank you for your feedback! We\'re glad you felt safe.');
    });
    
    safetyNoBtn?.addEventListener('click', () => {
        const feedbackDiv = document.getElementById('safetyFeedback');
        feedbackDiv.style.display = 'block';
    });
    
    const submitFeedbackBtn = document.querySelector('.submit-feedback-btn');
    submitFeedbackBtn?.addEventListener('click', () => {
        const feedback = document.querySelector('#safetyFeedback textarea').value;
        if (feedback) {
            alert('Thank you for your feedback. A PHAME representative will follow up within 24 hours.');
            document.getElementById('safetyFeedback').style.display = 'none';
            document.querySelector('#safetyFeedback textarea').value = '';
        } else {
            alert('Please share your concerns before submitting.');
        }
    });
}

// ========== Quick Actions ==========
function setupQuickActions() {
    dashboardBtn?.addEventListener('click', () => {
        window.location.href = 'dashboard.html';
    });
    
    historyBtn?.addEventListener('click', () => {
        alert('📋 Ride History - Coming soon!');
    });
    
    sendBtn?.addEventListener('click', () => {
        window.location.href = 'send-route.html';
    });
    
    safetyCenterBtn?.addEventListener('click', () => {
        alert('🛡️ Safety Center - View safety tips and emergency contacts');
    });
}

// ========== Event Listeners ==========
function setupEventListeners() {
    submitRatingBtn?.addEventListener('click', submitRating);
    viewReceiptBtn?.addEventListener('click', viewReceipt);
    reportLink?.addEventListener('click', (e) => {
        e.preventDefault();
        openReportModal();
    });
    
    // Modal close buttons
    document.getElementById('closeReceiptBtn')?.addEventListener('click', closeReceiptModal);
    document.querySelector('.close-receipt-footer')?.addEventListener('click', closeReceiptModal);
    document.getElementById('cancelReportBtn')?.addEventListener('click', closeReportModal);
    
    // Receipt action buttons
    document.querySelector('.download-pdf-btn')?.addEventListener('click', downloadReceipt);
    document.querySelector('.share-receipt-btn')?.addEventListener('click', () => {
        alert('📤 Share receipt feature coming soon!');
    });
    
    // Submit report
    document.getElementById('submitReportBtn')?.addEventListener('click', submitReport);
    
    // Close modals on outside click
    window.addEventListener('click', (e) => {
        if (e.target === receiptModal) closeReceiptModal();
        if (e.target === reportModal) closeReportModal();
    });
}

// ========== Initialize ==========
function init() {
    loadRideData();
    setupStars();
    setupReportReasons();
    setupSafetyFollowup();
    setupQuickActions();
    setupEventListeners();
    
    // Trigger confetti animation
    setTimeout(() => {
        showConfetti();
    }, 500);
}

// Start the app
init();