// send-vehicle-selection.js
/**
 * PHAME Send Vehicle Selection Page
 * Features: Dynamic vehicle loading, map display, payment selection,
 * delivery note editing, request delivery
 */

'use strict';

// ========== DOM Elements ==========
const backBtn = document.getElementById('backBtn');
const supportBtn = document.getElementById('supportBtn');
const requestBtn = document.getElementById('requestBtn');
const requestFareSpan = document.getElementById('requestFare');
const vehiclesList = document.getElementById('vehiclesList');
const vehicleCountSpan = document.getElementById('vehicleCount');
const pickupAddressSpan = document.getElementById('pickupAddress');
const deliveryAddressSpan = document.getElementById('deliveryAddress');
const distanceText = document.getElementById('distanceText');
const durationText = document.getElementById('durationText');
const deliveryNoteText = document.getElementById('deliveryNoteText');
const confirmationText = document.getElementById('confirmationText');
const editNoteBtn = document.getElementById('editNoteBtn');
const noteModal = document.getElementById('noteModal');
const noteInput = document.getElementById('noteInput');
const saveNoteBtn = document.getElementById('saveNoteBtn');
const cancelNoteBtn = document.getElementById('cancelNoteBtn');
const loadingOverlay = document.getElementById('loadingOverlay');

// Google Maps variables
let map;
let directionsRenderer;
let pickupMarker;
let deliveryMarker;

// Delivery data
let deliveryData = null;
let selectedVehicle = null;
let selectedPayment = 'cash';
let deliveryNote = 'No delivery note provided';
let vehiclesData = [];

// Default center
const DEFAULT_CENTER = { lat: 5.6037, lng: -0.1870 };

// ========== Helper Functions ==========
function showLoading(show) {
    loadingOverlay.style.display = show ? 'flex' : 'none';
}

function loadDeliveryData() {
    const stored = sessionStorage.getItem('phame_delivery_data');
    if (stored) {
        deliveryData = JSON.parse(stored);
    } else {
        // Fallback demo data
        deliveryData = {
            pickup: { address: 'Bechem Market', lat: 5.6037, lng: -0.1870 },
            delivery: { address: 'Presbyterian Junction', lat: 5.6200, lng: -0.1700 },
            distance: 3100,
            distanceText: '3.1 km',
            duration: 600,
            durationText: '10 mins',
            fare: { min: 6, max: 10 },
            delivery_note: 'Call receiver before delivery'
        };
    }
    
    // Update UI
    if (pickupAddressSpan) pickupAddressSpan.textContent = deliveryData.pickup?.address || 'Pickup location';
    if (deliveryAddressSpan) deliveryAddressSpan.textContent = deliveryData.delivery?.address || 'Delivery location';
    if (distanceText) distanceText.textContent = deliveryData.distanceText || '—';
    if (durationText) durationText.textContent = deliveryData.durationText || '—';
    
    if (deliveryData.delivery_note) {
        deliveryNote = deliveryData.delivery_note;
        if (deliveryNoteText) deliveryNoteText.textContent = deliveryNote;
        if (noteInput) noteInput.value = deliveryNote;
    }
    
    if (confirmationText) {
        confirmationText.textContent = "Receiver's name and phone number confirmed on parcel ✓";
    }
}

// ========== Google Maps Initialization ==========
function initMap() {
    const pickupLat = deliveryData?.pickup?.lat || DEFAULT_CENTER.lat;
    const pickupLng = deliveryData?.pickup?.lng || DEFAULT_CENTER.lng;
    const destLat = deliveryData?.delivery?.lat || DEFAULT_CENTER.lat + 0.02;
    const destLng = deliveryData?.delivery?.lng || DEFAULT_CENTER.lng + 0.01;
    
    const pickupLocation = { lat: pickupLat, lng: pickupLng };
    const destLocation = { lat: destLat, lng: destLng };
    
    map = new google.maps.Map(document.getElementById('map'), {
        center: pickupLocation,
        zoom: 14,
        zoomControl: true,
        zoomControlOptions: { position: google.maps.ControlPosition.RIGHT_BOTTOM },
        mapTypeControl: false,
        fullscreenControl: false,
        streetViewControl: false
    });
    
    directionsRenderer = new google.maps.DirectionsRenderer({
        map: map,
        polylineOptions: {
            strokeColor: '#5B21B6',
            strokeWeight: 5,
            strokeOpacity: 0.8
        }
    });
    
    // Add markers
    pickupMarker = new google.maps.Marker({
        position: pickupLocation,
        map: map,
        icon: {
            path: google.maps.SymbolPath.CIRCLE,
            fillColor: '#10B981',
            fillOpacity: 1,
            strokeColor: '#FFFFFF',
            strokeWeight: 3,
            scale: 12
        },
        title: 'Pickup'
    });
    
    deliveryMarker = new google.maps.Marker({
        position: destLocation,
        map: map,
        icon: {
            path: google.maps.SymbolPath.CIRCLE,
            fillColor: '#F97316',
            fillOpacity: 1,
            strokeColor: '#FFFFFF',
            strokeWeight: 3,
            scale: 12
        },
        title: 'Delivery'
    });
    
    // Draw route
    const directionsService = new google.maps.DirectionsService();
    directionsService.route({
        origin: pickupLocation,
        destination: destLocation,
        travelMode: google.maps.TravelMode.DRIVING
    }, (result, status) => {
        if (status === 'OK') {
            directionsRenderer.setDirections(result);
            const bounds = new google.maps.LatLngBounds();
            bounds.extend(pickupLocation);
            bounds.extend(destLocation);
            map.fitBounds(bounds, { padding: 80 });
        }
    });
}

// ========== Dynamic Vehicle Loading ==========
async function loadDeliveryVehicles() {
    showLoading(true);
    
    // Mock API call to /api/vehicles/get_delivery_options.php
    const mockVehicles = [
        {
            id: 1,
            name: 'Okada Delivery',
            icon: 'fa-motorcycle',
            description: 'Fast and affordable delivery',
            suitable_for: 'Documents, Small Packages',
            pickup_time: 2,
            base_fare_min: 6,
            base_fare_max: 8,
            active: true
        },
        {
            id: 2,
            name: 'Pragia Delivery',
            icon: 'fa-truck',
            description: 'Extra carrying space',
            suitable_for: 'Medium Packages',
            pickup_time: 4,
            base_fare_min: 8,
            base_fare_max: 12,
            active: true
        },
        {
            id: 3,
            name: 'Car Delivery',
            icon: 'fa-car',
            description: 'Secure and comfortable transport',
            suitable_for: 'Large Packages',
            pickup_time: 5,
            base_fare_min: 12,
            base_fare_max: 18,
            active: true
        }
    ];
    
    await new Promise(resolve => setTimeout(resolve, 800));
    
    vehiclesData = mockVehicles.filter(v => v.active);
    renderVehicles();
    showLoading(false);
}

function renderVehicles() {
    if (!vehiclesList) return;
    
    if (vehiclesData.length === 0) {
        vehiclesList.innerHTML = '<div class="no-vehicles">No delivery vehicles available</div>';
        if (vehicleCountSpan) vehicleCountSpan.textContent = '0 vehicles';
        return;
    }
    
    if (vehicleCountSpan) vehicleCountSpan.textContent = `${vehiclesData.length} vehicles`;
    
    // Calculate fare multiplier based on distance
    const distanceKm = deliveryData?.distance ? deliveryData.distance / 1000 : 3;
    
    vehiclesList.innerHTML = vehiclesData.map(vehicle => {
        // Dynamic fare calculation
        const fareMin = Math.round(vehicle.base_fare_min * Math.max(0.8, Math.min(1.5, distanceKm / 2.5)));
        const fareMax = Math.round(vehicle.base_fare_max * Math.max(0.8, Math.min(1.5, distanceKm / 2.5)));
        
        return `
            <div class="vehicle-card" data-id="${vehicle.id}">
                <div class="check-badge"><i class="fas fa-check"></i></div>
                <div class="vehicle-icon"><i class="fas ${vehicle.icon}"></i></div>
                <div class="vehicle-info">
                    <div class="vehicle-name">${vehicle.name}</div>
                    <div class="vehicle-desc">${vehicle.description}</div>
                    <div class="vehicle-meta">
                        <span><i class="fas fa-clock"></i>${vehicle.pickup_time} min pickup</span>
                        <span><i class="fas fa-box"></i>${vehicle.suitable_for}</span>
                    </div>
                </div>
                <div class="vehicle-fare">
                    <div class="fare-amount">GH₵${fareMin} - GH₵${fareMax}</div>
                    <div class="fare-note">estimated</div>
                </div>
            </div>
        `;
    }).join('');
    
    // Attach click handlers
    document.querySelectorAll('.vehicle-card').forEach(card => {
        card.addEventListener('click', () => {
            const vehicleId = parseInt(card.dataset.id);
            selectVehicle(vehicleId);
        });
    });
}

function selectVehicle(vehicleId) {
    selectedVehicle = vehiclesData.find(v => v.id === vehicleId);
    if (!selectedVehicle) return;
    
    // Update UI
    document.querySelectorAll('.vehicle-card').forEach(card => {
        card.classList.remove('selected');
        const id = parseInt(card.dataset.id);
        if (id === vehicleId) {
            card.classList.add('selected');
        }
    });
    
    // Update request button
    const distanceKm = deliveryData?.distance ? deliveryData.distance / 1000 : 3;
    const fareMin = Math.round(selectedVehicle.base_fare_min * Math.max(0.8, Math.min(1.5, distanceKm / 2.5)));
    const fareMax = Math.round(selectedVehicle.base_fare_max * Math.max(0.8, Math.min(1.5, distanceKm / 2.5)));
    
    if (requestFareSpan) {
        requestFareSpan.textContent = `• GH₵${fareMin} - GH₵${fareMax}`;
    }
    if (requestBtn) {
        requestBtn.disabled = false;
        const btnText = requestBtn.querySelector('.request-text');
        if (btnText) btnText.textContent = `Request ${selectedVehicle.name.replace(' Delivery', '')}`;
    }
}

// ========== Payment Method ==========
function setupPaymentMethods() {
    const paymentOptions = document.querySelectorAll('.payment-option');
    paymentOptions.forEach(option => {
        option.addEventListener('click', () => {
            paymentOptions.forEach(opt => opt.classList.remove('selected'));
            option.classList.add('selected');
            selectedPayment = option.dataset.payment;
        });
    });
}

// ========== Delivery Note ==========
function setupNoteEditing() {
    editNoteBtn?.addEventListener('click', () => {
        if (noteInput) noteInput.value = deliveryNote;
        noteModal.style.display = 'flex';
    });
    
    saveNoteBtn?.addEventListener('click', () => {
        if (noteInput) {
            const newNote = noteInput.value.trim();
            if (newNote) {
                deliveryNote = newNote;
                if (deliveryNoteText) deliveryNoteText.textContent = deliveryNote;
                // Update stored data
                if (deliveryData) {
                    deliveryData.delivery_note = deliveryNote;
                    sessionStorage.setItem('phame_delivery_data', JSON.stringify(deliveryData));
                }
            }
            noteModal.style.display = 'none';
        }
    });
    
    cancelNoteBtn?.addEventListener('click', () => {
        noteModal.style.display = 'none';
    });
    
    window.addEventListener('click', (e) => {
        if (e.target === noteModal) noteModal.style.display = 'none';
    });
}

// ========== Request Delivery ==========
async function requestDelivery() {
    if (!selectedVehicle) {
        alert('Please select a delivery vehicle');
        return;
    }
    
    showLoading(true);
    
    const distanceKm = deliveryData?.distance ? deliveryData.distance / 1000 : 3;
    const fareMin = Math.round(selectedVehicle.base_fare_min * Math.max(0.8, Math.min(1.5, distanceKm / 2.5)));
    const fareMax = Math.round(selectedVehicle.base_fare_max * Math.max(0.8, Math.min(1.5, distanceKm / 2.5)));
    
    const requestData = {
        pickup: deliveryData.pickup,
        delivery: deliveryData.delivery,
        distance: deliveryData.distance,
        distance_text: deliveryData.distanceText,
        duration: deliveryData.duration,
        duration_text: deliveryData.durationText,
        vehicle: selectedVehicle,
        payment_method: selectedPayment,
        delivery_note: deliveryNote,
        estimated_fare: { min: fareMin, max: fareMax },
        type: 'delivery_request',
        timestamp: new Date().toISOString()
    };
    
    // Mock API call
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    // Store for next page
    sessionStorage.setItem('phame_delivery_request', JSON.stringify({
        ...requestData,
        request_id: 'DLV_' + Math.random().toString(36).substr(2, 8).toUpperCase(),
        status: 'searching'
    }));
    
    showLoading(false);
    window.location.href = 'searching-rider.html';
}

// ========== Event Listeners ==========
function setupEventListeners() {
    backBtn?.addEventListener('click', () => {
        window.location.href = 'send-route.html';
    });
    
    supportBtn?.addEventListener('click', () => {
        alert('Support: Call +233 50 123 4567 or email support@phame.com');
    });
    
    requestBtn?.addEventListener('click', requestDelivery);
}

// ========== Initialize ==========
async function init() {
    loadDeliveryData();
    setupPaymentMethods();
    setupNoteEditing();
    setupEventListeners();
    await loadDeliveryVehicles();
}

// Expose initMap for Google Maps
window.initMap = () => {
    initMap();
    init();
};

// Fallback
setTimeout(() => {
    if (!map) {
        init();
    }
}, 5000);