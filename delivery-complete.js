// delivery-complete.js
/**
 * PHAME Delivery Complete Page
 * Features: Success animation, delivery summary, payment breakdown,
 * rating system, review submission, receipt, report issue
 */

'use strict';

// ========== DOM Elements ==========
const deliveryIdSpan = document.getElementById('deliveryId');
const deliveryDateTimeSpan = document.getElementById('deliveryDateTime');
const pickupAddressSpan = document.getElementById('pickupAddress');
const destAddressSpan = document.getElementById('destAddress');
const deliveryDistanceSpan = document.getElementById('deliveryDistance');
const deliveryDurationSpan = document.getElementById('deliveryDuration');
const deliveryVehicleSpan = document.getElementById('deliveryVehicle');
const totalFeeSpan = document.getElementById('totalFee');
const baseFareSpan = document.getElementById('baseFare');
const distanceChargeSpan = document.getElementById('distanceCharge');
const totalFareSpan = document.getElementById('totalFare');
const paymentMethodSpan = document.getElementById('paymentMethod');
const paymentIcon = document.getElementById('paymentIcon');
const riderAvatar = document.getElementById('riderAvatar');
const riderNameSpan = document.getElementById('riderName');
const riderVehicleSpan = document.getElementById('riderVehicle');
const riderVehicleNumberSpan = document.getElementById('riderVehicleNumber');
const riderRatingSpan = document.getElementById('riderRating');
const riderPhoneSpan = document.getElementById('riderPhone');
const completionTimeSpan = document.getElementById('completionTime');
const deliveryCompleteTimeSpan = document.getElementById('deliveryCompleteTime');

const starsContainer = document.getElementById('starsContainer');
const reviewText = document.getElementById('reviewText');
const submitRatingBtn = document.getElementById('submitRatingBtn');
const reportBtn = document.getElementById('reportBtn');
const dashboardBtn = document.getElementById('dashboardBtn');
const deliveryHistoryBtn = document.getElementById('deliveryHistoryBtn');
const bookRideBtn = document.getElementById('bookRideBtn');
const sendParcelBtn = document.getElementById('sendParcelBtn');
const viewReceiptBtn = document.getElementById('viewReceiptBtn');
const downloadReceiptBtn = document.getElementById('downloadReceiptBtn');
const shareReceiptBtn = document.getElementById('shareReceiptBtn');

// Report modal elements
const reportModal = document.getElementById('reportModal');
const submitReportBtn = document.getElementById('submitReportBtn');
const cancelReportBtn = document.getElementById('cancelReportBtn');
const reportDetails = document.getElementById('reportDetails');

// Receipt modal elements
const receiptModal = document.getElementById('receiptModal');
const closeReceiptModal = document.getElementById('closeReceiptModal');
const downloadReceiptFromModal = document.getElementById('downloadReceiptFromModal');
const shareReceiptFromModal = document.getElementById('shareReceiptFromModal');

// Loading overlay
const loadingOverlay = document.getElementById('loadingOverlay');

// Delivery data
let deliveryData = null;
let selectedRating = 0;
let ratingSubmitted = false;
let reportSubmitted = false;

// ========== Helper Functions ==========
function showLoading(show) {
    loadingOverlay.style.display = show ? 'flex' : 'none';
}

function showConfetti() {
    canvasConfetti({
        particleCount: 120,
        spread: 80,
        origin: { y: 0.5 },
        colors: ['#5B21B6', '#F97316', '#10B981', '#7C3AED']
    });
    setTimeout(() => {
        canvasConfetti({
            particleCount: 60,
            spread: 100,
            origin: { y: 0.6 },
            startVelocity: 25,
            colors: ['#FB923C', '#4C1D95', '#059669']
        });
    }, 300);
}

// Load delivery data
function loadDeliveryData() {
    const stored = sessionStorage.getItem('phame_delivery_request');
    if (stored) {
        deliveryData = JSON.parse(stored);
    } else {
        // Fallback demo data
        deliveryData = {
            delivery_id: 'PHD-' + new Date().getFullYear() + '-' + Math.floor(Math.random() * 1000000).toString().padStart(6, '0'),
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
            vehicle: { name: 'Okada', icon: 'fa-truck' },
            payment_method: 'cash',
            estimated_fare: { min: 8, max: 12 },
            distance: 4.5,
            duration: 15,
            base_fare: 5.00,
            distance_charge: 7.00,
            total_fare: 12.00,
            discount: 0,
            waiting_charge: 0,
            status: 'delivered'
        };
    }
    
    // Update UI
    const now = new Date();
    const formattedDate = now.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    const formattedTime = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const fullDateTime = `${formattedDate}, ${formattedTime}`;
    
    if (deliveryIdSpan) deliveryIdSpan.textContent = deliveryData.delivery_id || `PHD-${now.getFullYear()}-${Math.floor(Math.random() * 1000000)}`;
    if (deliveryDateTimeSpan) deliveryDateTimeSpan.textContent = fullDateTime;
    if (completionTimeSpan) completionTimeSpan.textContent = fullDateTime;
    if (deliveryCompleteTimeSpan) deliveryCompleteTimeSpan.textContent = `Completed: ${fullDateTime}`;
    if (pickupAddressSpan) pickupAddressSpan.textContent = deliveryData.pickup?.address || 'Pickup location';
    if (destAddressSpan) destAddressSpan.textContent = deliveryData.destination?.address || 'Delivery location';
    if (deliveryDistanceSpan) deliveryDistanceSpan.textContent = `${deliveryData.distance || 4.5} km`;
    if (deliveryDurationSpan) deliveryDurationSpan.textContent = `${deliveryData.duration || 15} mins`;
    if (deliveryVehicleSpan) deliveryVehicleSpan.textContent = deliveryData.vehicle?.name || deliveryData.rider?.vehicle || 'Okada';
    if (totalFeeSpan) totalFeeSpan.textContent = `GH₵${deliveryData.total_fare?.toFixed(2) || '12.00'}`;
    if (baseFareSpan) baseFareSpan.textContent = `GH₵${deliveryData.base_fare?.toFixed(2) || '5.00'}`;
    if (distanceChargeSpan) distanceChargeSpan.textContent = `GH₵${deliveryData.distance_charge?.toFixed(2) || '7.00'}`;
    if (totalFareSpan) totalFareSpan.textContent = `GH₵${deliveryData.total_fare?.toFixed(2) || '12.00'}`;
    
    // Payment method display (no status)
    const isCash = deliveryData.payment_method === 'cash';
    const methodText = isCash ? 'Cash' : 'Mobile Money';
    if (paymentMethodSpan) paymentMethodSpan.textContent = methodText;
    if (paymentIcon) paymentIcon.className = isCash ? 'fas fa-money-bill-wave' : 'fas fa-mobile-alt';
    
    // Rider info
    if (riderNameSpan) riderNameSpan.textContent = deliveryData.rider?.name || 'Rider';
    if (riderVehicleSpan) riderVehicleSpan.textContent = deliveryData.rider?.vehicle || deliveryData.vehicle?.name || 'Okada';
    if (riderVehicleNumberSpan) riderVehicleNumberSpan.textContent = deliveryData.rider?.vehicle_number || 'GW 1234-25';
    if (riderRatingSpan) riderRatingSpan.textContent = deliveryData.rider?.rating || '4.9';
    if (riderPhoneSpan) riderPhoneSpan.textContent = deliveryData.rider?.phone || '+233 50 123 4567';
    if (riderAvatar) riderAvatar.src = deliveryData.rider?.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(deliveryData.rider?.name || 'Rider')}&background=5B21B6&color=fff&bold=true&size=80`;
    
    // Receipt preview
    const receiptNumber = `RCP-${now.getFullYear()}-${String(Math.floor(Math.random() * 10000)).padStart(4, '0')}`;
    document.getElementById('receiptNumber').textContent = receiptNumber;
    document.getElementById('receiptDeliveryId').textContent = deliveryData.delivery_id || '—';
    document.getElementById('receiptDate').textContent = formattedDate;
    document.getElementById('receiptPickup').textContent = deliveryData.pickup?.address || '—';
    document.getElementById('receiptDest').textContent = deliveryData.destination?.address || '—';
    document.getElementById('receiptPayment').textContent = isCash ? 'Cash' : 'Mobile Money';
    document.getElementById('receiptTotal').textContent = `GH₵${deliveryData.total_fare?.toFixed(2) || '12.00'}`;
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
        alert('You have already rated this delivery.');
        return;
    }
    
    if (selectedRating === 0) {
        alert('Please select a rating for your rider');
        return;
    }
    
    showLoading(true);
    
    const review = reviewText.value.trim();
    const ratingData = {
        delivery_id: deliveryData.delivery_id,
        rider_id: deliveryData.rider?.name || 'unknown',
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

// ========== Report Issue ==========
function openReportModal() {
    reportModal.style.display = 'flex';
}

function closeReportModal() {
    reportModal.style.display = 'none';
    document.querySelectorAll('.report-reason').forEach(btn => btn.classList.remove('selected'));
    reportDetails.value = '';
}

function submitReport() {
    const selectedReason = document.querySelector('.report-reason.selected');
    if (!selectedReason) {
        alert('Please select a reason for reporting');
        return;
    }
    
    if (reportSubmitted) {
        alert('You have already submitted a report for this delivery.');
        return;
    }
    
    showLoading(true);
    
    setTimeout(() => {
        showLoading(false);
        reportSubmitted = true;
        alert(`✅ Report submitted successfully.\nReason: ${selectedReason.dataset.reason}\nOur team will review this within 24 hours.`);
        closeReportModal();
    }, 800);
}

function setupReportReasons() {
    document.querySelectorAll('.report-reason').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.report-reason').forEach(b => b.classList.remove('selected'));
            btn.classList.add('selected');
        });
    });
}

// ========== Receipt Functions ==========
function viewReceipt() {
    const receiptBody = document.getElementById('receiptBody');
    const now = new Date();
    const formattedDate = now.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    const isCash = deliveryData.payment_method === 'cash';
    
    receiptBody.innerHTML = `
        <div style="text-align:center;margin-bottom:16px;">
            <h2 style="color:#5B21B6;">PHAME</h2>
            <p style="font-size:0.7rem;color:#6B7280;">Ride. Send. Move.</p>
            <p style="font-size:0.75rem;font-weight:600;margin-top:4px;">Delivery Receipt</p>
        </div>
        <div class="receipt-row"><span>Receipt #</span><span>RCP-${now.getFullYear()}-${String(Math.floor(Math.random() * 10000)).padStart(4, '0')}</span></div>
        <div class="receipt-row"><span>Delivery ID</span><span>${deliveryData.delivery_id || '—'}</span></div>
        <div class="receipt-row"><span>Date</span><span>${formattedDate}</span></div>
        <div class="receipt-row"><span>Time</span><span>${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span></div>
        <div class="receipt-row"><span>Pickup</span><span>${deliveryData.pickup?.address || '—'}</span></div>
        <div class="receipt-row"><span>Delivery Location</span><span>${deliveryData.destination?.address || '—'}</span></div>
        <div class="receipt-row"><span>Vehicle</span><span>${deliveryData.vehicle?.name || deliveryData.rider?.vehicle || 'Okada'}</span></div>
        <div class="receipt-row"><span>Rider</span><span>${deliveryData.rider?.name || 'Rider'}</span></div>
        <div class="receipt-row"><span>Payment Method</span><span>${isCash ? 'Cash' : 'Mobile Money'}</span></div>
        <div class="receipt-row"><span>Distance</span><span>${deliveryData.distance || 4.5} km</span></div>
        <div class="receipt-row"><span>Duration</span><span>${deliveryData.duration || 15} mins</span></div>
        <div style="border-top:1px solid var(--border-light);margin:10px 0;"></div>
        <div class="receipt-row"><span>Base Fare</span><span>GH₵${deliveryData.base_fare?.toFixed(2) || '5.00'}</span></div>
        <div class="receipt-row"><span>Distance Charge</span><span>GH₵${deliveryData.distance_charge?.toFixed(2) || '7.00'}</span></div>
        ${deliveryData.discount > 0 ? `<div class="receipt-row"><span>Discount</span><span>-GH₵${deliveryData.discount.toFixed(2)}</span></div>` : ''}
        <div class="receipt-row receipt-total"><span>Total Fee</span><span>GH₵${deliveryData.total_fare?.toFixed(2) || '12.00'}</span></div>
        <div style="text-align:center;font-size:0.7rem;color:#9CA3AF;margin-top:16px;">
            <p>Thank you for using PHAME Send!</p>
            <p>Safe deliveries!</p>
        </div>
    `;
    
    receiptModal.style.display = 'flex';
}

function closeReceipt() {
    receiptModal.style.display = 'none';
}

function downloadReceipt() {
    const isCash = deliveryData.payment_method === 'cash';
    const now = new Date();
    const receiptHTML = `
        <div style="text-align:center;margin-bottom:16px;">
            <h2 style="color:#5B21B6;">PHAME</h2>
            <p style="font-size:0.7rem;color:#6B7280;">Ride. Send. Move.</p>
            <p style="font-size:0.75rem;font-weight:600;margin-top:4px;">Delivery Receipt</p>
        </div>
        <div class="receipt-row"><strong>Receipt #</strong> <span>RCP-${now.getFullYear()}-${String(Math.floor(Math.random() * 10000)).padStart(4, '0')}</span></div>
        <div class="receipt-row"><strong>Delivery ID</strong> <span>${deliveryData.delivery_id || '—'}</span></div>
        <div class="receipt-row"><strong>Date</strong> <span>${now.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</span></div>
        <div class="receipt-row"><strong>Time</strong> <span>${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span></div>
        <div class="receipt-row"><strong>Pickup</strong> <span>${deliveryData.pickup?.address || '—'}</span></div>
        <div class="receipt-row"><strong>Delivery Location</strong> <span>${deliveryData.destination?.address || '—'}</span></div>
        <div class="receipt-row"><strong>Vehicle</strong> <span>${deliveryData.vehicle?.name || deliveryData.rider?.vehicle || 'Okada'}</span></div>
        <div class="receipt-row"><strong>Rider</strong> <span>${deliveryData.rider?.name || 'Rider'}</span></div>
        <div class="receipt-row"><strong>Payment Method</strong> <span>${isCash ? 'Cash' : 'Mobile Money'}</span></div>
        <div class="receipt-row"><strong>Distance</strong> <span>${deliveryData.distance || 4.5} km</span></div>
        <div class="receipt-row"><strong>Duration</strong> <span>${deliveryData.duration || 15} mins</span></div>
        <hr>
        <div class="receipt-row"><strong>Base Fare</strong> <span>GH₵${deliveryData.base_fare?.toFixed(2) || '5.00'}</span></div>
        <div class="receipt-row"><strong>Distance Charge</strong> <span>GH₵${deliveryData.distance_charge?.toFixed(2) || '7.00'}</span></div>
        ${deliveryData.discount > 0 ? `<div class="receipt-row"><strong>Discount</strong> <span>-GH₵${deliveryData.discount.toFixed(2)}</span></div>` : ''}
        <div class="receipt-row receipt-total"><strong>Total Fee</strong> <span>GH₵${deliveryData.total_fare?.toFixed(2) || '12.00'}</span></div>
        <div style="text-align:center;font-size:0.7rem;color:#9CA3AF;margin-top:16px;">
            <p>Thank you for using PHAME Send!</p>
            <p>Safe deliveries!</p>
        </div>
    `;
    
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
        <html>
        <head>
            <title>PHAME Receipt - ${deliveryData.delivery_id}</title>
            <style>
                body { font-family: 'Poppins', sans-serif; padding: 40px; max-width: 500px; margin: 0 auto; }
                h2 { color: #5B21B6; }
                .receipt-row { display: flex; justify-content: space-between; margin-bottom: 8px; font-size: 0.85rem; }
                .receipt-total { font-weight: bold; font-size: 1.1rem; padding-top: 10px; border-top: 2px solid #111827; margin-top: 10px; }
                hr { margin: 15px 0; }
                .header { text-align: center; margin-bottom: 20px; }
                .footer { text-align: center; font-size: 0.7rem; color: #9CA3AF; margin-top: 20px; }
            </style>
        </head>
        <body>
            <div class="header">
                <h2>PHAME</h2>
                <p>Ride. Send. Move.</p>
            </div>
            ${receiptHTML}
            <div class="footer">
                <p>Thank you for using PHAME Send!</p>
                <p>Safe deliveries!</p>
            </div>
        </body>
        </html>
    `);
    printWindow.document.close();
    printWindow.print();
}

function shareReceipt() {
    alert('📤 Share receipt - Coming soon!');
}

// ========== Quick Actions ==========
function setupQuickActions() {
    dashboardBtn?.addEventListener('click', () => {
        window.location.href = 'dashboard.html';
    });
    
    deliveryHistoryBtn?.addEventListener('click', () => {
        alert('📋 Delivery History - Coming soon!');
    });
    
    bookRideBtn?.addEventListener('click', () => {
        window.location.href = 'ride-route.html';
    });
    
    sendParcelBtn?.addEventListener('click', () => {
        window.location.href = 'send-route.html';
    });
}

// ========== Event Listeners ==========
function setupEventListeners() {
    submitRatingBtn?.addEventListener('click', submitRating);
    reportBtn?.addEventListener('click', openReportModal);
    submitReportBtn?.addEventListener('click', submitReport);
    cancelReportBtn?.addEventListener('click', closeReportModal);
    viewReceiptBtn?.addEventListener('click', viewReceipt);
    downloadReceiptBtn?.addEventListener('click', downloadReceipt);
    shareReceiptBtn?.addEventListener('click', shareReceipt);
    closeReceiptModal?.addEventListener('click', closeReceipt);
    downloadReceiptFromModal?.addEventListener('click', downloadReceipt);
    shareReceiptFromModal?.addEventListener('click', shareReceipt);
    
    // Close modals on outside click
    window.addEventListener('click', (e) => {
        if (e.target === reportModal) closeReportModal();
        if (e.target === receiptModal) closeReceipt();
    });
}

// ========== Initialize ==========
function init() {
    loadDeliveryData();
    setupStars();
    setupReportReasons();
    setupQuickActions();
    setupEventListeners();
    
    // Trigger confetti after page load
    setTimeout(() => {
        showConfetti();
    }, 400);
}

// Start the app
init();