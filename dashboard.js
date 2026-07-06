// dashboard.js
/**
 * PHAME Dashboard
 * Features: Dynamic greeting, map preview, service navigation,
 * verification status, recent activity, notifications, bottom nav
 */

'use strict';

// ========== DOM Elements ==========
const greetingSpan = document.getElementById('greetingText');
const notificationBtn = document.getElementById('notificationBtn');
const notificationPanel = document.getElementById('notificationPanel');
const closePanelBtn = document.getElementById('closePanelBtn');
const verifyNowBtn = document.getElementById('verifyNowBtn');
const verificationCard = document.getElementById('verificationCard');
const verificationBadge = document.getElementById('verificationBadge');
const seeAllActivity = document.getElementById('seeAllActivity');
const loadingOverlay = document.getElementById('loadingOverlay');

// Map variables
let previewMap;
let userMarker;
let userLat = 5.6037;
let userLng = -0.1870; // Accra coordinates

// ========== Helper Functions ==========
function showLoading(show) {
  loadingOverlay.style.display = show ? 'flex' : 'none';
}

// Dynamic greeting based on time of day
function setGreeting() {
  const hour = new Date().getHours();
  let greeting = 'Good Morning';
  if (hour >= 12 && hour < 17) greeting = 'Good Afternoon';
  else if (hour >= 17) greeting = 'Good Evening';
  greetingSpan.textContent = greeting;
}

// Update verification status (mock - can be toggled for demo)
function updateVerificationStatus() {
  // Change isVerified to false to see verification card
  const isVerified = true; // Set to false for demo verification required
  
  if (!isVerified) {
    verificationBadge.innerHTML = '<i class="fas fa-exclamation-triangle"></i> Verification Required';
    verificationBadge.classList.add('warning');
    verificationCard.style.display = 'block';
  } else {
    verificationBadge.innerHTML = '<i class="fas fa-check-circle"></i> Verified';
    verificationBadge.classList.remove('warning');
    verificationCard.style.display = 'none';
  }
}

// ========== Map Initialization (Preview Only) ==========
function initPreviewMap() {
  if (!document.getElementById('previewMap')) return;
  
  previewMap = L.map('previewMap').setView([userLat, userLng], 14);
  
  L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a>',
    subdomains: 'abcd',
    maxZoom: 19
  }).addTo(previewMap);
  
  // Custom user location marker
  const userIcon = L.divIcon({
    html: '<div style="background: #5B21B6; width: 24px; height: 24px; border-radius: 50%; border: 3px solid white; box-shadow: 0 2px 8px rgba(0,0,0,0.2);"></div>',
    iconSize: [24, 24],
    className: 'custom-marker'
  });
  
  userMarker = L.marker([userLat, userLng], { icon: userIcon }).addTo(previewMap);
  
  // Add nearby active riders (mock)
  const riderIcon = L.divIcon({
    html: '<div style="background: #F97316; width: 20px; height: 20px; border-radius: 50%; border: 2px solid white; display: flex; align-items: center; justify-content: center;"><i class="fas fa-motorcycle" style="font-size: 10px; color: white;"></i></div>',
    iconSize: [20, 20],
    className: 'custom-marker'
  });
  
  const mockRiders = [
    { lat: userLat + 0.003, lng: userLng - 0.002, name: 'Rider' },
    { lat: userLat - 0.002, lng: userLng + 0.004, name: 'Rider' },
    { lat: userLat + 0.005, lng: userLng + 0.003, name: 'Rider' },
    { lat: userLat - 0.003, lng: userLng - 0.001, name: 'Rider' }
  ];
  
  mockRiders.forEach(rider => {
    L.marker([rider.lat, rider.lng], { icon: riderIcon }).addTo(previewMap);
  });
  
  // Optional: Add a subtle radius circle
  L.circle([userLat, userLng], {
    radius: 500,
    color: '#5B21B6',
    fillColor: '#5B21B6',
    fillOpacity: 0.05,
    weight: 1
  }).addTo(previewMap);
}

// Get user's current location for map
function getUserLocationForMap() {
  if (!navigator.geolocation) return;
  
  navigator.geolocation.getCurrentPosition(
    (position) => {
      userLat = position.coords.latitude;
      userLng = position.coords.longitude;
      if (previewMap) {
        previewMap.setView([userLat, userLng], 14);
        if (userMarker) {
          userMarker.setLatLng([userLat, userLng]);
        }
      }
    },
    (error) => {
      console.log('Using default location');
    }
  );
}

// ========== Service Card Navigation ==========
function setupServiceCards() {
  const rideCard = document.querySelector('.ride-service');
  const sendCard = document.querySelector('.send-service');
  const safetyCard = document.querySelector('.safety-service');
  
  if (rideCard) {
    rideCard.addEventListener('click', () => {
      window.location.href = 'ride-route.html';
    });
  }
  
  if (sendCard) {
    sendCard.addEventListener('click', () => {
      window.location.href = 'send-route.html';
    });
  }
  
  if (safetyCard) {
    safetyCard.addEventListener('click', () => {
      window.location.href = 'safety-center.html';
    });
  }
}

// ========== Quick Actions ==========
function setupQuickActions() {
  const actions = document.querySelectorAll('.action-card');
  actions.forEach(action => {
    action.addEventListener('click', () => {
      const actionType = action.getAttribute('data-action');
      let message = '';
      switch(actionType) {
        case 'ride-history':
          message = '📋 Viewing ride history';
          break;
        case 'delivery-history':
          message = '📦 Viewing delivery history';
          break;
        case 'reports':
          message = '🚩 Report center - coming soon';
          break;
        case 'profile':
          message = '👤 Profile settings - coming soon';
          break;
        case 'support':
          message = '🆘 Support center - connecting you to help';
          break;
        default:
          message = 'Feature coming soon';
      }
      alert(message);
    });
  });
}

// ========== Notification Panel ==========
function setupNotifications() {
  notificationBtn?.addEventListener('click', () => {
    notificationPanel.classList.add('open');
    // Mark notifications as read (update badge)
    const badge = document.getElementById('notificationBadge');
    if (badge) badge.style.display = 'none';
  });
  
  closePanelBtn?.addEventListener('click', () => {
    notificationPanel.classList.remove('open');
  });
  
  // Close on outside click
  document.addEventListener('click', (e) => {
    if (notificationPanel.classList.contains('open') &&
        !notificationPanel.contains(e.target) &&
        !notificationBtn.contains(e.target)) {
      notificationPanel.classList.remove('open');
    }
  });
  
  // Individual notification click
  document.querySelectorAll('.notification-item').forEach(item => {
    item.addEventListener('click', () => {
      item.classList.remove('unread');
      alert('🔔 Notification details - coming soon');
    });
  });
}

// ========== Recent Activity ==========
function setupRecentActivity() {
  seeAllActivity?.addEventListener('click', () => {
    alert('Opening full activity log');
  });
}

// ========== Dashboard Init ==========
function initDashboard() {
  showLoading(true);
  setGreeting();
  updateVerificationStatus();
  initPreviewMap();
  getUserLocationForMap();
  setupServiceCards();
  setupQuickActions();
  setupNotifications();
  setupRecentActivity();
  setTimeout(() => showLoading(false), 250);
}

document.addEventListener('DOMContentLoaded', initDashboard);
