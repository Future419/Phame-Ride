// searching-rider.js
/**
 * PHAME Searching Rider Page
 * Features: Real-time search simulation, timer, progress steps,
 * rider matching, map with nearby riders, cancel functionality
 */

'use strict';

// ========== DOM Elements ==========
const backBtn = document.getElementById('backBtn');
const supportBtn = document.getElementById('supportBtn');
const cancelBtn = document.getElementById('cancelBtn');
const sosBtn = document.getElementById('sosBtn');
const supportFloatBtn = document.getElementById('supportFloatBtn');
const confirmCancelBtn = document.getElementById('confirmCancelBtn');
const keepWaitingBtn = document.getElementById('keepWaitingBtn');
const tryAgainBtn = document.getElementById('tryAgainBtn');
const changeVehicleBtn = document.getElementById('changeVehicleBtn');
const returnHomeBtn = document.getElementById('returnHomeBtn');
const closeSosBtn = document.getElementById('closeSosBtn');
const contactEmergencyBtn = document.getElementById('contactEmergencyBtn');
const shareLocationBtn = document.getElementById('shareLocationBtn');
const contactSupportSosBtn = document.getElementById('contactSupportSosBtn');

const statusHeadline = document.getElementById('statusHeadline');
const statusSubheadline = document.getElementById('statusSubheadline');
const searchTimerSpan = document.getElementById('searchTimer');
const pickupAddressSpan = document.getElementById('pickupAddress');
const destAddressSpan = document.getElementById('destAddress');
const vehicleNameSpan = document.getElementById('vehicleName');
const fareDisplaySpan = document.getElementById('fareDisplay');
const paymentDisplaySpan = document.getElementById('paymentDisplay');

// Google Maps variables
let map;
let directionsRenderer;
let pickupMarker;
let destinationMarker;
let riderMarkers = [];

// Ride data
let rideData = null;
let searchTimer = 0;
let timerInterval = null;
let isSearching = true;
let isCancelling = false;
let matchFound = false;

// Matching mode configuration
let MATCHING_MODE = 'multiple'; // 'multiple' or 'nearest'
let SEARCH_TIMEOUT_SECONDS = 45;
let countdownTimer = 3;

// Mock nearby riders
const mockRiderPositions = [
    { id: 1, lat: 5.6020, lng: -0.1880, name: 'Kwame Ansah', rating: 4.9, vehicle: 'Okada', eta: 2 },
    { id: 2, lat: 5.6055, lng: -0.1855, name: 'Ama Serwaa', rating: 4.8, vehicle: 'Pragia', eta: 3 },
    { id: 3, lat: 5.6000, lng: -0.1900, name: 'Yaw Boateng', rating: 4.7, vehicle: 'Car', eta: 4 },
    { id: 4, lat: 5.6080, lng: -0.1820, name: 'Esi Mensah', rating: 5.0, vehicle: 'Okada', eta: 2.5 }
];

// ========== Helper Functions ==========
function showLoading(show) {
    const overlay = document.getElementById('loadingOverlay');
    if (overlay) overlay.style.display = show ? 'flex' : 'none';
}

function formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

function startTimer() {
    searchTimer = 0;
    if (timerInterval) clearInterval(timerInterval);
    timerInterval = setInterval(() => {
        if (isSearching && !matchFound) {
            searchTimer++;
            searchTimerSpan.textContent = formatTime(searchTimer);
            
            if (searchTimer >= SEARCH_TIMEOUT_SECONDS) {
                handleNoRiderFound();
            }
        }
    }, 1000);
}

function stopTimer() {
    if (timerInterval) {
        clearInterval(timerInterval);
        timerInterval = null;
    }
}

// Load ride data
function loadRideData() {
    // Try to get from ride request or vehicle selection
    let stored = sessionStorage.getItem('phame_ride_request') || sessionStorage.getItem('phame_ride_match');
    
    if (stored) {
        rideData = JSON.parse(stored);
    } else {
        // Fallback demo data
        const routeData = sessionStorage.getItem('phame_route_data');
        if (routeData) {
            const route = JSON.parse(routeData);
            rideData = {
                pickup: route.pickup,
                destination: route.destination,
                distance: route.distance,
                distance_text: route.distanceText,
                duration: route.duration,
                duration_text: route.durationText,
                vehicle: { name: 'Okada', icon: 'fa-motorcycle' },
                payment_method: 'cash',
                estimated_fare: { min: 8, max: 12 }
            };
        } else {
            rideData = {
                pickup: { address: 'Bechem Market', lat: 5.6037, lng: -0.1870 },
                destination: { address: 'Presbyterian Junction', lat: 5.6200, lng: -0.1700 },
                vehicle: { name: 'Okada', icon: 'fa-motorcycle' },
                payment_method: 'cash',
                estimated_fare: { min: 8, max: 12 }
            };
        }
    }
    
    // Update UI
    if (pickupAddressSpan) pickupAddressSpan.textContent = rideData.pickup?.address || 'Pickup location';
    if (destAddressSpan) destAddressSpan.textContent = rideData.destination?.address || 'Destination';
    if (vehicleNameSpan) vehicleNameSpan.textContent = rideData.vehicle?.name || 'Okada';
    if (fareDisplaySpan) fareDisplaySpan.textContent = `GH₵${rideData.estimated_fare?.min || 6} - GH₵${rideData.estimated_fare?.max || 10}`;
    if (paymentDisplaySpan) {
        const payment = rideData.payment_method === 'cash' ? 'Cash' : 'Mobile Money';
        paymentDisplaySpan.textContent = payment;
    }
}

// ========== Google Maps Initialization ==========
function initMap() {
    const pickupLat = rideData?.pickup?.lat || 5.6037;
    const pickupLng = rideData?.pickup?.lng || -0.1870;
    const destLat = rideData?.destination?.lat || 5.6200;
    const destLng = rideData?.destination?.lng || -0.1700;
    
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
    
    // Pickup marker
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
    
    // Destination marker
    destinationMarker = new google.maps.Marker({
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
        title: 'Destination'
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
    
    // Add nearby riders
    addNearbyRiders(pickupLocation);
}

function addNearbyRiders(pickupLocation) {
    const riderIcon = {
        url: 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="%23F97316"%3E%3Cpath d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15h-2v-2h2v2zm0-4h-2V7h2v6z"/%3E%3C/svg%3E',
        scaledSize: new google.maps.Size(32, 32)
    };
    
    mockRiderPositions.forEach((rider) => {
        const marker = new google.maps.Marker({
            position: { 
                lat: pickupLocation.lat + (Math.random() - 0.5) * 0.015, 
                lng: pickupLocation.lng + (Math.random() - 0.5) * 0.015 
            },
            map: map,
            icon: riderIcon,
            title: rider.name,
            animation: google.maps.Animation.DROP
        });
        
        // Animate marker slowly
        let step = 0;
        setInterval(() => {
            if (isSearching && marker.getMap()) {
                const pos = marker.getPosition();
                const offset = Math.sin(step) * 0.0003;
                marker.setPosition({
                    lat: pos.lat() + (Math.random() - 0.5) * 0.0003,
                    lng: pos.lng() + (Math.random() - 0.5) * 0.0003
                });
                step += 0.1;
            }
        }, 2000);
        
        riderMarkers.push(marker);
    });
}

// ========== Rider Search Simulation ==========
async function startRiderSearch() {
    startTimer();
    await simulateSearch();
}

async function simulateSearch() {
    // Update progress steps with delay
    const statusMessages = [
        { headline: 'Searching nearby riders...', sub: 'Looking for available riders in your area', step: 2 },
        { headline: 'Sending ride requests...', sub: 'Riders are being notified about your trip', step: 3 },
        { headline: 'Waiting for response...', sub: 'A rider will accept your request shortly', step: 4 }
    ];
    
    let msgIndex = 0;
    const msgInterval = setInterval(() => {
        if (msgIndex < statusMessages.length && isSearching && !matchFound) {
            const msg = statusMessages[msgIndex];
            statusHeadline.textContent = msg.headline;
            statusSubheadline.textContent = msg.sub;
            updateProgressStep(msg.step);
            msgIndex++;
        }
    }, 7000);
    
    // Simulate rider matching (8-18 seconds)
    const matchDelay = Math.random() * 10000 + 8000;
    
    await new Promise(resolve => setTimeout(resolve, matchDelay));
    
    if (isSearching && !matchFound && !isCancelling) {
        clearInterval(msgInterval);
        await simulateRiderAcceptance();
    }
}

function updateProgressStep(stepNumber) {
    const steps = document.querySelectorAll('.step');
    steps.forEach((step, index) => {
        const num = index + 1;
        if (num < stepNumber) {
            step.classList.add('completed');
            step.classList.remove('active');
        } else if (num === stepNumber) {
            step.classList.add('active');
            step.classList.remove('completed');
        } else {
            step.classList.remove('active', 'completed');
        }
    });
}

async function simulateRiderAcceptance() {
    // 85% success rate
    const success = Math.random() < 0.85;
    
    if (success) {
        const selectedRider = mockRiderPositions[Math.floor(Math.random() * mockRiderPositions.length)];
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        matchFound = true;
        isSearching = false;
        stopTimer();
        
        // Complete all steps
        document.querySelectorAll('.step').forEach(step => {
            step.classList.add('completed');
            step.classList.remove('active');
        });
        
        statusHeadline.textContent = '✓ Rider Found!';
        statusSubheadline.textContent = 'A rider has accepted your request.';
        
        showRiderFound(selectedRider);
    } else {
        // Retry
        await new Promise(resolve => setTimeout(resolve, 2000));
        if (isSearching && !matchFound && !isCancelling && searchTimer < SEARCH_TIMEOUT_SECONDS) {
            await simulateSearch();
        } else if (searchTimer >= SEARCH_TIMEOUT_SECONDS) {
            handleNoRiderFound();
        }
    }
}

function showRiderFound(rider) {
    const avatar = document.getElementById('riderAvatar');
    const name = document.getElementById('riderName');
    const rating = document.getElementById('riderRating');
    const vehicle = document.getElementById('riderVehicle');
    const eta = document.getElementById('riderEta');
    
    if (avatar) avatar.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(rider.name)}&background=5B21B6&color=fff&bold=true&size=80`;
    if (name) name.textContent = rider.name;
    if (rating) rating.textContent = rider.rating;
    if (vehicle) vehicle.innerHTML = `🛵 ${rider.vehicle}`;
    if (eta) eta.textContent = `${rider.eta} minutes away`;
    
    // Store match data
    const matchData = {
        ride_id: 'RID_' + Math.random().toString(36).substr(2, 8).toUpperCase(),
        rider: rider,
        pickup: rideData.pickup,
        destination: rideData.destination,
        vehicle: rideData.vehicle,
        eta_minutes: rider.eta,
        payment_method: rideData.payment_method,
        estimated_fare: rideData.estimated_fare,
        status: 'accepted'
    };
    sessionStorage.setItem('phame_ride_match', JSON.stringify(matchData));
    
    // Show success modal with countdown
    const modal = document.getElementById('successModal');
    modal.style.display = 'flex';
    
    // Countdown and redirect
    countdownTimer = 3;
    const timerDisplay = document.getElementById('countdownTimer');
    
    const countdownInterval = setInterval(() => {
        countdownTimer--;
        if (timerDisplay) timerDisplay.textContent = countdownTimer;
        if (countdownTimer <= 0) {
            clearInterval(countdownInterval);
            window.location.href = 'ride-tracking.html';
        }
    }, 1000);
}

function handleNoRiderFound() {
    if (!isSearching) return;
    isSearching = false;
    stopTimer();
    document.getElementById('noRiderModal').style.display = 'flex';
}

// ========== Cancel Request ==========
function openCancelModal() {
    document.getElementById('cancelModal').style.display = 'flex';
}

function cancelRideRequest() {
    if (isCancelling) return;
    isCancelling = true;
    isSearching = false;
    stopTimer();
    
    showLoading(true);
    
    setTimeout(() => {
        showLoading(false);
        document.getElementById('cancelModal').style.display = 'none';
        sessionStorage.removeItem('phame_ride_request');
        sessionStorage.removeItem('phame_route_data');
        window.location.href = 'dashboard.html';
    }, 800);
}

// ========== SOS Functions ==========
function openSOS() {
    document.getElementById('sosModal').style.display = 'flex';
}

function closeSOS() {
    document.getElementById('sosModal').style.display = 'none';
}

function handleSOSAction(action) {
    closeSOS();
    alert(`🚨 ${action} - Emergency alert triggered! Your location has been shared.`);
}

// ========== Event Listeners ==========
function setupEventListeners() {
    backBtn?.addEventListener('click', openCancelModal);
    supportBtn?.addEventListener('click', () => alert('Support: Call +233 50 123 4567'));
    supportFloatBtn?.addEventListener('click', () => alert('Support: Call +233 50 123 4567'));
    cancelBtn?.addEventListener('click', openCancelModal);
    sosBtn?.addEventListener('click', openSOS);
    
    confirmCancelBtn?.addEventListener('click', cancelRideRequest);
    keepWaitingBtn?.addEventListener('click', () => {
        document.getElementById('cancelModal').style.display = 'none';
        if (!isSearching && !matchFound) {
            isSearching = true;
            isCancelling = false;
            startTimer();
            simulateSearch();
        }
    });
    
    tryAgainBtn?.addEventListener('click', () => {
        document.getElementById('noRiderModal').style.display = 'none';
        isSearching = true;
        isCancelling = false;
        searchTimer = 0;
        startTimer();
        simulateSearch();
    });
    
    changeVehicleBtn?.addEventListener('click', () => {
        window.location.href = 'vehicle-selection.html';
    });
    
    returnHomeBtn?.addEventListener('click', () => {
        window.location.href = 'dashboard.html';
    });
    
    closeSosBtn?.addEventListener('click', closeSOS);
    contactEmergencyBtn?.addEventListener('click', () => handleSOSAction('Emergency Contact Alerted'));
    shareLocationBtn?.addEventListener('click', () => handleSOSAction('Live Location Shared'));
    contactSupportSosBtn?.addEventListener('click', () => handleSOSAction('PHAME Support Notified'));
    
    // Cancel reason selection
    document.querySelectorAll('.cancel-reason').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.cancel-reason').forEach(b => b.classList.remove('selected'));
            btn.classList.add('selected');
        });
    });
    
    // Close modals on outside click
    window.addEventListener('click', (e) => {
        if (e.target.id === 'cancelModal') document.getElementById('cancelModal').style.display = 'none';
        if (e.target.id === 'noRiderModal') document.getElementById('noRiderModal').style.display = 'none';
        if (e.target.id === 'sosModal') closeSOS();
    });
}

// ========== Initialize ==========
function init() {
    loadRideData();
    setupEventListeners();
    startRiderSearch();
}

window.initMap = () => {
    initMap();
    init();
};

setTimeout(() => {
    if (!map) init();
}, 5000);