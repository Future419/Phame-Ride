// ride-history.js
/**
 * PHAME Ride History Page
 * Features: Stats, search, filters, ride cards, detail modal,
 * receipt viewing, rebook, load more
 */

'use strict';

// ========== DOM Elements ==========
const backBtn = document.getElementById('backBtn');
const searchToggleBtn = document.getElementById('searchToggleBtn');
const searchContainer = document.getElementById('searchContainer');
const searchInput = document.getElementById('searchInput');
const clearSearchBtn = document.getElementById('clearSearchBtn');
const ridesList = document.getElementById('ridesList');
const loadMoreBtn = document.getElementById('loadMoreBtn');
const loadingIndicator = document.getElementById('loadingIndicator');
const emptyState = document.getElementById('emptyState');
const bookFirstBtn = document.getElementById('bookFirstBtn');
const filtersContainer = document.getElementById('filtersContainer');
const loadingOverlay = document.getElementById('loadingOverlay');

// Stats
const totalRidesSpan = document.getElementById('totalRides');
const totalSpentSpan = document.getElementById('totalSpent');
const completedRidesSpan = document.getElementById('completedRides');
const cancelledRidesSpan = document.getElementById('cancelledRides');

// Modals
const rideDetailModal = document.getElementById('rideDetailModal');
const closeDetailModal = document.getElementById('closeDetailModal');
const detailBody = document.getElementById('detailBody');
const detailFooter = document.getElementById('detailFooter');
const viewReceiptBtn = document.getElementById('viewReceiptBtn');
const downloadReceiptBtn = document.getElementById('downloadReceiptBtn');
const shareReceiptBtn = document.getElementById('shareReceiptBtn');
const rebookBtn = document.getElementById('rebookBtn');

const receiptModal = document.getElementById('receiptModal');
const closeReceiptModal = document.getElementById('closeReceiptModal');
const receiptBody = document.getElementById('receiptBody');
const downloadReceiptFromModal = document.getElementById('downloadReceiptFromModal');
const shareReceiptFromModal = document.getElementById('shareReceiptFromModal');

// State
let allRides = [];
let filteredRides = [];
let displayedRides = [];
let currentPage = 0;
const RIDES_PER_PAGE = 10;
let currentFilter = 'all';
let currentSearch = '';
let selectedRideId = null;
let selectedRide = null;

// ========== Mock Data ==========
function generateMockRides() {
    const statuses = ['completed', 'completed', 'completed', 'cancelled', 'pending'];
    const vehicles = ['Okada', 'Pragia', 'Car'];
    const payments = ['cash', 'mobile_money'];
    const pickupLocations = ['Bechem Market', 'Goaso Station', 'Ahafo Regional Hospital', 'Bechem SHS', 'Presbyterian Junction'];
    const destLocations = ['Presbyterian Junction', 'Bechem Market', 'Goaso Station', 'Ahafo Regional Hospital', 'Bechem SHS'];
    const riderNames = ['Kwame Ansah', 'Ama Serwaa', 'Yaw Boateng', 'Esi Mensah', 'Kojo Asante'];
    const baseFares = [5, 6, 7, 8, 4];
    const distanceCharges = [4, 5, 6, 7, 3];
    const totalFares = [9, 11, 13, 15, 7];
    const distances = [1.2, 2.4, 3.1, 4.5, 1.8];
    const durations = [5, 8, 10, 14, 6];
    
    const rides = [];
    const now = new Date();
    
    for (let i = 1; i <= 35; i++) {
        const status = statuses[i % statuses.length];
        const vehicleIndex = i % vehicles.length;
        const paymentIndex = i % payments.length;
        const pickupIndex = i % pickupLocations.length;
        const destIndex = (i + 1) % destLocations.length;
        const riderIndex = i % riderNames.length;
        const fareIndex = i % baseFares.length;
        
        const date = new Date(now);
        date.setDate(date.getDate() - i);
        date.setHours(8 + (i % 10), (i * 7) % 60, 0);
        
        rides.push({
            id: `PHM-${now.getFullYear()}-${String(100000 + i).padStart(6, '0')}`,
            status: status,
            date: date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }),
            time: date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            pickup: pickupLocations[pickupIndex],
            destination: destLocations[destIndex],
            vehicle: vehicles[vehicleIndex],
            payment: payments[paymentIndex],
            total_fare: totalFares[fareIndex],
            base_fare: baseFares[fareIndex],
            distance_charge: distanceCharges[fareIndex],
            distance: distances[fareIndex % distances.length],
            duration: durations[fareIndex % durations.length],
            rider_name: riderNames[riderIndex],
            rider_rating: (3.5 + (i % 15) / 10).toFixed(1),
            rider_vehicle: vehicles[vehicleIndex],
            rider_vehicle_number: `GW ${String(1000 + i * 7).padStart(4, '0')}-${String(10 + i).padStart(2, '0')}`,
            rider_phone: `+233 50 ${String(100000 + i * 3).padStart(6, '0')}`,
            timestamp: date.getTime()
        });
    }
    
    // Sort by date descending (newest first)
    return rides.sort((a, b) => b.timestamp - a.timestamp);
}

// ========== Helper Functions ==========
function showLoading(show) {
    loadingOverlay.style.display = show ? 'flex' : 'none';
}

function formatCurrency(amount) {
    return `GH₵${amount.toFixed(2)}`;
}

function getStatusClass(status) {
    const map = {
        'completed': 'completed',
        'cancelled': 'cancelled',
        'pending': 'pending'
    };
    return map[status] || 'pending';
}

function getStatusIcon(status) {
    const map = {
        'completed': 'fa-check-circle',
        'cancelled': 'fa-times-circle',
        'pending': 'fa-clock'
    };
    return map[status] || 'fa-clock';
}

// ========== Render Functions ==========
function renderStats() {
    const total = allRides.length;
    const completed = allRides.filter(r => r.status === 'completed').length;
    const cancelled = allRides.filter(r => r.status === 'cancelled').length;
    const totalSpent = allRides.filter(r => r.status === 'completed').reduce((sum, r) => sum + r.total_fare, 0);
    
    totalRidesSpan.textContent = total;
    completedRidesSpan.textContent = completed;
    cancelledRidesSpan.textContent = cancelled;
    totalSpentSpan.textContent = formatCurrency(totalSpent);
}

function renderRides() {
    const start = currentPage * RIDES_PER_PAGE;
    const end = start + RIDES_PER_PAGE;
    const pageRides = filteredRides.slice(start, end);
    
    if (currentPage === 0) {
        ridesList.innerHTML = '';
    }
    
    if (pageRides.length === 0 && currentPage === 0) {
        emptyState.style.display = 'block';
        ridesList.style.display = 'none';
        loadMoreBtn.style.display = 'none';
        return;
    }
    
    emptyState.style.display = 'none';
    ridesList.style.display = 'flex';
    
    pageRides.forEach(ride => {
        const card = document.createElement('div');
        card.className = 'ride-card';
        card.innerHTML = `
            <div class="ride-card-header">
                <span class="ride-date">${ride.date} · ${ride.time}</span>
                <span class="ride-status ${getStatusClass(ride.status)}">
                    <i class="fas ${getStatusIcon(ride.status)}"></i> ${ride.status.charAt(0).toUpperCase() + ride.status.slice(1)}
                </span>
            </div>
            <div class="ride-route">
                <div class="ride-point">
                    <i class="fas fa-circle pickup-dot"></i>
                    <span>${ride.pickup}</span>
                </div>
                <div class="ride-line"></div>
                <div class="ride-point">
                    <i class="fas fa-map-marker-alt dest-dot"></i>
                    <span>${ride.destination}</span>
                </div>
            </div>
            <div class="ride-card-footer">
                <div class="ride-meta">
                    <span><i class="fas fa-motorcycle"></i>${ride.vehicle}</span>
                    <span><i class="fas fa-${ride.payment === 'cash' ? 'money-bill-wave' : 'mobile-alt'}"></i>${ride.payment === 'cash' ? 'Cash' : 'Mobile Money'}</span>
                </div>
                <div style="display:flex;align-items:center;gap:12px;">
                    <span class="ride-fare">${formatCurrency(ride.total_fare)}</span>
                    <button class="view-details-btn" data-id="${ride.id}">View Details</button>
                </div>
            </div>
        `;
        ridesList.appendChild(card);
    });
    
    // Attach view details handlers
    document.querySelectorAll('.view-details-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const id = btn.dataset.id;
            openRideDetail(id);
        });
    });
    
    // Show/hide load more
    const hasMore = end < filteredRides.length;
    loadMoreBtn.style.display = hasMore ? 'block' : 'none';
}

function openRideDetail(rideId) {
    selectedRide = allRides.find(r => r.id === rideId);
    if (!selectedRide) return;
    
    selectedRideId = rideId;
    
    const statusIcon = getStatusIcon(selectedRide.status);
    const statusClass = getStatusClass(selectedRide.status);
    
    detailBody.innerHTML = `
        <div class="detail-row"><span class="label">Ride ID</span><span class="value">${selectedRide.id}</span></div>
        <div class="detail-row"><span class="label">Status</span><span class="value"><span class="ride-status ${statusClass}"><i class="fas ${statusIcon}"></i> ${selectedRide.status.charAt(0).toUpperCase() + selectedRide.status.slice(1)}</span></span></div>
        <div class="detail-row"><span class="label">Date & Time</span><span class="value">${selectedRide.date}, ${selectedRide.time}</span></div>
        <div class="detail-route">
            <div class="detail-point"><i class="fas fa-circle pickup-dot"></i> <span>${selectedRide.pickup}</span></div>
            <div class="detail-line"></div>
            <div class="detail-point"><i class="fas fa-map-marker-alt dest-dot"></i> <span>${selectedRide.destination}</span></div>
        </div>
        <div class="detail-row"><span class="label">Distance</span><span class="value">${selectedRide.distance} km</span></div>
        <div class="detail-row"><span class="label">Duration</span><span class="value">${selectedRide.duration} mins</span></div>
        <div class="detail-row"><span class="label">Vehicle</span><span class="value">${selectedRide.vehicle}</span></div>
        <div class="detail-row"><span class="label">Payment</span><span class="value">${selectedRide.payment === 'cash' ? 'Cash' : 'Mobile Money'}</span></div>
        <div class="detail-row"><span class="label">Rider</span><span class="value">${selectedRide.rider_name}</span></div>
        <div class="detail-row"><span class="label">Rider Rating</span><span class="value"><i class="fas fa-star" style="color:#F59E0B;"></i> ${selectedRide.rider_rating}</span></div>
        <div class="detail-fare-breakdown">
            <div class="detail-row"><span class="label">Base Fare</span><span class="value">${formatCurrency(selectedRide.base_fare)}</span></div>
            <div class="detail-row"><span class="label">Distance Charge</span><span class="value">${formatCurrency(selectedRide.distance_charge)}</span></div>
            <div class="detail-row" style="font-weight:800;border-top:2px solid var(--text-dark);padding-top:10px;margin-top:4px;">
                <span class="label">Total Fare</span>
                <span class="value">${formatCurrency(selectedRide.total_fare)}</span>
            </div>
        </div>
    `;
    
    rideDetailModal.style.display = 'flex';
}

function openReceipt(ride) {
    const rideData = ride || selectedRide;
    if (!rideData) return;
    
    receiptBody.innerHTML = `
        <div class="receipt-header">
            <h2>PHAME</h2>
            <p style="font-size:0.7rem;color:var(--text-muted);">Ride. Send. Move.</p>
            <p style="font-size:0.75rem;font-weight:600;margin-top:4px;">Ride Receipt</p>
        </div>
        <div class="receipt-row"><span>Ride ID</span><span>${rideData.id}</span></div>
        <div class="receipt-row"><span>Date</span><span>${rideData.date}</span></div>
        <div class="receipt-row"><span>Time</span><span>${rideData.time}</span></div>
        <div class="receipt-row"><span>Pickup</span><span>${rideData.pickup}</span></div>
        <div class="receipt-row"><span>Destination</span><span>${rideData.destination}</span></div>
        <div class="receipt-row"><span>Vehicle</span><span>${rideData.vehicle}</span></div>
        <div class="receipt-row"><span>Rider</span><span>${rideData.rider_name}</span></div>
        <div class="receipt-row"><span>Payment</span><span>${rideData.payment === 'cash' ? 'Cash' : 'Mobile Money'}</span></div>
        <div class="receipt-row"><span>Distance</span><span>${rideData.distance} km</span></div>
        <div class="receipt-row"><span>Duration</span><span>${rideData.duration} mins</span></div>
        <div style="border-top:1px solid var(--border-light);margin:10px 0;"></div>
        <div class="receipt-row"><span>Base Fare</span><span>${formatCurrency(rideData.base_fare)}</span></div>
        <div class="receipt-row"><span>Distance Charge</span><span>${formatCurrency(rideData.distance_charge)}</span></div>
        <div class="receipt-row receipt-total"><span>Total Fare</span><span>${formatCurrency(rideData.total_fare)}</span></div>
        <div class="receipt-footer">
            <p>Thank you for riding with PHAME!</p>
            <p>Safe travels!</p>
        </div>
    `;
    
    receiptModal.style.display = 'flex';
}

// ========== Filter and Search ==========
function applyFilters() {
    let result = [...allRides];
    
    // Apply status filter
    if (currentFilter !== 'all') {
        if (['completed', 'cancelled', 'pending'].includes(currentFilter)) {
            result = result.filter(r => r.status === currentFilter);
        } else if (['cash', 'mobile_money'].includes(currentFilter)) {
            result = result.filter(r => r.payment === currentFilter);
        } else if (['okada', 'pragia', 'car'].includes(currentFilter)) {
            result = result.filter(r => r.vehicle.toLowerCase() === currentFilter);
        } else if (currentFilter === 'this_week') {
            const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
            result = result.filter(r => r.timestamp > weekAgo);
        } else if (currentFilter === 'this_month') {
            const monthAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
            result = result.filter(r => r.timestamp > monthAgo);
        } else if (currentFilter === 'last_month') {
            const now = Date.now();
            const monthAgo = now - 30 * 24 * 60 * 60 * 1000;
            const twoMonthsAgo = now - 60 * 24 * 60 * 60 * 1000;
            result = result.filter(r => r.timestamp > twoMonthsAgo && r.timestamp <= monthAgo);
        }
    }
    
    // Apply search
    if (currentSearch.trim()) {
        const search = currentSearch.toLowerCase().trim();
        result = result.filter(r => 
            r.id.toLowerCase().includes(search) ||
            r.pickup.toLowerCase().includes(search) ||
            r.destination.toLowerCase().includes(search) ||
            r.rider_name.toLowerCase().includes(search) ||
            r.date.toLowerCase().includes(search)
        );
    }
    
    filteredRides = result;
    currentPage = 0;
    renderRides();
}

// ========== Event Listeners ==========
function setupEventListeners() {
    // Back button
    backBtn?.addEventListener('click', () => {
        window.location.href = 'dashboard.html';
    });
    
    // Search toggle
    searchToggleBtn?.addEventListener('click', () => {
        const isVisible = searchContainer.style.display !== 'none';
        searchContainer.style.display = isVisible ? 'none' : 'block';
        if (!isVisible) {
            searchInput.focus();
        }
    });
    
    // Search input
    searchInput?.addEventListener('input', (e) => {
        currentSearch = e.target.value;
        applyFilters();
    });
    
    // Clear search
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
        renderRides();
    });
    
    // Book first ride
    bookFirstBtn?.addEventListener('click', () => {
        window.location.href = 'ride-route.html';
    });
    
    // Close detail modal
    closeDetailModal?.addEventListener('click', () => {
        rideDetailModal.style.display = 'none';
    });
    
    window.addEventListener('click', (e) => {
        if (e.target === rideDetailModal) rideDetailModal.style.display = 'none';
        if (e.target === receiptModal) receiptModal.style.display = 'none';
    });
    
    // Receipt actions
    viewReceiptBtn?.addEventListener('click', () => {
        openReceipt(selectedRide);
    });
    
    downloadReceiptBtn?.addEventListener('click', () => {
        if (selectedRide) {
            downloadReceipt(selectedRide);
        }
    });
    
    shareReceiptBtn?.addEventListener('click', () => {
        if (selectedRide) {
            shareReceipt(selectedRide);
        }
    });
    
    rebookBtn?.addEventListener('click', () => {
        if (selectedRide) {
            rebookRide(selectedRide);
        }
    });
    
    // Close receipt modal
    closeReceiptModal?.addEventListener('click', () => {
        receiptModal.style.display = 'none';
    });
    
    downloadReceiptFromModal?.addEventListener('click', () => {
        const ride = selectedRide;
        if (ride) downloadReceipt(ride);
    });
    
    shareReceiptFromModal?.addEventListener('click', () => {
        const ride = selectedRide;
        if (ride) shareReceipt(ride);
    });
}

// ========== Receipt Functions ==========
function downloadReceipt(ride) {
    const receiptHTML = generateReceiptHTML(ride);
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
        <html>
        <head>
            <title>PHAME Receipt - ${ride.id}</title>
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
                <p>Thank you for riding with PHAME!</p>
                <p>Safe travels!</p>
            </div>
        </body>
        </html>
    `);
    printWindow.document.close();
    printWindow.print();
}

function shareReceipt(ride) {
    alert(`📤 Share receipt for ride ${ride.id} - Coming soon!`);
}

function rebookRide(ride) {
    const routeData = {
        pickup: { address: ride.pickup },
        destination: { address: ride.destination },
        vehicle: { name: ride.vehicle }
    };
    sessionStorage.setItem('phame_route_data', JSON.stringify(routeData));
    window.location.href = 'ride-route.html';
}

function generateReceiptHTML(ride) {
    return `
        <div class="receipt-row"><strong>Ride ID:</strong> <span>${ride.id}</span></div>
        <div class="receipt-row"><strong>Date:</strong> <span>${ride.date}</span></div>
        <div class="receipt-row"><strong>Time:</strong> <span>${ride.time}</span></div>
        <div class="receipt-row"><strong>Pickup:</strong> <span>${ride.pickup}</span></div>
        <div class="receipt-row"><strong>Destination:</strong> <span>${ride.destination}</span></div>
        <div class="receipt-row"><strong>Vehicle:</strong> <span>${ride.vehicle}</span></div>
        <div class="receipt-row"><strong>Rider:</strong> <span>${ride.rider_name}</span></div>
        <div class="receipt-row"><strong>Payment:</strong> <span>${ride.payment === 'cash' ? 'Cash' : 'Mobile Money'}</span></div>
        <div class="receipt-row"><strong>Distance:</strong> <span>${ride.distance} km</span></div>
        <div class="receipt-row"><strong>Duration:</strong> <span>${ride.duration} mins</span></div>
        <hr>
        <div class="receipt-row"><strong>Base Fare:</strong> <span>${formatCurrency(ride.base_fare)}</span></div>
        <div class="receipt-row"><strong>Distance Charge:</strong> <span>${formatCurrency(ride.distance_charge)}</span></div>
        <div class="receipt-row receipt-total"><strong>Total Fare:</strong> <span>${formatCurrency(ride.total_fare)}</span></div>
    `;
}

// ========== Initialize ==========
function init() {
    showLoading(true);
    
    // Load mock data
    setTimeout(() => {
        allRides = generateMockRides();
        filteredRides = [...allRides];
        renderStats();
        renderRides();
        setupEventListeners();
        showLoading(false);
    }, 500);
}

// Start the app
init();