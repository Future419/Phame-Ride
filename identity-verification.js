// identity-verification.js
/**
 * PHAME Identity Verification Page
 * Features: Document upload, live selfie capture with guidance,
 * profile photo, verification status, checklist, submit verification
 */

'use strict';

// ========== DOM Elements ==========
const backBtn = document.getElementById('backBtn');
const helpBtn = document.getElementById('helpBtn');
const submitBtn = document.getElementById('submitBtn');
const resubmitBtn = document.getElementById('resubmitBtn');
const backDashboardBtn = document.getElementById('backDashboardBtn');
const pendingBackBtn = document.getElementById('pendingBackBtn');

// Status
const statusBadge = document.getElementById('statusBadge');
const statusIcon = document.getElementById('statusIcon');
const statusText = document.getElementById('statusText');
const statusMessage = document.getElementById('statusMessage');

// Form inputs
const docType = document.getElementById('docType');
const frontInput = document.getElementById('frontInput');
const backInput = document.getElementById('backInput');
const selfieInput = document.getElementById('selfieInput');
const profileInput = document.getElementById('profileInput');

// Preview containers
const frontPreview = document.getElementById('frontPreview');
const frontImage = document.getElementById('frontImage');
const backPreview = document.getElementById('backPreview');
const backImage = document.getElementById('backImage');
const selfiePreview = document.getElementById('selfiePreview');
const selfieImage = document.getElementById('selfieImage');
const profilePreview = document.getElementById('profilePreview');
const profileImage = document.getElementById('profileImage');

// Upload zones
const frontUpload = document.getElementById('frontUpload');
const backUpload = document.getElementById('backUpload');
const selfieUpload = document.getElementById('selfieUpload');
const profileUpload = document.getElementById('profileUpload');

// Error containers
const docTypeError = document.getElementById('docTypeError');
const frontError = document.getElementById('frontError');
const backError = document.getElementById('backError');
const selfieError = document.getElementById('selfieError');
const profileError = document.getElementById('profileError');

// Checklist items
const checkDocType = document.getElementById('checkDocType');
const checkFront = document.getElementById('checkFront');
const checkBack = document.getElementById('checkBack');
const checkSelfie = document.getElementById('checkSelfie');
const checkProfile = document.getElementById('checkProfile');

// States
const successState = document.getElementById('successState');
const rejectedState = document.getElementById('rejectedState');
const pendingState = document.getElementById('pendingState');
const verificationForm = document.getElementById('verificationForm');
const loadingOverlay = document.getElementById('loadingOverlay');

// Live Selfie Modal
const selfieModal = document.createElement('div');
selfieModal.className = 'selfie-modal';
selfieModal.innerHTML = `
  <div class="selfie-modal-content">
    <div class="selfie-modal-header">
      <h3>Live Selfie Check</h3>
      <button class="close-selfie-modal" id="closeSelfieModal">&times;</button>
    </div>
    <div class="selfie-modal-body">
      <div class="camera-container">
        <video id="cameraVideo" autoplay playsinline></video>
        <canvas id="cameraCanvas" style="display: none;"></canvas>
        <div class="selfie-overlay">
          <div class="face-frame">
            <div class="face-guide"></div>
          </div>
          <div class="selfie-instructions" id="selfieInstructions">
            <div class="instruction-item active" data-step="center">
              <i class="fas fa-arrows-alt"></i>
              <span>Center your face in the frame</span>
            </div>
            <div class="instruction-item" data-step="left">
              <i class="fas fa-arrow-left"></i>
              <span>Move your face slightly left</span>
            </div>
            <div class="instruction-item" data-step="right">
              <i class="fas fa-arrow-right"></i>
              <span>Move your face slightly right</span>
            </div>
            <div class="instruction-item" data-step="up">
              <i class="fas fa-arrow-up"></i>
              <span>Move your face slightly up</span>
            </div>
            <div class="instruction-item" data-step="down">
              <i class="fas fa-arrow-down"></i>
              <span>Move your face slightly down</span>
            </div>
            <div class="instruction-item" data-step="blink">
              <i class="fas fa-eye"></i>
              <span>Blink your eyes</span>
            </div>
          </div>
        </div>
      </div>
      <div class="selfie-actions">
        <button class="capture-selfie-btn" id="captureSelfieBtn">
          <i class="fas fa-camera"></i> Capture Selfie
        </button>
        <button class="retry-selfie-btn" id="retrySelfieBtn" style="display: none;">
          <i class="fas fa-redo"></i> Retry
        </button>
      </div>
      <div class="selfie-progress">
        <div class="progress-step completed" data-step="1">📸</div>
        <div class="progress-line"></div>
        <div class="progress-step" data-step="2">👤</div>
        <div class="progress-line"></div>
        <div class="progress-step" data-step="3">✅</div>
      </div>
      <p class="selfie-help-text">Face the camera directly and follow the instructions</p>
    </div>
  </div>
`;
document.body.appendChild(selfieModal);

// Selfie modal elements
const closeSelfieModal = document.getElementById('closeSelfieModal');
const cameraVideo = document.getElementById('cameraVideo');
const cameraCanvas = document.getElementById('cameraCanvas');
const captureSelfieBtn = document.getElementById('captureSelfieBtn');
const retrySelfieBtn = document.getElementById('retrySelfieBtn');
const selfieInstructions = document.getElementById('selfieInstructions');

// ========== State ==========
let verificationStatus = {
    status: 'not_verified', // not_verified, pending, verified, rejected
    message: '',
    reason: []
};

let uploadedFiles = {
    docType: null,
    front: null,
    back: null,
    selfie: null,
    profile: null
};

let selfieCaptured = false;
let mediaStream = null;
let isCameraActive = false;
let currentInstructionStep = 0;
let instructionSteps = ['center', 'left', 'right', 'up', 'down', 'blink'];
let instructionTimers = [];

// ========== Helper Functions ==========
function showLoading(show) {
    loadingOverlay.style.display = show ? 'flex' : 'none';
}

function setStatus(status, message, reason) {
    verificationStatus.status = status;
    verificationStatus.message = message;
    verificationStatus.reason = reason || [];

    const statusMap = {
        'not_verified': { icon: 'fa-exclamation-triangle', class: 'not-verified', text: 'Not Verified' },
        'pending': { icon: 'fa-clock', class: 'pending', text: 'Pending Review' },
        'verified': { icon: 'fa-check-circle', class: 'verified', text: 'Verified ✅' },
        'rejected': { icon: 'fa-times-circle', class: 'rejected', text: 'Rejected ❌' }
    };

    const info = statusMap[status] || statusMap['not_verified'];
    statusIcon.className = `fas ${info.icon}`;
    statusText.textContent = info.text;
    statusBadge.className = `status-badge ${info.class}`;
    statusMessage.textContent = message;

    // Show/hide sections based on status
    verificationForm.style.display = (status === 'not_verified' || status === 'rejected') ? 'block' : 'none';
    successState.style.display = 'none';
    rejectedState.style.display = 'none';
    pendingState.style.display = 'none';

    if (status === 'pending') {
        pendingState.style.display = 'block';
    } else if (status === 'verified') {
        successState.querySelector('h2').textContent = 'Verification Approved';
        successState.querySelector('p').textContent = 'Your identity has been verified successfully. You can now access all PHAME features.';
        successState.style.display = 'block';
    } else if (status === 'rejected') {
        const reasonList = document.querySelector('.rejection-reason ul');
        reasonList.innerHTML = reason.map(r => `<li>${r}</li>`).join('');
        rejectedState.style.display = 'block';
    }
}

function updateChecklist() {
    const items = [
        { el: checkDocType, condition: uploadedFiles.docType },
        { el: checkFront, condition: uploadedFiles.front },
        { el: checkBack, condition: uploadedFiles.back },
        { el: checkSelfie, condition: uploadedFiles.selfie },
        { el: checkProfile, condition: uploadedFiles.profile }
    ];

    items.forEach(item => {
        if (item.condition) {
            item.el.classList.add('completed');
            item.el.querySelector('i').className = 'fas fa-check-circle';
        } else {
            item.el.classList.remove('completed');
            item.el.querySelector('i').className = 'far fa-circle';
        }
    });

    // Enable/disable submit button
    const allComplete = items.every(item => item.condition);
    submitBtn.disabled = !allComplete;
}

function handleFileUpload(input, previewContainer, previewImage, errorContainer, key) {
    const file = input.files[0];
    if (!file) return;

    // Validate file type
    const validTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!validTypes.includes(file.type)) {
        errorContainer.textContent = 'Please upload a JPG, PNG or WEBP image.';
        return;
    }

    // Validate size (10MB)
    if (file.size > 10 * 1024 * 1024) {
        errorContainer.textContent = 'File size must be less than 10MB.';
        return;
    }

    errorContainer.textContent = '';
    const reader = new FileReader();
    reader.onload = function(e) {
        previewImage.src = e.target.result;
        previewContainer.style.display = 'block';
        uploadedFiles[key] = file;
        updateChecklist();
    };
    reader.readAsDataURL(file);
}

function removeFile(key, previewContainer, errorContainer) {
    uploadedFiles[key] = null;
    previewContainer.style.display = 'none';
    if (errorContainer) errorContainer.textContent = '';
    updateChecklist();
}

// ========== Live Selfie Camera Functions ==========
async function openSelfieCamera() {
    try {
        // Request camera with front-facing preference
        mediaStream = await navigator.mediaDevices.getUserMedia({
            video: {
                facingMode: 'user',
                width: { ideal: 640 },
                height: { ideal: 480 }
            },
            audio: false
        });

        cameraVideo.srcObject = mediaStream;
        await cameraVideo.play();
        isCameraActive = true;
        
        // Show modal
        selfieModal.classList.add('open');
        
        // Reset instruction state
        currentInstructionStep = 0;
        selfieCaptured = false;
        captureSelfieBtn.style.display = 'flex';
        retrySelfieBtn.style.display = 'none';
        
        // Start instruction sequence
        startInstructionSequence();
        
        // Update progress
        updateSelfieProgress(1);

    } catch (error) {
        console.error('Camera error:', error);
        alert('Unable to access camera. Please check your camera permissions and try again.');
    }
}

function closeSelfieCamera() {
    // Stop all tracks
    if (mediaStream) {
        mediaStream.getTracks().forEach(track => track.stop());
        mediaStream = null;
    }
    isCameraActive = false;
    selfieModal.classList.remove('open');
    
    // Clear instruction timers
    instructionTimers.forEach(timer => clearTimeout(timer));
    instructionTimers = [];
}

function startInstructionSequence() {
    const instructionItems = selfieInstructions.querySelectorAll('.instruction-item');
    let stepIndex = 0;
    
    // Show first instruction
    showInstruction(instructionItems, 0);
    
    // Cycle through instructions every 3-4 seconds
    const timer = setInterval(() => {
        stepIndex++;
        if (stepIndex < instructionItems.length) {
            showInstruction(instructionItems, stepIndex);
            updateSelfieProgress(stepIndex + 1);
        } else {
            clearInterval(timer);
            // All instructions completed
            updateSelfieProgress(3);
            // Show capture button highlight
            captureSelfieBtn.classList.add('pulse');
        }
    }, 3500);
    
    instructionTimers.push(timer);
}

function showInstruction(items, index) {
    items.forEach((item, i) => {
        item.classList.toggle('active', i === index);
        item.classList.toggle('completed', i < index);
    });
    
    // Update progress
    const progress = ((index + 1) / items.length) * 100;
    const progressLine = selfieModal.querySelector('.selfie-progress .progress-line');
    if (progressLine) {
        progressLine.style.width = `${Math.min(progress, 100)}%`;
    }
}

function updateSelfieProgress(step) {
    const progressSteps = selfieModal.querySelectorAll('.progress-step');
    progressSteps.forEach((el, i) => {
        el.classList.toggle('completed', i < step);
    });
}

async function captureSelfie() {
    if (!isCameraActive || !cameraVideo) return;
    
    // Draw the current video frame to canvas
    const canvas = document.getElementById('cameraCanvas');
    const context = canvas.getContext('2d');
    canvas.width = cameraVideo.videoWidth || 640;
    canvas.height = cameraVideo.videoHeight || 480;
    context.drawImage(cameraVideo, 0, 0, canvas.width, canvas.height);
    
    // Convert canvas to blob
    canvas.toBlob(function(blob) {
        if (blob) {
            // Create a file from the blob
            const file = new File([blob], 'selfie.jpg', { type: 'image/jpeg' });
            
            // Display the captured selfie
            const reader = new FileReader();
            reader.onload = function(e) {
                selfieImage.src = e.target.result;
                selfiePreview.style.display = 'block';
                uploadedFiles.selfie = file;
                selfieCaptured = true;
                updateChecklist();
                
                // Close camera
                closeSelfieCamera();
            };
            reader.readAsDataURL(file);
        }
    }, 'image/jpeg', 0.9);
}

// ========== Event Listeners ==========
function setupEventListeners() {
    // Back button
    backBtn?.addEventListener('click', () => {
        window.location.href = 'profile.html';
    });

    // Help button
    helpBtn?.addEventListener('click', () => {
        alert('📋 Help: Verification Tips\n\n1. Use a valid government-issued ID\n2. Ensure images are clear and readable\n3. Take selfie in good lighting\n4. Face the camera directly\n\nContact support for assistance.');
    });

    // Document type
    docType?.addEventListener('change', () => {
        uploadedFiles.docType = docType.value;
        docTypeError.textContent = '';
        updateChecklist();
    });

    // Front upload
    frontInput?.addEventListener('change', function() {
        handleFileUpload(this, frontPreview, frontImage, frontError, 'front');
        frontUpload.classList.add('has-image');
    });

    // Back upload
    backInput?.addEventListener('change', function() {
        handleFileUpload(this, backPreview, backImage, backError, 'back');
        backUpload.classList.add('has-image');
    });

    // Selfie - Open camera instead of file picker
    selfieUpload?.addEventListener('click', function(e) {
        e.preventDefault();
        // Instead of file input, open camera
        openSelfieCamera();
    });

    // Override selfie input to prevent default behavior
    selfieInput?.addEventListener('click', function(e) {
        e.preventDefault();
        openSelfieCamera();
    });

    // Profile upload
    profileInput?.addEventListener('change', function() {
        handleFileUpload(this, profilePreview, profileImage, profileError, 'profile');
        profileUpload.classList.add('has-image');
    });

    // Selfie modal controls
    closeSelfieModal?.addEventListener('click', closeSelfieCamera);
    
    captureSelfieBtn?.addEventListener('click', captureSelfie);
    
    retrySelfieBtn?.addEventListener('click', function() {
        // Reopen camera for retry
        this.style.display = 'none';
        captureSelfieBtn.style.display = 'flex';
        closeSelfieCamera();
        setTimeout(() => openSelfieCamera(), 300);
    });

    // Close modal when clicking outside
    selfieModal?.addEventListener('click', function(e) {
        if (e.target === this) {
            closeSelfieCamera();
        }
    });

    // Remove images
    document.querySelectorAll('.remove-image').forEach(btn => {
        btn.addEventListener('click', function() {
            const target = this.dataset.target;
            const map = {
                'front': { preview: frontPreview, error: frontError, upload: frontUpload },
                'back': { preview: backPreview, error: backError, upload: backUpload },
                'selfie': { preview: selfiePreview, error: selfieError, upload: selfieUpload },
                'profile': { preview: profilePreview, error: profileError, upload: profileUpload }
            };
            const item = map[target];
            if (item) {
                removeFile(target, item.preview, item.error);
                item.upload.classList.remove('has-image');
                const input = document.getElementById(`${target}Input`);
                if (input) input.value = '';
                if (target === 'selfie') {
                    selfieCaptured = false;
                }
            }
        });
    });

    // Upload buttons (camera/gallery) - only for document uploads
    document.querySelectorAll('.upload-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const target = this.dataset.target;
            if (target === 'selfie') {
                openSelfieCamera();
                return;
            }
            const input = document.getElementById(`${target}Input`);
            if (input) input.click();
        });
    });

    // Upload zone click - for documents only, selfie handled separately
    document.querySelectorAll('.upload-zone').forEach(zone => {
        zone.addEventListener('click', function(e) {
            if (e.target.closest('.remove-image')) return;
            const input = this.querySelector('input[type="file"]');
            if (input && input.id !== 'selfieInput') {
                input.click();
            }
        });
    });

    // Submit verification
    submitBtn?.addEventListener('click', function(e) {
        e.preventDefault();

        const errors = [];
        if (!uploadedFiles.docType) errors.push('Please select an ID type');
        if (!uploadedFiles.front) errors.push('Please upload the front side of your ID');
        if (!uploadedFiles.back) errors.push('Please upload the back side of your ID');
        if (!uploadedFiles.selfie) errors.push('Please complete the live selfie check');
        if (!uploadedFiles.profile) errors.push('Please upload a profile photo');

        if (errors.length > 0) {
            alert(errors.join('\n'));
            return;
        }

        const btnText = this.querySelector('.btn-text');
        const btnLoader = this.querySelector('.btn-loader');
        btnText.style.display = 'none';
        btnLoader.style.display = 'flex';
        this.disabled = true;

        setTimeout(() => {
            btnText.style.display = 'block';
            btnLoader.style.display = 'none';
            this.disabled = false;

            setStatus('pending', 'Your verification is being reviewed by our team.');
            verificationForm.style.display = 'none';
        }, 2000);
    });

    // Back to dashboard
    backDashboardBtn?.addEventListener('click', () => {
        window.location.href = 'dashboard.html';
    });

    pendingBackBtn?.addEventListener('click', () => {
        window.location.href = 'dashboard.html';
    });

    // Resubmit
    resubmitBtn?.addEventListener('click', () => {
        setStatus('not_verified', 'You need to verify your identity to access all PHAME features.');
        verificationForm.style.display = 'block';
        rejectedState.style.display = 'none';
        
        Object.keys(uploadedFiles).forEach(key => {
            uploadedFiles[key] = null;
        });
        
        frontPreview.style.display = 'none';
        backPreview.style.display = 'none';
        selfiePreview.style.display = 'none';
        profilePreview.style.display = 'none';
        
        frontUpload.classList.remove('has-image');
        backUpload.classList.remove('has-image');
        selfieUpload.classList.remove('has-image');
        profileUpload.classList.remove('has-image');
        
        docType.value = '';
        frontInput.value = '';
        backInput.value = '';
        selfieInput.value = '';
        profileInput.value = '';
        
        docTypeError.textContent = '';
        frontError.textContent = '';
        backError.textContent = '';
        selfieError.textContent = '';
        profileError.textContent = '';
        
        selfieCaptured = false;
        updateChecklist();
    });
}

// ========== Initialize ==========
function init() {
    setStatus('not_verified', 'You need to verify your identity to access all PHAME features.');
    updateChecklist();
    setupEventListeners();
}

// Start the app
init();