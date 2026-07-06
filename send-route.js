// send-route.js
/**
 * PHAME Send Route Page
 * Features: Google Maps, Places Autocomplete, route drawing,
 * fare estimation, delivery note, parcel confirmation
 */

'use strict';

// ========== DOM Elements ==========
const pickupInput = document.getElementById('pickupInput');
const deliveryInput = document.getElementById('deliveryInput');
const editPickupBtn = document.getElementById('editPickupBtn');
const confirmBtn = document.getElementById('confirmBtn');
const backBtn = document.getElementById('backBtn');
const supportBtn = document.getElementById('supportBtn');
const bottomSheet = document.getElementById('bottomSheet');
const routePreview = document.getElementById('routePreview');
const pickupAddressSpan = document.getElementById('pickupAddress');
const deliveryAddressSpan = document.getElementById('deliveryAddress');
const distanceText = document.getElementById('distanceText');
const durationText = document.getElementById('durationText');
const fareAmount = document.getElementById('fareAmount');
const loadingOverlay = document.getElementById('loadingOverlay');
const locationsSection = document.getElementById('locationsSection');
const deliveryNoteInput = document.getElementById('deliveryNoteInput');
const parcelCheckbox = document.getElementById('parcelCheckbox');
const checkboxError = document.getElementById('checkboxError');

// Google Maps variables
let map;
let directionsService;
let directionsRenderer;
let pickupMarker;
let deliveryMarker;
let autocompleteDelivery;
let currentPickupLocation = null;
let currentDeliveryLocation = null;
let currentRouteInfo = null;

// Default center (Bechem, Ghana)
const DEFAULT_CENTER = { lat: 5.6037, lng: -0.1870 };
let userLocation = null;

// Draggable bottom sheet variables
let isDragging = false;
let sheetStartY = 0;
let sheetMaxY = window.innerHeight * 0.65;

// Fare calculation constants (GHS per km)
const BASE_FARE = 4;
const FARE_PER_KM = 2.0;
const MIN_FARE = 5;
const MAX_FARE_MULTIPLIER = 1.3;

// ========== Helper Functions ==========
function showLoading(show) {
    loadingOverlay.style.display = show ? 'flex' : 'none';
}

function calculateFare(distanceKm) {
    let calculated = BASE_FARE + (distanceKm * FARE_PER_KM);
    calculated = Math.max(MIN_FARE, calculated);
    const minFare = Math.floor(calculated);
    const maxFare = Math.floor(calculated * MAX_FARE_MULTIPLIER);
    return { min: minFare, max: maxFare };
}

function formatFare(min, max) {
    return `GH₵${min} - GH₵${max}`;
}

// ========== Google Maps Initialization ==========
function initMap() {
    map = new google.maps.Map(document.getElementById('map'), {
        center: DEFAULT_CENTER,
        zoom: 14,
        styles: [
            {
                featureType: 'poi',
                elementType: 'labels',
                stylers: [{ visibility: 'off' }]
            }
        ],
        zoomControl: true,
        zoomControlOptions: {
            position: google.maps.ControlPosition.RIGHT_BOTTOM
        },
        mapTypeControl: false,
        fullscreenControl: false,
        streetViewControl: false
    });

    directionsService = new google.maps.DirectionsService();
    directionsRenderer = new google.maps.DirectionsRenderer({
        map: map,
        polylineOptions: {
            strokeColor: '#5B21B6',
            strokeWeight: 5,
            strokeOpacity: 0.8
        }
    });

    getUserLocation();
    setupAutocomplete();
    setupEventListeners();
    initDraggableSheet();
}

// Get user's current location
function getUserLocation() {
    if (navigator.geolocation) {
        showLoading(true);
        navigator.geolocation.getCurrentPosition(
            (position) => {
                userLocation = {
                    lat: position.coords.latitude,
                    lng: position.coords.longitude
                };
                map.setCenter(userLocation);
                currentPickupLocation = userLocation;
                reverseGeocode(userLocation, (address) => {
                    pickupInput.value = address || 'Current Location';
                    pickupAddressSpan.textContent = address || 'Current Location';
                    addPickupMarker(userLocation);
                });
                showLoading(false);
            },
            (error) => {
                console.warn('Geolocation error:', error);
                currentPickupLocation = DEFAULT_CENTER;
                reverseGeocode(DEFAULT_CENTER, (address) => {
                    pickupInput.value = address || 'Bechem';
                    pickupAddressSpan.textContent = address || 'Bechem';
                    addPickupMarker(DEFAULT_CENTER);
                });
                showLoading(false);
            }
        );
    } else {
        currentPickupLocation = DEFAULT_CENTER;
        addPickupMarker(DEFAULT_CENTER);
    }
}

// Reverse geocoding
function reverseGeocode(latLng, callback) {
    const geocoder = new google.maps.Geocoder();
    geocoder.geocode({ location: latLng }, (results, status) => {
        if (status === 'OK' && results[0]) {
            callback(results[0].formatted_address.split(',')[0]);
        } else {
            callback(null);
        }
    });
}

// Add pickup marker
function addPickupMarker(location) {
    if (pickupMarker) pickupMarker.setMap(null);
    pickupMarker = new google.maps.Marker({
        position: location,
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
}

// Add delivery marker
function addDeliveryMarker(location) {
    if (deliveryMarker) deliveryMarker.setMap(null);
    deliveryMarker = new google.maps.Marker({
        position: location,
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
}

// Set pickup from map click
function setPickupFromMap(latLng) {
    currentPickupLocation = { lat: latLng.lat(), lng: latLng.lng() };
    reverseGeocode(latLng, (address) => {
        pickupInput.value = address || 'Selected location';
        pickupAddressSpan.textContent = address || 'Selected location';
        addPickupMarker(latLng);
        if (currentDeliveryLocation) {
            calculateAndDisplayRoute();
        }
    });
}

// Edit pickup
function editPickup() {
    pickupInput.readOnly = false;
    pickupInput.focus();
    if (window.autocompletePickup) {
        window.autocompletePickup.bindTo('bounds', map);
    }
}

// Setup Google Places Autocomplete
function setupAutocomplete() {
    // Delivery autocomplete
    autocompleteDelivery = new google.maps.places.Autocomplete(deliveryInput, {
        fields: ['geometry', 'formatted_address', 'name'],
        bounds: map.getBounds(),
        strictBounds: false
    });
    
    autocompleteDelivery.addListener('place_changed', () => {
        const place = autocompleteDelivery.getPlace();
        if (place.geometry) {
            currentDeliveryLocation = {
                lat: place.geometry.location.lat(),
                lng: place.geometry.location.lng()
            };
            deliveryAddressSpan.textContent = place.name || place.formatted_address.split(',')[0];
            deliveryInput.value = place.name || place.formatted_address;
            addDeliveryMarker(currentDeliveryLocation);
            calculateAndDisplayRoute();
            saveRecentLocation(place.name || place.formatted_address, currentDeliveryLocation);
            locationsSection.style.display = 'none';
        }
    });
}

// Calculate and display route
function calculateAndDisplayRoute() {
    if (!currentPickupLocation || !currentDeliveryLocation) return;
    
    showLoading(true);
    
    const request = {
        origin: currentPickupLocation,
        destination: currentDeliveryLocation,
        travelMode: google.maps.TravelMode.DRIVING,
        unitSystem: google.maps.UnitSystem.METRIC
    };
    
    directionsService.route(request, (result, status) => {
        showLoading(false);
        if (status === 'OK') {
            directionsRenderer.setDirections(result);
            
            const route = result.routes[0];
            const leg = route.legs[0];
            const distanceKm = leg.distance.value / 1000;
            const durationMin = Math.round(leg.duration.value / 60);
            
            distanceText.textContent = leg.distance.text;
            durationText.textContent = leg.duration.text;
            
            // Calculate fare
            const fare = calculateFare(distanceKm);
            fareAmount.textContent = formatFare(fare.min, fare.max);
            
            currentRouteInfo = {
                distance: leg.distance.value,
                distanceText: leg.distance.text,
                duration: leg.duration.value,
                durationText: leg.duration.text,
                fare: fare,
                startLocation: leg.start_address,
                endLocation: leg.end_address
            };
            
            routePreview.style.display = 'block';
            validateForm();
            
            // Fit bounds
            const bounds = new google.maps.LatLngBounds();
            bounds.extend(currentPickupLocation);
            bounds.extend(currentDeliveryLocation);
            map.fitBounds(bounds, { padding: 80 });
        } else {
            console.error('Directions request failed:', status);
            routePreview.style.display = 'none';
            confirmBtn.disabled = true;
        }
    });
}

// Save recent location to localStorage
function saveRecentLocation(name, coordinates) {
    let recents = JSON.parse(localStorage.getItem('phame_recent_destinations') || '[]');
    recents = recents.filter(r => r.name !== name);
    recents.unshift({ name, lat: coordinates.lat, lng: coordinates.lng, timestamp: Date.now() });
    recents = recents.slice(0, 8);
    localStorage.setItem('phame_recent_destinations', JSON.stringify(recents));
    updateRecentList();
}

// Update recent destinations UI
function updateRecentList() {
    const recents = JSON.parse(localStorage.getItem('phame_recent_destinations') || '[]');
    const recentList = document.getElementById('recentList');
    if (!recentList) return;
    
    recentList.innerHTML = recents.map(recent => `
        <div class="recent-item" data-lat="${recent.lat}" data-lng="${recent.lng}" data-name="${recent.name.replace(/"/g, '&quot;')}">
            <i class="fas fa-history"></i>
            <span>${recent.name}</span>
        </div>
    `).join('');
    
    document.querySelectorAll('.recent-item').forEach(item => {
        item.addEventListener('click', () => {
            const lat = parseFloat(item.dataset.lat);
            const lng = parseFloat(item.dataset.lng);
            const name = item.dataset.name;
            currentDeliveryLocation = { lat, lng };
            deliveryAddressSpan.textContent = name;
            deliveryInput.value = name;
            addDeliveryMarker(currentDeliveryLocation);
            calculateAndDisplayRoute();
            locationsSection.style.display = 'none';
        });
    });
}

// Setup saved locations
function setupSavedLocations() {
    const savedItems = document.querySelectorAll('.saved-item');
    savedItems.forEach(item => {
        item.addEventListener('click', () => {
            let location;
            const type = item.dataset.type;
            if (type === 'home') {
                location = { lat: 5.5890, lng: -0.1800, name: 'Home - Bechem' };
            } else if (type === 'work') {
                location = { lat: 5.5700, lng: -0.1950, name: 'Work - Goaso Station' };
            }
            if (location) {
                currentDeliveryLocation = { lat: location.lat, lng: location.lng };
                deliveryAddressSpan.textContent = location.name;
                deliveryInput.value = location.name;
                addDeliveryMarker(currentDeliveryLocation);
                calculateAndDisplayRoute();
                locationsSection.style.display = 'none';
            }
        });
    });
}

// ========== Draggable Bottom Sheet ==========
function initDraggableSheet() {
    const handle = document.querySelector('.sheet-handle');
    let startY = 0;
    let currentTranslate = 0;
    
    handle.addEventListener('mousedown', dragStart);
    handle.addEventListener('touchstart', dragStart);
    window.addEventListener('mousemove', dragMove);
    window.addEventListener('touchmove', dragMove);
    window.addEventListener('mouseup', dragEnd);
    window.addEventListener('touchend', dragEnd);
    
    function dragStart(e) {
        startY = e.type === 'mousedown' ? e.clientY : e.touches[0].clientY;
        currentTranslate = 0;
        isDragging = true;
        bottomSheet.classList.add('dragging');
    }
    
    function dragMove(e) {
        if (!isDragging) return;
        const currentY = e.type === 'mousemove' ? e.clientY : e.touches[0].clientY;
        const diff = currentY - startY;
        if (diff > 0) {
            const translateY = Math.min(diff, sheetMaxY);
            bottomSheet.style.transform = `translateY(${translateY}px)`;
        }
    }
    
    function dragEnd(e) {
        isDragging = false;
        bottomSheet.classList.remove('dragging');
        const transformValue = bottomSheet.style.transform;
        const translateY = transformValue ? parseFloat(transformValue.match(/translateY\(([-\d]+)px\)/)?.[1] || 0) : 0;
        
        if (translateY > 100) {
            bottomSheet.style.transform = `translateY(${sheetMaxY}px)`;
        } else {
            bottomSheet.style.transform = 'translateY(0)';
        }
        setTimeout(() => {
            bottomSheet.style.transform = '';
        }, 300);
    }
}

// ========== Form Validation ==========
function validateForm() {
    const hasPickup = currentPickupLocation !== null;
    const hasDelivery = currentDeliveryLocation !== null;
    const hasRoute = currentRouteInfo !== null;
    const isChecked = parcelCheckbox.checked;
    
    confirmBtn.disabled = !(hasPickup && hasDelivery && hasRoute && isChecked);
    
    if (isChecked) {
        checkboxError.textContent = '';
    }
    
    return confirmBtn.disabled;
}

// ========== Confirm Destination ==========
function confirmDestination() {
    if (!currentDeliveryLocation || !currentRouteInfo) {
        alert('Please select a delivery location first');
        return;
    }
    
    if (!parcelCheckbox.checked) {
        checkboxError.textContent = 'Please confirm that you have written the receiver details on the parcel';
        return;
    }
    
    const routeData = {
        pickup: {
            lat: currentPickupLocation.lat,
            lng: currentPickupLocation.lng,
            address: pickupInput.value
        },
        delivery: {
            lat: currentDeliveryLocation.lat,
            lng: currentDeliveryLocation.lng,
            address: deliveryInput.value
        },
        distance: currentRouteInfo.distance,
        distanceText: currentRouteInfo.distanceText,
        duration: currentRouteInfo.duration,
        durationText: currentRouteInfo.durationText,
        fare: currentRouteInfo.fare,
        delivery_note: deliveryNoteInput.value.trim() || null,
        type: 'delivery'
    };
    
    sessionStorage.setItem('phame_delivery_data', JSON.stringify(routeData));
    window.location.href = 'send-vehicle-selection.html';
}

// ========== Event Listeners ==========
function setupEventListeners() {
    backBtn?.addEventListener('click', () => {
        window.location.href = 'dashboard.html';
    });
    
    supportBtn?.addEventListener('click', () => {
        alert('Support: Call +233 50 123 4567 or email support@phame.com');
    });
    
    editPickupBtn?.addEventListener('click', editPickup);
    
    confirmBtn?.addEventListener('click', confirmDestination);
    
    pickupInput?.addEventListener('blur', () => {
        pickupInput.readOnly = true;
    });
    
    parcelCheckbox?.addEventListener('change', validateForm);
    
    deliveryInput?.addEventListener('focus', () => {
        locationsSection.style.display = 'block';
        updateRecentList();
    });
    
    deliveryInput?.addEventListener('blur', () => {
        setTimeout(() => {
            if (currentDeliveryLocation) {
                locationsSection.style.display = 'none';
            }
        }, 200);
    });
    
    // Map click to set pickup
    map?.addListener('click', (e) => {
        setPickupFromMap(e.latLng);
    });
}

// ========== Initialize ==========
function init() {
    setupSavedLocations();
    updateRecentList();
}

// Expose initMap globally for Google Maps callback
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