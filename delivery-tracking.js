// delivery-tracking.js
/**
 * PHAME Delivery Tracking Page
 * Features: Real-time rider tracking, live progress updates,
 * rider info, ETA, chat, share tracking, cancel delivery
 */

'use strict';

// ========== DOM Elements ==========
const backBtn = document.getElementById('backBtn');
const supportBtn = document.getElementById('supportBtn');
const sosBtn = document.getElementById('sosBtn');
const locateBtn = document.getElementById('locateBtn');
const callBtn = document.getElementById('callBtn');
const chatBtn = document.getElementById('chatBtn');
const cancelBtn = document.getElementById('cancelBtn');
const confirmCancelBtn = document.getElementById('confirmCancelBtn');
const keepDeliveryBtn = document.getElementById('keepDeliveryBtn');
const closeChatBtn = document.getElementById('closeChatBtn');
const sendChatBtn = document.getElementById('sendChatBtn');
const chatInput = document.getElementById('chatInput');
const copyLinkBtn = document.getElementById('copyLinkBtn');
const copyModalLinkBtn = document.getElementById('copyModalLinkBtn');
const closeShareBtn = document.getElementById('closeShareBtn');
const closeSosBtn = document.getElementById('closeSosBtn');
const contactEmergencyBtn = document.getElementById('contactEmergencyBtn');
const shareLocationBtn = document.getElementById('shareLocationBtn');
const contactSupportSosBtn = document.getElementById('contactSupportSosBtn');

const statusText = document.getElementById('statusText');
const statusIcon = document.getElementById('statusIcon');
const etaValue = document.getElementById('etaValue');
const distanceValue = document.getElementById('distanceValue');
const progressFill = document.getElementById('progressFill');
const pickupAddressSpan = document.getElementById('pickupAddress');
const destAddressSpan = document.getElementById('destAddress');
const deliveryVehicleSpan = document.getElementById('deliveryVehicle');
const deliveryFareSpan = document.getElementById('deliveryFare');
const deliveryPaymentSpan = document.getElementById('deliveryPayment');
const deliveryNoteSpan = document.getElementById('deliveryNote');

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
let deliveryPhase = 1;

// Delivery data
let deliveryData = null;
let selectedRider = null;
let isPickedUp = false;
let isDelivered = false;

// ========== Helper Functions ==========
function showLoading(show) {
    const overlay = document.getElementById('loadingOverlay');
    if (overlay) overlay.style.display = show ? 'flex' : 'none';
}

function loadDeliveryData() {
    const stored = sessionStorage.getItem('phame_delivery_request');
    if (stored) {
        deliveryData = JSON.parse(stored);
        selectedRider = deliveryData.rider || {
            name: 'Kwame Ansah',
            rating: 4.9,
            vehicle: 'Okada',
            vehicle_number: 'GW 1234-25',
            phone: '+233 50 123 4567'
        };
    } else {
        // Fallback demo data
        selectedRider = {
            name: 'Kwame Ansah',
            rating: 4.9,
            vehicle: 'Okada',
            vehicle_number: 'GW 1234-25',
            phone: '+233 50 123 4567'
        };
        deliveryData = {
            delivery_id: 'DLV-' + new Date().getFullYear() + '-' + Math.floor(Math.random() * 1000000).toString().padStart(6, '0'),
            rider: selectedRider,
            pickup: { address: 'Bechem Market', lat: 5.6037, lng: -0.1870 },
            destination: { address: 'Presbyterian Junction', lat: 5.6200, lng: -0.1700 },
            vehicle: { name: 'Okada', icon: 'fa-truck' },
            payment_method: 'cash',
            estimated_fare: { min: 8, max: 12 },
            delivery_note: 'Call receiver before arrival.'
        };
    }
    
    // Update UI
    document.getElementById('riderName').textContent = selectedRider.name || 'Rider';
    document.getElementById('riderRating').textContent = selectedRider.rating || '4.9';
    document.getElementById('vehicleType').textContent = selectedRider.vehicle || deliveryData.vehicle?.name || 'Okada';
    document.getElementById('vehicleNumber').textContent = selectedRider.vehicle_number || 'GW 1234-25';
    document.getElementById('riderPhone').textContent = selectedRider.phone || '+233 50 123 4567';
    document.getElementById('riderAvatar').src = `https://ui-avatars.com/api/?name=${encodeURIComponent(selectedRider.name || 'Rider')}&background=5B21B6&color=fff&bold=true&size=80`;
    document.getElementById('vehicleIcon').className = `fas ${deliveryData.vehicle?.icon || 'fa-truck'}`;
    document.getElementById('deliveryId').textContent = deliveryData.delivery_id || 'DLV-2026-0001';
    
    if (pickupAddressSpan) pickupAddressSpan.textContent = deliveryData.pickup?.address || 'Pickup location';
    if (destAddressSpan) destAddressSpan.textContent = deliveryData.destination?.address || 'Delivery location';
    if (deliveryVehicleSpan) deliveryVehicleSpan.textContent = deliveryData.vehicle?.name || 'Okada';
    if (deliveryFareSpan) deliveryFareSpan.textContent = `GH₵${deliveryData.estimated_fare?.min || 6} - GH₵${deliveryData.estimated_fare?.max || 10}`;
    if (deliveryPaymentSpan) deliveryPaymentSpan.textContent = deliveryData.payment_method === 'cash' ? 'Cash' : 'Mobile Money';
    
    if (deliveryData.delivery_note && deliveryNoteSpan) {
        deliveryNoteSpan.innerHTML = `<i class="fas fa-sticky-note"></i><span>"${deliveryData.delivery_note}"</span>`;
    }
    
    pickupLocation = { lat: deliveryData.pickup?.lat || 5.6037, lng: deliveryData.pickup?.lng || -0.1870 };
    destinationLocation = { lat: deliveryData.destination?.lat || 5.6200, lng: deliveryData.destination?.lng || -0.1700 };
    
    // Initial rider position (near pickup)
    const offset = 0.003;
    riderPosition = { 
        lat: pickupLocation.lat + offset + (Math.random() - 0.5) * 0.002, 
        lng: pickupLocation.lng + offset + (Math.random() - 0.5) * 0.002 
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
        position: destinationLocation,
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
    
    // Rider marker
    const riderIcon = {
        url: 'https://maps.google.com/mapfiles/ms/icons/blue-dot.png',
        scaledSize: new google.maps.Size(40, 40)
    };
    riderMarker = new google.maps.Marker({
        position: riderPosition,
        map: map,
        icon: riderIcon,
        title: 'Rider',
        animation: google.maps.Animation.DROP
    });
    
    // Draw route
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
    
    startDeliverySimulation();
}

// ========== Delivery Simulation ==========
function startDeliverySimulation() {
    let step = 0;
    const totalSteps = 35;
    const latStep = (pickupLocation.lat - riderPosition.lat) / totalSteps;
    const lngStep = (pickupLocation.lng - riderPosition.lng) / totalSteps;
    let phase = 'going_to_pickup';
    let deliveryProgress = 0;
    let isPickedUp = false;
    
    // Timeline updates
    const now = new Date();
    document.getElementById('timeCreated').textContent = `Today, ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    const assignedTime = new Date(now.getTime() + 120000);
    document.getElementById('timeAssigned').textContent = `Today, ${assignedTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    
    animationInterval = setInterval(() => {
        if (phase === 'going_to_pickup' && step < totalSteps) {
            riderPosition.lat += latStep;
            riderPosition.lng += lngStep;
            riderMarker.setPosition(riderPosition);
            map.panTo(riderPosition);
            step++;
            
            // Update ETA
            const remaining = totalSteps - step;
            const etaMinutes = Math.max(1, Math.floor((remaining / totalSteps) * 3));
            etaValue.textContent = `${etaMinutes} min`;
            distanceValue.textContent = `${Math.floor((remaining / totalSteps) * 2.5 * 1000)} m`;
            progressFill.style.width = `${(step / totalSteps) * 25}%`;
            
            if (step === totalSteps - 3) {
                phase = 'arrived_pickup';
                deliveryPhase = 3;
                statusText.textContent = 'Rider arrived at pickup location';
                statusIcon.innerHTML = '<i class="fas fa-check-circle"></i>';
                statusIcon.style.color = '#10B981';
                
                // Update progress steps
                updateProgressStep(3);
                
                // Update timeline
                document.getElementById('timePickup').textContent = `Today, ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
                document.querySelectorAll('.timeline-item')[2].classList.add('completed');
                document.querySelectorAll('.timeline-item')[2].classList.remove('active');
                
                // Show pickup notification
                setTimeout(() => {
                    document.getElementById('statusBadge').style.background = 'linear-gradient(135deg, #10B981, #059669)';
                }, 500);
                
                // Auto-pickup after 3 seconds
                setTimeout(() => {
                    isPickedUp = true;
                    phase = 'delivery_in_progress';
                    deliveryPhase = 5;
                    statusText.textContent = 'Delivery in progress';
                    statusIcon.innerHTML = '<i class="fas fa-route"></i>';
                    statusIcon.style.color = '#FFFFFF';
                    document.getElementById('statusBadge').style.background = 'linear-gradient(135deg, var(--primary), var(--primary-dark))';
                    
                    // Update progress steps
                    updateProgressStep(5);
                    
                    // Hide cancel button
                    cancelBtn.style.display = 'none';
                    
                    // Start moving to destination
                    startMovingToDestination();
                }, 3000);
            }
        }
    }, 200);
}

function startMovingToDestination() {
    let step = 0;
    const totalSteps = 40;
    const latStep = (destinationLocation.lat - riderPosition.lat) / totalSteps;
    const lngStep = (destinationLocation.lng - riderPosition.lng) / totalSteps;
    
    const moveInterval = setInterval(() => {
        if (step < totalSteps) {
            riderPosition.lat += latStep;
            riderPosition.lng += lngStep;
            riderMarker.setPosition(riderPosition);
            map.panTo(riderPosition);
            step++;
            
            const remainingPercent = ((totalSteps - step) / totalSteps) * 100;
            const etaMinutes = Math.max(1, Math.floor((totalSteps - step) / 10));
            etaValue.textContent = `${etaMinutes} min`;
            distanceValue.textContent = `${Math.floor(((totalSteps - step) / totalSteps) * 2.4 * 1000)} m`;
            progressFill.style.width = `${25 + (step / totalSteps) * 60}%`;
            
            if (step === totalSteps - 5) {
                deliveryPhase = 6;
                statusText.textContent = 'Approaching destination';
                statusIcon.innerHTML = '<i class="fas fa-map-marker-alt"></i>';
                updateProgressStep(6);
            }
            
            if (step >= totalSteps) {
                clearInterval(moveInterval);
                completeDelivery();
            }
        }
    }, 150);
}

function completeDelivery() {
    isDelivered = true;
    deliveryPhase = 7;
    statusText.textContent = '🎉 Parcel Delivered!';
    statusIcon.innerHTML = '<i class="fas fa-check-circle"></i>';
    statusIcon.style.color = '#10B981';
    document.getElementById('statusBadge').style.background = 'linear-gradient(135deg, #10B981, #059669)';
    progressFill.style.width = '100%';
    etaValue.textContent = 'Delivered';
    distanceValue.textContent = '0 m';
    
    // Update progress steps
    updateProgressStep(7);
    
    // Update timeline
    const timelineItems = document.querySelectorAll('.timeline-item');
    timelineItems.forEach(item => item.classList.add('completed'));
    document.querySelectorAll('.timeline-item .timeline-time').forEach(el => {
        if (el.textContent === 'In progress...') {
            el.textContent = `Today, ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
        }
    });
    
    setTimeout(() => {
        window.location.href = 'delivery-complete.html';
    }, 3000);
}

function updateProgressStep(stepNumber) {
    const steps = document.querySelectorAll('.step');
    steps.forEach((step, index) => {
        const num = index + 1;
        if (num < stepNumber) {
            step.classList.add('completed');
            step.classList.remove('active');
            step.querySelector('.step-icon').innerHTML = '<i class="fas fa-check"></i>';
        } else if (num === stepNumber) {
            step.classList.add('active');
            step.classList.remove('completed');
            step.querySelector('.step-icon').innerHTML = '<i class="fas fa-spinner fa-pulse"></i>';
        } else {
            step.classList.remove('active', 'completed');
            step.querySelector('.step-icon').innerHTML = '<i class="far fa-clock"></i>';
        }
    });
}

// ========== Chat System ==========
function toggleChat() {
    const panel = document.getElementById('chatPanel');
    panel.classList.toggle('open');
}

function sendMessage() {
    const input = document.getElementById('chatInput');
    const message = input.value.trim();
    if (!message) return;
    
    const container = document.getElementById('chatMessages');
    const div = document.createElement('div');
    div.className = 'message sent';
    div.innerHTML = `
        <div class="message-content">${escapeHtml(message)}</div>
        <span class="message-time">Just now</span>
    `;
    container.appendChild(div);
    input.value = '';
    container.scrollTop = container.scrollHeight;
    
    setTimeout(() => {
        const response = document.createElement('div');
        response.className = 'message received';
        response.innerHTML = `
            <div class="message-content">Got it! I'll handle the delivery.</div>
            <span class="message-time">Just now</span>
        `;
        container.appendChild(response);
        container.scrollTop = container.scrollHeight;
    }, 1500);
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// ========== Share Tracking ==========
function shareTracking() {
    const modal = document.getElementById('shareModal');
    const link = document.getElementById('shareLink');
    const trackingLink = `https://phame.app/track/${deliveryData.delivery_id}`;
    link.value = trackingLink;
    modal.style.display = 'flex';
}

function copyShareLink() {
    const link = document.getElementById('shareLink');
    link.select();
    document.execCommand('copy');
    alert('🔗 Tracking link copied to clipboard!');
}

// ========== Cancel Delivery ==========
function openCancelModal() {
    if (isPickedUp) {
        alert('Parcel has already been picked up. You cannot cancel at this point.');
        return;
    }
    document.getElementById('cancelModal').style.display = 'flex';
}

function cancelDelivery() {
    showLoading(true);
    setTimeout(() => {
        showLoading(false);
        sessionStorage.removeItem('phame_delivery_request');
        window.location.href = 'dashboard.html';
    }, 1000);
}

// ========== SOS Functions ==========
function openSOS() {
    document.getElementById('sosModal').style.display = 'flex';
}

function closeSOS() {
    document.getElementById('sosModal').style.display = 'none';
}

function handleSOS(action) {
    closeSOS();
    alert(`🚨 ${action} - Emergency alert triggered! Your location has been shared.`);
}

// ========== Event Listeners ==========
function setupEventListeners() {
    backBtn?.addEventListener('click', () => window.location.href = 'dashboard.html');
    supportBtn?.addEventListener('click', () => alert('Support: Call +233 50 123 4567'));
    sosBtn?.addEventListener('click', openSOS);
    locateBtn?.addEventListener('click', () => {
        if (riderPosition) map?.panTo(riderPosition);
    });
    callBtn?.addEventListener('click', () => {
        const phone = selectedRider?.phone || '+233501234567';
        window.location.href = `tel:${phone.replace(/\s/g, '')}`;
    });
    chatBtn?.addEventListener('click', toggleChat);
    cancelBtn?.addEventListener('click', openCancelModal);
    confirmCancelBtn?.addEventListener('click', cancelDelivery);
    keepDeliveryBtn?.addEventListener('click', () => document.getElementById('cancelModal').style.display = 'none');
    closeChatBtn?.addEventListener('click', toggleChat);
    sendChatBtn?.addEventListener('click', sendMessage);
    chatInput?.addEventListener('keypress', (e) => { if (e.key === 'Enter') sendMessage(); });
    copyLinkBtn?.addEventListener('click', () => {
        const link = document.getElementById('shareLink');
        link.value = `https://phame.app/track/${deliveryData.delivery_id}`;
        link.select();
        document.execCommand('copy');
        alert('🔗 Tracking link copied!');
    });
    copyModalLinkBtn?.addEventListener('click', copyShareLink);
    closeShareBtn?.addEventListener('click', () => document.getElementById('shareModal').style.display = 'none');
    closeSosBtn?.addEventListener('click', closeSOS);
    contactEmergencyBtn?.addEventListener('click', () => handleSOS('Emergency Contact Alerted'));
    shareLocationBtn?.addEventListener('click', () => handleSOS('Live Location Shared'));
    contactSupportSosBtn?.addEventListener('click', () => handleSOS('PHAME Support Notified'));
    
    // Quick messages
    document.querySelectorAll('.quick-msg').forEach(btn => {
        btn.addEventListener('click', () => {
            const msg = btn.dataset.msg;
            const container = document.getElementById('chatMessages');
            const div = document.createElement('div');
            div.className = 'message sent';
            div.innerHTML = `
                <div class="message-content">${escapeHtml(msg)}</div>
                <span class="message-time">Just now</span>
            `;
            container.appendChild(div);
            container.scrollTop = container.scrollHeight;
        });
    });
    
    // Share buttons
    document.querySelectorAll('.share-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            if (btn.classList.contains('copy-btn')) {
                const link = document.getElementById('shareLink');
                link.value = `https://phame.app/track/${deliveryData.delivery_id}`;
                link.select();
                document.execCommand('copy');
                alert('🔗 Tracking link copied!');
            } else {
                alert(`📤 Share via ${btn.classList.contains('whatsapp-btn') ? 'WhatsApp' : 'SMS'} - Coming soon!`);
            }
        });
    });
    
    // Cancel reasons
    document.querySelectorAll('.cancel-reason').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.cancel-reason').forEach(b => b.classList.remove('selected'));
            btn.classList.add('selected');
        });
    });
    
    window.addEventListener('click', (e) => {
        if (e.target.id === 'shareModal') document.getElementById('shareModal').style.display = 'none';
        if (e.target.id === 'cancelModal') document.getElementById('cancelModal').style.display = 'none';
        if (e.target.id === 'sosModal') closeSOS();
    });
}

// ========== Initialize ==========
function init() {
    loadDeliveryData();
    setupEventListeners();
}

window.initMap = () => {
    initMap();
    init();
};

setTimeout(() => {
    if (!map) init();
}, 5000);