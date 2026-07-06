// ride-route.js
/**
 * PHAME Ride Route Selection
 * Features: Google Maps, Places Autocomplete, Directions API,
 * draggable bottom sheet, route preview, fare estimation
 */

'use strict';

// ========== DOM Elements ==========
const pickupInput = document.getElementById('pickupInput');
const destinationInput = document.getElementById('destinationInput');
const editPickupBtn = document.getElementById('editPickupBtn');
const confirmBtn = document.getElementById('confirmBtn');
const backBtn = document.getElementById('backBtn');
const favBtn = document.getElementById('favBtn');
const bottomSheet = document.getElementById('bottomSheet');
const routePreview = document.getElementById('routePreview');
const pickupAddressSpan = document.getElementById('pickupAddress');
const destAddressSpan = document.getElementById('destAddress');
const distanceText = document.getElementById('distanceText');
const durationText = document.getElementById('durationText');
const fareAmount = document.getElementById('fareAmount');
const loadingOverlay = document.getElementById('loadingOverlay');
const locationsSection = document.getElementById('locationsSection');

// Google Maps variables
let map;
let directionsService;
let directionsRenderer;
let pickupMarker;
let destinationMarker;
let autocompleteDestination;
let currentPickupLocation = null;
let currentDestination = null;
let currentRouteInfo = null;

// Default center (Accra, Ghana)
const DEFAULT_CENTER = { lat: 5.6037, lng: -0.1870 };
let userLocation = null;

// Draggable bottom sheet variables
let isDragging = false;
let sheetStartY = 0;
let sheetCurrentTranslate = 0;
let sheetMinY = 0;
let sheetMaxY = window.innerHeight * 0.65;

// Fare calculation constants (GHS per km)
const BASE_FARE = 5;
const FARE_PER_KM = 2.5;
const MIN_FARE = 6;
const MAX_FARE_MULTIPLIER = 1.3;

// ========== Helper Functions ==========
function showLoading(show) {
    if (loadingOverlay) {
        loadingOverlay.style.display = show ? 'flex' : 'none';
    }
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

    // Get user's current location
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
                    pickupInput.value = address || 'Accra';
                    pickupAddressSpan.textContent = address || 'Accra';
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

// Add destination marker
function addDestinationMarker(location) {
    if (destinationMarker) destinationMarker.setMap(null);
    destinationMarker = new google.maps.Marker({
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
        title: 'Destination'
    });
}

// Set pickup from map click
function setPickupFromMap(latLng) {
    currentPickupLocation = { lat: latLng.lat(), lng: latLng.lng() };
    reverseGeocode(latLng, (address) => {
        pickupInput.value = address || 'Selected location';
        pickupAddressSpan.textContent = address || 'Selected location';
        addPickupMarker(latLng);
        if (currentDestination) {
            calculateAndDisplayRoute();
        }
    });
}

// Edit pickup
function editPickup() {
    pickupInput.readOnly = false;
    pickupInput.focus();
}

// Setup Google Places Autocomplete
function setupAutocomplete() {
    autocompleteDestination = new google.maps.places.Autocomplete(destinationInput, {
        fields: ['geometry', 'formatted_address', 'name'],
        bounds: map.getBounds(),
        strictBounds: false
    });
    
    autocompleteDestination.addListener('place_changed', () => {
        const place = autocompleteDestination.getPlace();
        if (place.geometry) {
            currentDestination = {
                lat: place.geometry.location.lat(),
                lng: place.geometry.location.lng()
            };
            destAddressSpan.textContent = place.name || place.formatted_address.split(',')[0];
            destinationInput.value = place.name || place.formatted_address;
            addDestinationMarker(currentDestination);
            calculateAndDisplayRoute();
            saveRecentLocation(place.name || place.formatted_address, currentDestination);
            if (locationsSection) locationsSection.style.display = 'none';
        }
    });
}

// Calculate and display route
function calculateAndDisplayRoute() {
    if (!currentPickupLocation || !currentDestination) return;
    
    showLoading(true);
    
    const request = {
        origin: currentPickupLocation,
        destination: currentDestination,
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
            
            if (distanceText) distanceText.textContent = leg.distance.text;
            if (durationText) durationText.textContent = leg.duration.text;
            
            const fare = calculateFare(distanceKm);
            if (fareAmount) fareAmount.textContent = formatFare(fare.min, fare.max);
            
            currentRouteInfo = {
                distance: leg.distance.value,
                distanceText: leg.distance.text,
                duration: leg.duration.value,
                durationText: leg.duration.text,
                fare: fare,
                startLocation: leg.start_address,
                endLocation: leg.end_address
            };
            
            if (routePreview) routePreview.style.display = 'block';
            if (confirmBtn) confirmBtn.disabled = false;
            
            const bounds = new google.maps.LatLngBounds();
            bounds.extend(currentPickupLocation);
            bounds.extend(currentDestination);
            map.fitBounds(bounds, { padding: 80 });
        } else {
            console.error('Directions request failed:', status);
            if (routePreview) routePreview.style.display = 'none';
            if (confirmBtn) confirmBtn.disabled = true;
        }
    });
}

// Save recent location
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
            currentDestination = { lat, lng };
            destAddressSpan.textContent = name;
            destinationInput.value = name;
            addDestinationMarker(currentDestination);
            calculateAndDisplayRoute();
            if (locationsSection) locationsSection.style.display = 'none';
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
                location = { lat: 5.5890, lng: -0.1800, name: 'Home - East Legon' };
            } else if (type === 'work') {
                location = { lat: 5.5700, lng: -0.1950, name: 'Work - Ridge, Accra' };
            }
            if (location) {
                currentDestination = { lat: location.lat, lng: location.lng };
                destAddressSpan.textContent = location.name;
                destinationInput.value = location.name;
                addDestinationMarker(currentDestination);
                calculateAndDisplayRoute();
                if (locationsSection) locationsSection.style.display = 'none';
            }
        });
    });
}

// Draggable Bottom Sheet
function initDraggableSheet() {
    const handle = document.querySelector('.sheet-handle');
    if (!handle) return;
    
    handle.addEventListener('mousedown', dragStart);
    handle.addEventListener('touchstart', dragStart);
    window.addEventListener('mousemove', dragMove);
    window.addEventListener('touchmove', dragMove);
    window.addEventListener('mouseup', dragEnd);
    window.addEventListener('touchend', dragEnd);
    
    function dragStart(e) {
        isDragging = true;
        sheetStartY = e.type === 'mousedown' ? e.clientY : e.touches[0].clientY;
        if (bottomSheet) bottomSheet.classList.add('dragging');
        e.preventDefault();
    }
    
    function dragMove(e) {
        if (!isDragging) return;
        const currentY = e.type === 'mousemove' ? e.clientY : e.touches[0].clientY;
        const diff = currentY - sheetStartY;
        if (diff > 0 && bottomSheet) {
            const translateY = Math.min(diff, sheetMaxY);
            bottomSheet.style.transform = `translateY(${translateY}px)`;
        }
    }
    
    function dragEnd() {
        if (!isDragging) return;
        isDragging = false;
        if (bottomSheet) {
            bottomSheet.classList.remove('dragging');
            const transformValue = bottomSheet.style.transform;
            const translateY = transformValue ? parseFloat(transformValue.match(/translateY\(([-\d]+)px\)/)?.[1] || 0) : 0;
            
            if (translateY > 100) {
                bottomSheet.style.transform = `translateY(${sheetMaxY}px)`;
            } else {
                bottomSheet.style.transform = 'translateY(0)';
            }
            setTimeout(() => {
                if (bottomSheet) bottomSheet.style.transform = '';
            }, 300);
        }
    }
}

// Confirm Destination
function confirmDestination() {
    if (!currentDestination || !currentRouteInfo) {
        alert('Please select a destination first');
        return;
    }
    
    const routeData = {
        pickup: {
            lat: currentPickupLocation.lat,
            lng: currentPickupLocation.lng,
            address: pickupInput.value
        },
        destination: {
            lat: currentDestination.lat,
            lng: currentDestination.lng,
            address: destinationInput.value
        },
        distance: currentRouteInfo.distance,
        distanceText: currentRouteInfo.distanceText,
        duration: currentRouteInfo.duration,
        durationText: currentRouteInfo.durationText,
        fare: currentRouteInfo.fare
    };
    
    sessionStorage.setItem('phame_route_data', JSON.stringify(routeData));
    window.location.href = 'vehicle-selection.html';
}

// ========== Event Listeners ==========
function setupEventListeners() {
    if (backBtn) {
        backBtn.addEventListener('click', () => {
            window.location.href = 'dashboard.html';
        });
    }
    
    if (favBtn) {
        favBtn.addEventListener('click', () => {
            alert('Save favorite locations feature coming soon!');
        });
    }
    
    if (editPickupBtn) {
        editPickupBtn.addEventListener('click', editPickup);
    }
    
    if (confirmBtn) {
        confirmBtn.addEventListener('click', confirmDestination);
    }
    
    if (pickupInput) {
        pickupInput.addEventListener('blur', () => {
            pickupInput.readOnly = true;
        });
    }
    
    if (destinationInput) {
        destinationInput.addEventListener('focus', () => {
            if (locationsSection) locationsSection.style.display = 'block';
            updateRecentList();
        });
        
        destinationInput.addEventListener('blur', () => {
            setTimeout(() => {
                if (currentDestination && locationsSection) {
                    locationsSection.style.display = 'none';
                }
            }, 200);
        });
    }
    
    if (map) {
        map.addListener('click', (e) => {
            setPickupFromMap(e.latLng);
        });
    }
}

// Expose initMap globally for Google Maps callback
window.initMap = initMap;

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    setupSavedLocations();
    updateRecentList();
});