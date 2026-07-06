// vehicle-selection.js
/**
 * PHAME Vehicle Selection Page
 * Features: Google Maps route display, dynamic vehicle loading,
 * fare calculation, payment selection, promo code, request ride
 */

'use strict';

// ========== DOM Elements ==========
const mapElement = document.getElementById('map');
const backBtn = document.getElementById('backBtn');
const supportBtn = document.getElementById('supportBtn');
const requestBtn = document.getElementById('requestBtn');
const requestFareSpan = document.getElementById('requestFare');
const vehiclesList = document.getElementById('vehiclesList');
const vehicleCountSpan = document.getElementById('vehicleCount');
const pickupAddressSpan = document.getElementById('pickupAddress');
const destAddressSpan = document.getElementById('destAddress');
const distanceText = document.getElementById('distanceText');
const durationText = document.getElementById('durationText');
const arrivalTimeSpan = document.getElementById('arrivalTime');
const promoInput = document.getElementById('promoCode');
const applyPromoBtn = document.getElementById('applyPromoBtn');
const promoMessage = document.getElementById('promoMessage');
const loadingOverlay = document.getElementById('loadingOverlay');

// Google Maps variables
let map;
let directionsRenderer;
let pickupMarker;
let destinationMarker;

// Route data from previous page
let routeData = null;
let selectedVehicle = null;
let selectedPayment = 'cash';
let appliedDiscount = 0;
let vehiclesData = [];

// Default values
const DEFAULT_CENTER = { lat: 5.6037, lng: -0.1870 };

// ========== Helper Functions ==========
function showLoading(show) {
    if (loadingOverlay) loadingOverlay.style.display = show ? 'flex' : 'none';
}

function showMessage(element, message, isError = true) {
    if (!element) return;
    element.textContent = message;
    element.className = isError ? 'promo-message error' : 'promo-message success';
    setTimeout(() => {
        if (element) element.textContent = '';
    }, 3000);
}

// Load route data from sessionStorage
function loadRouteData() {
    const stored = sessionStorage.getItem('phame_route_data');
    if (!stored) {
        console.error('No route data found');
        return null;
    }
    try {
        return JSON.parse(stored);
    } catch (e) {
        console.error('Error parsing route data', e);
        return null;
    }
}

// Calculate arrival time based on current time + duration
function calculateArrivalTime(durationMinutes) {
    const now = new Date();
    const arrival = new Date(now.getTime() + durationMinutes * 60000);
    return arrival.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

// Format fare display
function formatFare(min, max) {
    return `GH₵${min} - GH₵${max}`;
}

// Calculate final fare with discount
function calculateFinalFare(baseMin, baseMax) {
    if (appliedDiscount > 0) {
        const discountFactor = 1 - (appliedDiscount / 100);
        return {
            min: Math.floor(baseMin * discountFactor),
            max: Math.floor(baseMax * discountFactor)
        };
    }
    return { min: baseMin, max: baseMax };
}

// ========== Google Maps Initialization ==========
function initMap() {
    if (!routeData) {
        routeData = loadRouteData();
        if (!routeData) {
            // Use default for demo
            routeData = {
                pickup: { lat: 5.6037, lng: -0.1870, address: 'Current Location' },
                destination: { lat: 5.6200, lng: -0.1700, address: 'Destination' },
                distance: 2400,
                distanceText: '2.4 km',
                duration: 360,
                durationText: '6 mins',
                fare: { min: 8, max: 12 }
            };
        }
    }

    // Update UI with route data
    if (pickupAddressSpan) pickupAddressSpan.textContent = routeData.pickup?.address || 'Pickup location';
    if (destAddressSpan) destAddressSpan.textContent = routeData.destination?.address || 'Destination';
    if (distanceText) distanceText.textContent = routeData.distanceText || '—';
    if (durationText) durationText.textContent = routeData.durationText || '—';
    
    const durationMinutes = routeData.duration ? Math.round(routeData.duration / 60) : 6;
    if (arrivalTimeSpan) arrivalTimeSpan.textContent = calculateArrivalTime(durationMinutes);

    // Initialize map
    const pickupLatLng = routeData.pickup ? { lat: routeData.pickup.lat, lng: routeData.pickup.lng } : DEFAULT_CENTER;
    const destLatLng = routeData.destination ? { lat: routeData.destination.lat, lng: routeData.destination.lng } : DEFAULT_CENTER;

    map = new google.maps.Map(mapElement, {
        center: pickupLatLng,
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
        position: pickupLatLng,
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

    destinationMarker = new google.maps.Marker({
        position: destLatLng,
        map: map,
        icon: {
            path: google.maps.SymbolPath.CIRCLE,
            fillColor: '#F97316',
            fillOpacity: 1,
            strokeColor: '#FFFFFF',
            strokeWeight: 3,
            scale: 12
        },
        title: 'Destination'
    });

    // Draw route
    drawRoute(pickupLatLng, destLatLng);
}

function drawRoute(origin, destination) {
    const directionsService = new google.maps.DirectionsService();
    directionsService.route({
        origin: origin,
        destination: destination,
        travelMode: google.maps.TravelMode.DRIVING
    }, (result, status) => {
        if (status === 'OK') {
            directionsRenderer.setDirections(result);
            const bounds = new google.maps.LatLngBounds();
            bounds.extend(origin);
            bounds.extend(destination);
            map.fitBounds(bounds, { padding: 80 });
        }
    });
}

// ========== Dynamic Vehicle Loading from API ==========
async function loadVehicles() {
    showLoading(true);
    
    // Mock API call to /api/vehicles/get_available.php
    // In production, replace with actual fetch
    const mockVehicles = [
        {
            id: 1,
            name: 'Okada',
            icon: 'fa-motorcycle',
            description: 'Fastest way to move around town',
            capacity: '1 passenger',
            base_fare_min: 6,
            base_fare_max: 8,
            estimated_arrival: 2,
            active: true
        },
        {
            id: 2,
            name: 'Pragia',
            icon: 'fa-truck',
            description: 'Comfortable ride with extra space',
            capacity: '3 passengers',
            base_fare_min: 8,
            base_fare_max: 12,
            estimated_arrival: 4,
            active: true
        },
        {
            id: 3,
            name: 'Car',
            icon: 'fa-car',
            description: 'Private and comfortable transport',
            capacity: '4 passengers',
            base_fare_min: 12,
            base_fare_max: 18,
            estimated_arrival: 5,
            active: true
        }
    ];
    
    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 800));
    
    vehiclesData = mockVehicles.filter(v => v.active);
    renderVehicles();
    showLoading(false);
}

function renderVehicles() {
    if (!vehiclesList) return;
    
    if (vehiclesData.length === 0) {
        vehiclesList.innerHTML = '<div class="no-vehicles">No vehicles available at the moment</div>';
        if (vehicleCountSpan) vehicleCountSpan.textContent = '0 vehicles';
        return;
    }
    
    if (vehicleCountSpan) vehicleCountSpan.textContent = `${vehiclesData.length} vehicles`;
    
    // Calculate fare multiplier based on distance
    const distanceKm = routeData?.distance ? routeData.distance / 1000 : 2.4;
    
    vehiclesList.innerHTML = vehiclesData.map(vehicle => {
        // Calculate dynamic fare based on distance
        const fareMin = Math.round(vehicle.base_fare_min * Math.max(0.8, Math.min(1.5, distanceKm / 2)));
        const fareMax = Math.round(vehicle.base_fare_max * Math.max(0.8, Math.min(1.5, distanceKm / 2)));
        
        return `
            <div class="vehicle-card" data-id="${vehicle.id}">
                <div class="check-badge"><i class="fas fa-check"></i></div>
                <div class="vehicle-icon"><i class="fas ${vehicle.icon}"></i></div>
                <div class="vehicle-info">
                    <div class="vehicle-name">${vehicle.name}</div>
                    <div class="vehicle-desc">${vehicle.description}</div>
                    <div class="vehicle-meta">
                        <span><i class="fas fa-clock"></i>${vehicle.estimated_arrival} min away</span>
                        <span><i class="fas fa-user"></i>${vehicle.capacity}</span>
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
    const distanceKm = routeData?.distance ? routeData.distance / 1000 : 2.4;
    const fareMin = Math.round(selectedVehicle.base_fare_min * Math.max(0.8, Math.min(1.5, distanceKm / 2)));
    const fareMax = Math.round(selectedVehicle.base_fare_max * Math.max(0.8, Math.min(1.5, distanceKm / 2)));
    const finalFare = calculateFinalFare(fareMin, fareMax);
    
    if (requestFareSpan) {
        requestFareSpan.textContent = `• GH₵${finalFare.min} - GH₵${finalFare.max}`;
    }
    if (requestBtn) {
        requestBtn.disabled = false;
        const btnText = requestBtn.querySelector('.request-text');
        if (btnText) btnText.textContent = `Request ${selectedVehicle.name}`;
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

// ========== Promo Code ==========
async function applyPromoCode() {
    const code = promoInput.value.trim().toUpperCase();
    if (!code) {
        showMessage(promoMessage, 'Please enter a promo code', true);
        return;
    }
    
    showLoading(true);
    
    // Mock API call to validate promo
    await new Promise(resolve => setTimeout(resolve, 500));
    
    // Demo promo codes
    const validPromos = {
        'WELCOME10': 10,
        'PHAME20': 20,
        'RIDE15': 15
    };
    
    if (validPromos[code]) {
        appliedDiscount = validPromos[code];
        showMessage(promoMessage, `Promo applied! ${appliedDiscount}% discount`, false);
        
        // Recalculate fare for selected vehicle
        if (selectedVehicle) {
            const distanceKm = routeData?.distance ? routeData.distance / 1000 : 2.4;
            const fareMin = Math.round(selectedVehicle.base_fare_min * Math.max(0.8, Math.min(1.5, distanceKm / 2)));
            const fareMax = Math.round(selectedVehicle.base_fare_max * Math.max(0.8, Math.min(1.5, distanceKm / 2)));
            const finalFare = calculateFinalFare(fareMin, fareMax);
            if (requestFareSpan) requestFareSpan.textContent = `• GH₵${finalFare.min} - GH₵${finalFare.max}`;
        }
    } else {
        showMessage(promoMessage, 'Invalid promo code', true);
        appliedDiscount = 0;
    }
    
    showLoading(false);
}

// ========== Request Ride ==========
async function requestRide() {
    if (!selectedVehicle) {
        alert('Please select a vehicle');
        return;
    }
    
    showLoading(true);
    
    const distanceKm = routeData?.distance ? routeData.distance / 1000 : 2.4;
    const fareMin = Math.round(selectedVehicle.base_fare_min * Math.max(0.8, Math.min(1.5, distanceKm / 2)));
    const fareMax = Math.round(selectedVehicle.base_fare_max * Math.max(0.8, Math.min(1.5, distanceKm / 2)));
    const finalFare = calculateFinalFare(fareMin, fareMax);
    
    const requestData = {
        pickup: routeData?.pickup || null,
        destination: routeData?.destination || null,
        distance: routeData?.distance || null,
        distance_text: routeData?.distanceText || null,
        duration: routeData?.duration || null,
        duration_text: routeData?.durationText || null,
        vehicle: selectedVehicle,
        payment_method: selectedPayment,
        promo_code: promoInput.value.trim() || null,
        discount_percent: appliedDiscount,
        estimated_fare: finalFare,
        timestamp: new Date().toISOString()
    };
    
    // Mock API call to /api/rides/request.php
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    // Simulate success
    const mockResponse = {
        status: 'success',
        message: 'Ride requested successfully',
        ride_id: 'RID_' + Math.random().toString(36).substr(2, 8).toUpperCase()
    };
    
    if (mockResponse.status === 'success') {
        // Store ride data for next page
        sessionStorage.setItem('phame_ride_request', JSON.stringify({
            ...requestData,
            ride_id: mockResponse.ride_id,
            status: 'searching'
        }));
        
        showLoading(false);
        window.location.href = 'searching-rider.html';
    } else {
        showLoading(false);
        alert('Failed to request ride. Please try again.');
    }
}

// ========== Event Listeners ==========
function setupEventListeners() {
    if (backBtn) {
        backBtn.addEventListener('click', () => {
            window.location.href = 'ride-route.html';
        });
    }
    
    if (supportBtn) {
        supportBtn.addEventListener('click', () => {
            alert('Support: Call +233 50 123 4567 or email support@phame.com');
        });
    }
    
    if (requestBtn) {
        requestBtn.addEventListener('click', requestRide);
    }
    
    if (applyPromoBtn) {
        applyPromoBtn.addEventListener('click', applyPromoCode);
    }
    
    promoInput?.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') applyPromoCode();
    });
}

// ========== Initialize ==========
async function init() {
    routeData = loadRouteData();
    await loadVehicles();
    setupPaymentMethods();
    setupEventListeners();
}

// Wait for Google Maps
window.initMap = () => {
    initMap();
    init();
};

// Fallback if Google Maps takes too long
setTimeout(() => {
    if (!map) {
        console.warn('Google Maps timeout, using fallback');
        init();
    }
}, 5000);