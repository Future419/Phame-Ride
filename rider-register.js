// rider-register.js
/**
 * PHAME Rider Registration
 * Features: Multi-step wizard, phone verification, dynamic vehicle types,
 * document uploads, validation, submission
 */

'use strict';

// ========== DOM Elements ==========
const backBtn = document.getElementById('backBtn');
const stepIndicator = document.getElementById('stepIndicator');
const progressFill = document.getElementById('progressFill');
const progressSteps = document.querySelectorAll('.progress-step');
const stepContents = document.querySelectorAll('.step-content');

// Step 1
const emailInput = document.getElementById('email');
const phoneInput = document.getElementById('phone');
const citySelect = document.getElementById('city');
const sendOtpBtn = document.getElementById('sendOtpBtn');
const otpSection = document.getElementById('otpSection');
const otpInput = document.getElementById('otpInput');
const verifyOtpBtn = document.getElementById('verifyOtpBtn');
const resendOtpBtn = document.getElementById('resendOtpBtn');
const otpStatus = document.getElementById('otpStatus');
const step1Next = document.getElementById('step1Next');

// Step 2
const firstNameInput = document.getElementById('firstName');
const lastNameInput = document.getElementById('lastName');
const referralInput = document.getElementById('referralCode');
const vehicleTypeSelect = document.getElementById('vehicleType');
const step2Next = document.getElementById('step2Next');

// Step 3
const licenseNumberInput = document.getElementById('licenseNumber');
const step3Next = document.getElementById('step3Next');

// Step 4
const vehicleManufacturer = document.getElementById('vehicleManufacturer');
const vehicleModel = document.getElementById('vehicleModel');
const vehicleYear = document.getElementById('vehicleYear');
const plateNumber = document.getElementById('plateNumber');
const vehicleColor = document.getElementById('vehicleColor');
const step4Next = document.getElementById('step4Next');

// Step 5
const billingType = document.getElementById('billingType');
const momoName = document.getElementById('momoName');
const address = document.getElementById('address');
const momoNumber = document.getElementById('momoNumber');
const momoNetwork = document.getElementById('momoNetwork');
const termsCheckbox = document.getElementById('termsCheckbox');
const privacyCheckbox = document.getElementById('privacyCheckbox');
const submitBtn = document.getElementById('submitApplication');

// Success
const successState = document.getElementById('successState');
const dashboardBtn = document.getElementById('dashboardBtn');

// Upload elements
const uploadZones = document.querySelectorAll('.upload-zone');
const previewContainers = document.querySelectorAll('.preview-container');

// Loading
const loadingOverlay = document.getElementById('loadingOverlay');

// ========== State ==========
let currentStep = 1;
const totalSteps = 5;
let isPhoneVerified = false;
let uploadedFiles = {};
let otpCode = '';
let vehicleTypes = [];

// ========== Helper Functions ==========
function showLoading(show) {
    loadingOverlay.style.display = show ? 'flex' : 'none';
}

function updateProgress(step) {
    const percentage = ((step - 1) / (totalSteps - 1)) * 100;
    progressFill.style.width = `${percentage}%`;
    stepIndicator.textContent = `${step} / ${totalSteps}`;
    
    progressSteps.forEach((el, index) => {
        const num = index + 1;
        el.classList.remove('active', 'completed');
        if (num === step) el.classList.add('active');
        else if (num < step) el.classList.add('completed');
    });
}

function showStep(step) {
    stepContents.forEach(el => {
        el.classList.toggle('active', parseInt(el.dataset.step) === step);
    });
    updateProgress(step);
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function goToStep(step) {
    currentStep = step;
    showStep(step);
}

function validateEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function validatePhone(phone) {
    return /^\d{9}$/.test(phone);
}

function validateMomoNumber(number) {
    return /^\d{9}$/.test(number);
}

function getErrorElement(id) {
    return document.getElementById(id);
}

function setError(id, message) {
    const el = getErrorElement(id);
    if (el) el.textContent = message;
}

function clearError(id) {
    const el = getErrorElement(id);
    if (el) el.textContent = '';
}

// ========== Upload Handling ==========
function setupUploads() {
    uploadZones.forEach(zone => {
        const input = zone.querySelector('input[type="file"]');
        const target = input.id.replace('Input', '');
        
        zone.addEventListener('click', (e) => {
            if (e.target.closest('.remove-image')) return;
            input.click();
        });
        
        input.addEventListener('change', function() {
            const file = this.files[0];
            if (!file) return;
            
            // Validate size
            if (file.size > 10 * 1024 * 1024) {
                alert('File size must be less than 10MB');
                this.value = '';
                return;
            }
            
            const reader = new FileReader();
            reader.onload = function(e) {
                const preview = document.getElementById(`${target}Preview`);
                const image = document.getElementById(`${target}Image`);
                if (preview && image) {
                    image.src = e.target.result;
                    preview.style.display = 'block';
                    uploadedFiles[target] = file;
                    zone.classList.add('has-file');
                }
            };
            reader.readAsDataURL(file);
        });
    });
    
    // Remove image buttons
    document.querySelectorAll('.remove-image').forEach(btn => {
        btn.addEventListener('click', function() {
            const target = this.dataset.target;
            const preview = document.getElementById(`${target}Preview`);
            const input = document.getElementById(`${target}Input`);
            const zone = document.getElementById(`${target}Upload`);
            
            if (preview) preview.style.display = 'none';
            if (input) input.value = '';
            if (zone) zone.classList.remove('has-file');
            delete uploadedFiles[target];
        });
    });
}

// ========== Step 1: Account Information ==========
function setupStep1() {
    sendOtpBtn.addEventListener('click', sendOTP);
    verifyOtpBtn.addEventListener('click', verifyOTP);
    resendOtpBtn.addEventListener('click', sendOTP);
    
    [emailInput, phoneInput, citySelect].forEach(el => {
        el.addEventListener('input', validateStep1);
        el.addEventListener('change', validateStep1);
    });
}

function validateStep1() {
    const email = emailInput.value.trim();
    const phone = phoneInput.value.trim();
    const city = citySelect.value;
    let valid = true;
    
    if (!email || !validateEmail(email)) {
        setError('emailError', 'Please enter a valid email address');
        valid = false;
    } else {
        clearError('emailError');
    }
    
    if (!phone || !validatePhone(phone)) {
        setError('phoneError', 'Please enter a valid 9-digit phone number');
        valid = false;
    } else {
        clearError('phoneError');
    }
    
    if (!city) {
        setError('cityError', 'Please select your town/city');
        valid = false;
    } else {
        clearError('cityError');
    }
    
    step1Next.disabled = !(valid && isPhoneVerified);
    return valid;
}

function sendOTP() {
    const phone = phoneInput.value.trim();
    if (!validatePhone(phone)) {
        setError('phoneError', 'Please enter a valid phone number');
        return;
    }
    
    showLoading(true);
    const formattedPhone = `+233${phone}`;
    
    // Mock API call
    setTimeout(() => {
        showLoading(false);
        otpCode = Math.floor(100000 + Math.random() * 900000).toString();
        console.log('OTP sent:', otpCode);
        otpSection.style.display = 'block';
        otpStatus.className = 'otp-status';
        otpStatus.innerHTML = '<i class="fas fa-clock"></i><span>Verification pending</span>';
        otpInput.value = '';
        setError('otpError', '');
        alert(`📱 OTP sent to ${formattedPhone}\n(Test OTP: ${otpCode})`);
    }, 1500);
}

function verifyOTP() {
    const code = otpInput.value.trim();
    if (!code || code.length !== 6) {
        setError('otpError', 'Please enter the 6-digit code');
        return;
    }
    
    showLoading(true);
    setTimeout(() => {
        showLoading(false);
        if (code === otpCode) {
            isPhoneVerified = true;
            otpStatus.className = 'otp-status verified';
            otpStatus.innerHTML = '<i class="fas fa-check-circle"></i><span>Phone number verified</span>';
            setError('otpError', '');
            validateStep1();
            step1Next.disabled = false;
            alert('✅ Phone number verified successfully!');
        } else {
            setError('otpError', 'Invalid verification code. Please try again.');
        }
    }, 1000);
}

// ========== Step 2: Personal Information ==========
function setupStep2() {
    [firstNameInput, lastNameInput, vehicleTypeSelect].forEach(el => {
        el.addEventListener('input', validateStep2);
        el.addEventListener('change', validateStep2);
    });
    
    step2Next.addEventListener('click', () => {
        if (validateStep2()) {
            goToStep(3);
        }
    });
}

function validateStep2() {
    const firstName = firstNameInput.value.trim();
    const lastName = lastNameInput.value.trim();
    const vehicleType = vehicleTypeSelect.value;
    let valid = true;
    
    if (!firstName) {
        setError('firstNameError', 'First name is required');
        valid = false;
    } else {
        clearError('firstNameError');
    }
    
    if (!lastName) {
        setError('lastNameError', 'Last name is required');
        valid = false;
    } else {
        clearError('lastNameError');
    }
    
    if (!vehicleType) {
        setError('vehicleTypeError', 'Please select a vehicle type');
        valid = false;
    } else {
        clearError('vehicleTypeError');
    }
    
    return valid;
}

// ========== Step 3: Driver Information ==========
function setupStep3() {
    licenseNumberInput.addEventListener('input', validateStep3);
    
    step3Next.addEventListener('click', () => {
        if (validateStep3()) {
            goToStep(4);
        }
    });
}

function validateStep3() {
    const license = licenseNumberInput.value.trim();
    const hasProfile = !!uploadedFiles.profile;
    const hasLicense = !!uploadedFiles.licenseFront;
    const hasGhanaCard = !!uploadedFiles.ghanaCard;
    let valid = true;
    
    if (!license) {
        setError('licenseError', 'Driver license number is required');
        valid = false;
    } else {
        clearError('licenseError');
    }
    
    if (!hasProfile) {
        setError('profileError', 'Profile photo is required');
        valid = false;
    } else {
        clearError('profileError');
    }
    
    if (!hasLicense) {
        setError('licenseFrontError', 'License front is required');
        valid = false;
    } else {
        clearError('licenseFrontError');
    }
    
    if (!hasGhanaCard) {
        setError('ghanaCardError', 'Ghana Card is required');
        valid = false;
    } else {
        clearError('ghanaCardError');
    }
    
    return valid;
}

// ========== Step 4: Vehicle Information ==========
function setupStep4() {
    // Populate vehicle years
    const currentYear = new Date().getFullYear();
    for (let year = currentYear; year >= 2000; year--) {
        const option = document.createElement('option');
        option.value = year;
        option.textContent = year;
        vehicleYear.appendChild(option);
    }
    
    [vehicleManufacturer, vehicleModel, vehicleYear, plateNumber, vehicleColor].forEach(el => {
        el.addEventListener('input', validateStep4);
        el.addEventListener('change', validateStep4);
    });
    
    step4Next.addEventListener('click', () => {
        if (validateStep4()) {
            goToStep(5);
        }
    });
}

function validateStep4() {
    const manufacturer = vehicleManufacturer.value;
    const model = vehicleModel.value.trim();
    const year = vehicleYear.value;
    const plate = plateNumber.value.trim();
    const color = vehicleColor.value.trim();
    const hasInsurance = !!uploadedFiles.insurance;
    const hasRoadworthy = !!uploadedFiles.roadworthy;
    const hasVit = !!uploadedFiles.vit;
    let valid = true;
    
    if (!manufacturer) {
        setError('manufacturerError', 'Please select vehicle manufacturer');
        valid = false;
    } else {
        clearError('manufacturerError');
    }
    
    if (!model) {
        setError('modelError', 'Vehicle model is required');
        valid = false;
    } else {
        clearError('modelError');
    }
    
    if (!year) {
        setError('yearError', 'Please select vehicle year');
        valid = false;
    } else {
        clearError('yearError');
    }
    
    if (!plate) {
        setError('plateError', 'Licence plate number is required');
        valid = false;
    } else {
        clearError('plateError');
    }
    
    if (!color) {
        setError('colorError', 'Vehicle colour is required');
        valid = false;
    } else {
        clearError('colorError');
    }
    
    if (!hasInsurance) {
        setError('insuranceError', 'Proof of insurance is required');
        valid = false;
    } else {
        clearError('insuranceError');
    }
    
    if (!hasRoadworthy) {
        setError('roadworthyError', 'Roadworthiness sticker is required');
        valid = false;
    } else {
        clearError('roadworthyError');
    }
    
    if (!hasVit) {
        setError('vitError', 'VIT sticker is required');
        valid = false;
    } else {
        clearError('vitError');
    }
    
    return valid;
}

// ========== Step 5: Payment & Submit ==========
function setupStep5() {
    [momoName, address, momoNumber, momoNetwork].forEach(el => {
        el.addEventListener('input', validateStep5);
        el.addEventListener('change', validateStep5);
    });
    
    termsCheckbox.addEventListener('change', validateStep5);
    privacyCheckbox.addEventListener('change', validateStep5);
    
    submitBtn.addEventListener('click', submitApplication);
}

function validateStep5() {
    const name = momoName.value.trim();
    const addr = address.value.trim();
    const number = momoNumber.value.trim();
    const network = momoNetwork.value;
    const terms = termsCheckbox.checked;
    const privacy = privacyCheckbox.checked;
    let valid = true;
    
    if (!name) {
        setError('momoNameError', 'Account name is required');
        valid = false;
    } else {
        clearError('momoNameError');
    }
    
    if (!addr) {
        setError('addressError', 'Address is required');
        valid = false;
    } else {
        clearError('addressError');
    }
    
    if (!number || !validateMomoNumber(number)) {
        setError('momoNumberError', 'Enter a valid 9-digit mobile money number');
        valid = false;
    } else {
        clearError('momoNumberError');
    }
    
    if (!network) {
        setError('momoNetworkError', 'Please select mobile money network');
        valid = false;
    } else {
        clearError('momoNetworkError');
    }
    
    if (!terms) {
        setError('termsError', 'You must agree to the Terms and Conditions');
        valid = false;
    } else {
        clearError('termsError');
    }
    
    if (!privacy) {
        setError('privacyError', 'You must agree to the Privacy Policy');
        valid = false;
    } else {
        clearError('privacyError');
    }
    
    return valid;
}

function submitApplication() {
    if (!validateStep5()) return;
    
    showLoading(true);
    
    // Collect all data
    const applicationData = {
        email: emailInput.value.trim(),
        phone: `+233${phoneInput.value.trim()}`,
        city: citySelect.value,
        firstName: firstNameInput.value.trim(),
        lastName: lastNameInput.value.trim(),
        referralCode: referralInput.value.trim(),
        vehicleType: vehicleTypeSelect.value,
        licenseNumber: licenseNumberInput.value.trim(),
        vehicleManufacturer: vehicleManufacturer.value,
        vehicleModel: vehicleModel.value.trim(),
        vehicleYear: vehicleYear.value,
        plateNumber: plateNumber.value.trim(),
        vehicleColor: vehicleColor.value.trim(),
        billingType: billingType.value,
        momoName: momoName.value.trim(),
        address: address.value.trim(),
        momoNumber: `233${momoNumber.value.trim()}`,
        momoNetwork: momoNetwork.value,
        uploadedFiles: Object.keys(uploadedFiles)
    };
    
    // Mock API call
    setTimeout(() => {
        showLoading(false);
        
        // Hide form, show success
        document.querySelectorAll('.step-content').forEach(el => el.classList.remove('active'));
        successState.style.display = 'block';
        
        // Set application details
        const appId = `RID-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 10000)).padStart(4, '0')}`;
        document.getElementById('appId').textContent = appId;
        document.getElementById('appDate').textContent = new Date().toLocaleDateString('en-GB', {
            day: 'numeric', month: 'short', year: 'numeric'
        });
        
        // Update progress to show completion
        progressFill.style.width = '100%';
        progressSteps.forEach(el => {
            el.classList.remove('active');
            el.classList.add('completed');
        });
        
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }, 2000);
}

// ========== Vehicle Types Loading ==========
async function loadVehicleTypes() {
    // Mock API call to /api/vehicle-types/list.php
    const mockVehicleTypes = [
        { id: 1, name: 'Okada', icon: 'fa-motorcycle' },
        { id: 2, name: 'Pragia', icon: 'fa-truck' },
        { id: 3, name: 'Car', icon: 'fa-car' }
    ];
    
    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 500));
    
    vehicleTypes = mockVehicleTypes;
    vehicleTypes.forEach(type => {
        const option = document.createElement('option');
        option.value = type.name.toLowerCase();
        option.textContent = type.name;
        vehicleTypeSelect.appendChild(option);
    });
}

// ========== Navigation ==========
function setupNavigation() {
    // Back button in header
    backBtn.addEventListener('click', () => {
        if (currentStep > 1) {
            goToStep(currentStep - 1);
        } else {
            window.location.href = 'dashboard.html';
        }
    });
    
    // Back buttons in steps
    document.querySelectorAll('.back-btn-step').forEach(btn => {
        btn.addEventListener('click', () => {
            const step = parseInt(btn.dataset.step);
            if (step >= 1) goToStep(step);
        });
    });
    
    // Step 1 Next
    step1Next.addEventListener('click', () => {
        if (validateStep1()) {
            goToStep(2);
        }
    });
    
    // Dashboard button
    dashboardBtn.addEventListener('click', () => {
        window.location.href = 'dashboard.html';
    });
}

// ========== Initialize ==========
async function init() {
    setupUploads();
    setupStep1();
    setupStep2();
    setupStep3();
    setupStep4();
    setupStep5();
    setupNavigation();
    await loadVehicleTypes();
    showStep(1);
}

init();