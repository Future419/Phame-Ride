// ride-tracking.js
/**
 * PHAME Ride Tracking Page
 * Features: Real-time GPS tracking, live rider movement simulation,
 * chat system, SOS, trip sharing, status phases, cancel ride
 */

'use strict';

// ========== DOM Elements ==========
const backBtn = document.getElementById('backBtn');
const supportBtn = document.getElementById('supportBtn');
const callBtn = document.getElementById('callBtn');
const chatBtn = document.getElementById('chatBtn');
const shareBtn = document.getElementById('shareBtn');
const sosBtn = document.getElementById('sosBtn');
const cancelBtn = document.getElementById('cancelBtn');
const confirmCancelBtn = document.getElementById('confirmCancelBtn');
const keepRideBtn = document.getElementById('keepRideBtn');
const closeChatBtn = document.getElementById('closeChatBtn');
const sendChatBtn = document.getElementById('sendChatBtn');
const chatInput = document.getElementById('chatInput');
const copyLinkBtn = document.getElementById('copyLinkBtn');
const closeShareBtn = document.getElementById('closeShareBtn');
const submitReportBtn = document.getElementById('submitReportBtn');
const cancelReportBtn = document.getElementById('cancelReportBtn');
const closeSosBtn = document.getElementById('closeSosBtn');
const contactEmergencyBtn = document.getElementById('contactEmergencyBtn');
const shareLocationBtn = document.getElementById('shareLocationBtn');
const contactSupportSosBtn = document.getElementById('contactSupportSosBtn');

const statusText = document.getElementById('statusText');
const etaValue = document.getElementById('etaValue');
const distanceValue = document.getElementById('distanceValue');
const progressFill = document.getElementById('progressFill');
const pickupAddressSpan = document.getElementById('pickupAddress');
const destAddressSpan = document.getElementById('destAddress');
const tripDistanceSpan = document.getElementById('tripDistance');
const tripFareSpan = document.getElementById('tripFare');
const tripPaymentSpan = document.getElementById('tripPayment');

// Google Maps variables
let map;
let directionsRenderer;
let pickupMarker;
let destinationMarker;
let riderMarker;
let riderPosition = null;
let pickupLocation = null;
let destinationLocation = null;
let animationInterval = null;

// Ride data
let rideData = null;
let tripPhase = 2; // 1=accepted, 2=coming, 3=arrived, 4=started, 5=in_progress, 6=completed
let searchRiderTimer = null;

// Mock rider initial position (near pickup)
const INITIAL_RIDER_OFFSET = 0.002;

// ========== Helper Functions ==========
function showLoading(show) {
    const overlay = document.getElementById('loadingOverlay');
    if (overlay) overlay.style.display = show ? 'flex' : 'none';
}

function loadRideData() {
    const stored = sessionStorage.getItem('phame_ride_match');
    if (stored) {
        rideData = JSON.parse(stored);
    } else {
        // Fallback demo data
        rideData = {
            ride_id: 'RID_' + Math.random().toString(36).substr(2, 8).toUpperCase(),
            rider: {
                name: 'Kwame Ansah',
                rating: 4.9,
                vehicle: 'Okada',
                vehicle_number: 'GW 1234-25',
                phone: '+233 50 123 4567'
            },
            pickup: { address: 'Bechem Market', lat: 5.6037, lng: -0.1870 },
            destination: { address: 'Presbyterian Junction', lat: 5.6200, lng: -0.1700 },
            vehicle: { name: 'Okada', icon: 'fa-motorcycle' },
            eta_minutes: 2,
            payment_method: 'cash',
            estimated_fare: { min: 8, max: 12 }
        };
    }
    
    // Update UI
    document.getElementById('riderName').textContent = rideData.rider?.name || 'Rider';
    document.getElementById('riderRating').textContent = rideData.rider?.rating || '4.9';
    document.getElementById('vehicleType').textContent = rideData.rider?.vehicle || rideData.vehicle?.name || 'Okada';
    document.getElementById('vehicleNumber').textContent = rideData.rider?.vehicle_number || 'GW 1234-25';
    document.getElementById('riderPhone').textContent = rideData.rider?.phone || '+233 50 123 4567';
    document.getElementById('riderAvatar').src = `https://ui-avatars.com/api/?name=${encodeURIComponent(rideData.rider?.name || 'Rider')}&background=5B21B6&color=fff&bold=true&size=80`;
    
    if (pickupAddressSpan) pickupAddressSpan.textContent = rideData.pickup?.address || 'Pickup location';
    if (destAddressSpan) destAddressSpan.textContent = rideData.destination?.address || 'Destination';
    if (tripDistanceSpan) tripDistanceSpan.textContent = '2.4 km';
    if (tripFareSpan) tripFareSpan.textContent = `GH₵${rideData.estimated_fare?.min || 6} - GH₵${rideData.estimated_fare?.max || 10}`;
    if (tripPaymentSpan) tripPaymentSpan.textContent = rideData.payment_method === 'cash' ? 'Cash' : 'Mobile Money';
    
    pickupLocation = { lat: rideData.pickup?.lat || 5.6037, lng: rideData.pickup?.lng || -0.1870 };
    destinationLocation = { lat: rideData.destination?.lat || 5.6200, lng: rideData.destination?.lng || -0.1700 };
    riderPosition = { 
        lat: pickupLocation.lat + INITIAL_RIDER_OFFSET, 
        lng: pickupLocation.lng + INITIAL_RIDER_OFFSET 
    };
}

// ========== Google Maps Initialization ==========
function initMap() {
    map = new google.maps.Map(document.getElementById('map'), {
        center: pickupLocation,
        zoom: 15,
        zoomControl: true,
        zoomControlOptions: { position: google.maps.ControlPosition.RIGHT_BOTTOM },
        mapTypeControl: false,
        fullscreenControl: false,
        streetViewControl: false
    });
    
    directionsRenderer = new google.maps.DirectionsRenderer({
        map: map,
        polylineOptions: { strokeColor: '#5B21B6', strokeWeight: 5, strokeOpacity: 0.8 }
    });
    
    // Add markers
    pickupMarker = new google.maps.Marker({
        position: pickupLocation,
        map: map,
        icon: { path: google.maps.SymbolPath.CIRCLE, fillColor: '#10B981', fillOpacity: 1, strokeColor: '#FFFFFF', strokeWeight: 3, scale: 12 },
        title: 'Pickup'
    });
    
    destinationMarker = new google.maps.Marker({
        position: destinationLocation,
        map: map,
        icon: { path: google.maps.SymbolPath.CIRCLE, fillColor: '#F97316', fillOpacity: 1, strokeColor: '#FFFFFF', strokeWeight: 3, scale: 12 },
        title: 'Destination'
    });
    
    // Rider marker with animated icon
    riderMarker = new google.maps.Marker({
        position: riderPosition,
        map: map,
        icon: {
            url: 'https://maps.google.com/mapfiles/ms/icons/blue-dot.png',
            scaledSize: new google.maps.Size(40, 40)
        },
        title: 'Rider',
        animation: google.maps.Animation.DROP
    });
    
    // Draw route from pickup to destination
    const directionsService = new google.maps.DirectionsService();
    directionsService.route({
        origin: pickupLocation,
        destination: destinationLocation,
        travelMode: google.maps.TravelMode.DRIVING
    }, (result, status) => {
        if (status === 'OK') {
            directionsRenderer.setDirections(result);
            const bounds = new google.maps.LatLngBounds();
            bounds.extend(pickupLocation);
            bounds.extend(destinationLocation);
            map.fitBounds(bounds, { padding: 100 });
        }
    });
    
    startRiderAnimation();
    startStatusSimulation();
}

// Simulate rider movement towards pickup
function startRiderAnimation() {
    let step = 0;
    const steps = 40;
    const latStep = (pickupLocation.lat - riderPosition.lat) / steps;
    const lngStep = (pickupLocation.lng - riderPosition.lng) / steps;
    
    animationInterval = setInterval(() => {
        if (step < steps && tripPhase <= 3) {
            riderPosition.lat += latStep;
            riderPosition.lng += lngStep;
            riderMarker.setPosition(riderPosition);
            map.panTo(riderPosition);
            step++;
            
            // Update distance and ETA
            const remainingSteps = steps - step;
            const remainingPercent = (remainingSteps / steps) * 100;
            const etaMinutes = Math.max(1, Math.floor((remainingSteps / steps) * 2));
            etaValue.textContent = `${etaMinutes} min away`;
            distanceValue.textContent = `${Math.floor((remainingSteps / steps) * 400)} meters`;
            progressFill.style.width = `${100 - remainingPercent}%`;
            
            if (step === steps - 5) {
                tripPhase = 3;
                statusText.textContent = '✅ Rider has arrived at pickup location';
                statusText.parentElement.style.background = 'linear-gradient(135deg, var(--success), #059669)';
            }
        } else if (step >= steps && tripPhase === 3) {
            // Arrived, wait for trip start simulation
            clearInterval(animationInterval);
        }
    }, 200);
}

// Simulate trip phases
function startStatusSimulation() {
    const phases = [
        { phase: 2, text: 'Rider is coming to pick you up', delay: 0 },
        { phase: 3, text: '✅ Rider arrived at pickup location', delay: 15000 },
        { phase: 4, text: '🚀 Trip started! On your way to destination', delay: 20000 },
        { phase: 5, text: '📍 Trip in progress', delay: 25000 },
        { phase: 6, text: '🎉 Trip completed!', delay: 60000 }
    ];
    
    phases.forEach(phase => {
        setTimeout(() => {
            if (tripPhase <= phase.phase) {
                tripPhase = phase.phase;
                statusText.textContent = phase.text;
                
                if (phase.phase === 4) {
                    startMovingToDestination();
                }
                
                if (phase.phase === 6) {
                    setTimeout(() => {
                        window.location.href = 'ride-complete.html';
                    }, 3000);
                }
            }
        }, phase.delay);
    });
}

function startMovingToDestination() {
    let step = 0;
    const steps = 50;
    const latStep = (destinationLocation.lat - riderPosition.lat) / steps;
    const lngStep = (destinationLocation.lng - riderPosition.lng) / steps;
    
    const moveInterval = setInterval(() => {
        if (step < steps) {
            riderPosition.lat += latStep;
            riderPosition.lng += lngStep;
            riderMarker.setPosition(riderPosition);
            map.panTo(riderPosition);
            step++;
            
            const remainingPercent = ((steps - step) / steps) * 100;
            etaValue.textContent = `${Math.floor((steps - step) / 10)} min to destination`;
            distanceValue.textContent = `${Math.floor(((steps - step) / steps) * 2.4 * 1000)} meters`;
            progressFill.style.width = `${(step / steps) * 100}%`;
        } else {
            clearInterval(moveInterval);
            tripPhase = 6;
            statusText.textContent = '🎉 Trip completed! Redirecting...';
        }
    }, 150);
}

// ========== Chat System ==========
function toggleChat() {
    const chatPanel = document.getElementById('chatPanel');
    chatPanel.classList.toggle('open');
}

function sendMessage() {
    const input = document.getElementById('chatInput');
    const message = input.value.trim();
    if (!message) return;
    
    const messagesContainer = document.getElementById('chatMessages');
    const messageDiv = document.createElement('div');
    messageDiv.className = 'message sent';
    messageDiv.innerHTML = `
        <div class="message-content">${escapeHtml(message)}</div>
        <span class="message-time">Just now</span>
    `;
    messagesContainer.appendChild(messageDiv);
    input.value = '';
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
    
    // Auto-response after 2 seconds
    setTimeout(() => {
        const responseDiv = document.createElement('div');
        responseDiv.className = 'message received';
        responseDiv.innerHTML = `
            <div class="message-content">Got it! I'll be there shortly.</div>
            <span class="message-time">Just now</span>
        `;
        messagesContainer.appendChild(responseDiv);
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }, 2000);
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// ========== Share Trip ==========
function shareTrip() {
    const shareModal = document.getElementById('shareModal');
    const shareLink = document.getElementById('shareLink');
    const trackingLink = `https://phame.app/track/${rideData.ride_id}`;
    shareLink.value = trackingLink;
    shareModal.style.display = 'flex';
}

function copyShareLink() {
    const shareLink = document.getElementById('shareLink');
    shareLink.select();
    document.execCommand('copy');
    alert('Link copied to clipboard!');
}

// ========== SOS Emergency ==========
function openSOS() {
    const sosModal = document.getElementById('sosModal');
    sosModal.style.display = 'flex';
}

function contactEmergency() {
    alert('🚨 Emergency contact alerted! Your location has been shared.');
    closeAllModals();
}

function shareLiveLocation() {
    const location = `https://maps.google.com/?q=${riderPosition.lat},${riderPosition.lng}`;
    alert(`📍 Live location: ${location}\nShared with emergency contacts.`);
    closeAllModals();
}

function contactSupport() {
    alert('📞 PHAME Support contacted. A representative will call you shortly.');
    closeAllModals();
}

// ========== Report Rider ==========
function openReport() {
    const reportModal = document.getElementById('reportModal');
    reportModal.style.display = 'flex';
}

function submitReport() {
    const selectedReason = document.querySelector('.report-reason.selected');
    const details = document.getElementById('reportDetails').value;
    
    if (!selectedReason) {
        alert('Please select a reason for reporting');
        return;
    }
    
    alert(`✅ Report submitted. Reason: ${selectedReason.dataset.reason}\nOur team will review this within 24 hours.`);
    closeAllModals();
}

// ========== Cancel Ride ==========
function openCancelModal() {
    const cancelModal = document.getElementById('cancelModal');
    cancelModal.style.display = 'flex';
}

function cancelRide() {
    showLoading(true);
    setTimeout(() => {
        showLoading(false);
        sessionStorage.removeItem('phame_ride_match');
        window.location.href = 'dashboard.html';
    }, 1000);
}

// ========== Call Rider ==========
function callRider() {
    const phone = rideData.rider?.phone || '+233501234567';
    window.location.href = `tel:${phone.replace(/\s/g, '')}`;
}

// ========== Event Listeners ==========
function setupEventListeners() {
    backBtn?.addEventListener('click', () => window.location.href = 'dashboard.html');
    supportBtn?.addEventListener('click', () => alert('Support: Call +233 50 123 4567'));
    callBtn?.addEventListener('click', callRider);
    chatBtn?.addEventListener('click', toggleChat);
    shareBtn?.addEventListener('click', shareTrip);
    sosBtn?.addEventListener('click', openSOS);
    cancelBtn?.addEventListener('click', openCancelModal);
    confirmCancelBtn?.addEventListener('click', cancelRide);
    keepRideBtn?.addEventListener('click', () => closeAllModals());
    closeChatBtn?.addEventListener('click', toggleChat);
    sendChatBtn?.addEventListener('click', sendMessage);
    chatInput?.addEventListener('keypress', (e) => { if (e.key === 'Enter') sendMessage(); });
    copyLinkBtn?.addEventListener('click', copyShareLink);
    closeShareBtn?.addEventListener('click', () => closeAllModals());
    submitReportBtn?.addEventListener('click', submitReport);
    cancelReportBtn?.addEventListener('click', () => closeAllModals());
    closeSosBtn?.addEventListener('click', () => closeAllModals());
    contactEmergencyBtn?.addEventListener('click', contactEmergency);
    shareLocationBtn?.addEventListener('click', shareLiveLocation);
    contactSupportSosBtn?.addEventListener('click', contactSupport);
    
    // Report reason selection
    document.querySelectorAll('.report-reason').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.report-reason').forEach(b => b.classList.remove('selected'));
            btn.classList.add('selected');
        });
    });
    
    // Cancel reason selection
    document.querySelectorAll('.cancel-reason').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.cancel-reason').forEach(b => b.classList.remove('selected'));
            btn.classList.add('selected');
        });
    });
    
    window.addEventListener('click', (e) => {
        if (e.target.classList.contains('share-modal')) closeAllModals();
        if (e.target.classList.contains('report-modal')) closeAllModals();
        if (e.target.classList.contains('sos-modal')) closeAllModals();
        if (e.target.classList.contains('cancel-modal')) closeAllModals();
    });
}

function closeAllModals() {
    document.getElementById('shareModal').style.display = 'none';
    document.getElementById('reportModal').style.display = 'none';
    document.getElementById('sosModal').style.display = 'none';
    document.getElementById('cancelModal').style.display = 'none';
}

// ========== Initialize ==========
function init() {
    loadRideData();
    setupEventListeners();
}

window.initMap = () => {
    initMap();
    init();
};

setTimeout(() => {
    if (!map) init();
}, 5000);