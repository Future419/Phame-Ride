// rider-login.js
/**
 * PHAME Rider Login Page
 * Features: Password login, OTP login, account status checking,
 * automatic redirection based on rider status, session management
 */

'use strict';

// ========== DOM Elements ==========
const phoneInput = document.getElementById('phoneInput');
const passwordInput = document.getElementById('passwordInput');
const togglePassword = document.getElementById('togglePassword');
const loginBtn = document.getElementById('loginBtn');
const rememberMe = document.getElementById('rememberMe');
const forgotLink = document.querySelector('.forgot-link');

const otpPhoneInput = document.getElementById('otpPhoneInput');
const otpCodeInput = document.getElementById('otpCodeInput');
const sendOtpBtn = document.getElementById('sendOtpBtn');
const verifyOtpBtn = document.getElementById('verifyOtpBtn');
const resendOtpBtn = document.getElementById('resendOtpBtn');
const otpCodeGroup = document.getElementById('otpCodeGroup');

const methodBtns = document.querySelectorAll('.method-btn');
const passwordForm = document.getElementById('passwordForm');
const otpForm = document.getElementById('otpForm');

const loadingOverlay = document.getElementById('loadingOverlay');
const lastLoginSpan = document.getElementById('lastLogin');
const loginHistory = document.getElementById('loginHistory');

// ========== State ==========
let currentMethod = 'password';
let otpCode = '';
let loginAttempts = 0;

// ========== Helper Functions ==========
function showLoading(show) {
    loadingOverlay.style.display = show ? 'flex' : 'none';
}

function setLoading(btn, isLoading) {
    const textSpan = btn.querySelector('.btn-text');
    const loaderSpan = btn.querySelector('.btn-loader');
    if (isLoading) {
        btn.disabled = true;
        if (textSpan) textSpan.style.display = 'none';
        if (loaderSpan) loaderSpan.style.display = 'flex';
    } else {
        btn.disabled = false;
        if (textSpan) textSpan.style.display = 'inline';
        if (loaderSpan) loaderSpan.style.display = 'none';
    }
}

function setError(inputId, errorId, message) {
    const input = document.getElementById(inputId);
    const error = document.getElementById(errorId);
    if (input) input.style.borderColor = 'var(--error)';
    if (error) error.textContent = message;
}

function clearError(inputId, errorId) {
    const input = document.getElementById(inputId);
    const error = document.getElementById(errorId);
    if (input) input.style.borderColor = '';
    if (error) error.textContent = '';
}

function validatePhone(phone) {
    // Must start with 233 and be 12 digits total (233 + 9 digits)
    return /^233\d{9}$/.test(phone);
}

function formatPhone(phone) {
    // Remove any non-digit characters
    const digits = phone.replace(/\D/g, '');
    // If it starts with 0, replace with 233
    if (digits.startsWith('0') && digits.length === 10) {
        return '233' + digits.substring(1);
    }
    // If it already has 233 prefix
    if (digits.startsWith('233') && digits.length === 12) {
        return digits;
    }
    // If it's a 9-digit number, add 233
    if (digits.length === 9) {
        return '233' + digits;
    }
    return digits;
}

// ========== Account Status Check ==========
async function checkRiderStatus(phone) {
    // Mock API call to /api/rider/status.php
    // In production, this would check the actual rider status from backend
    
    // For demo - simulate different statuses
    // Change this to test different scenarios:
    // 'approved', 'pending', 'rejected', 'more_info', 'suspended', 'banned', 'investigation'
    const mockStatus = 'approved';
    
    return {
        status: mockStatus,
        rider_id: 'RID-2026-0001',
        name: 'Kwame Ansah',
        vehicle: 'Okada',
        plate: 'GW 1234-25',
        message: '',
        rejection_reason: null,
        admin_notes: null
    };
}

function handleRiderStatus(statusData) {
    const { status, rider_id, name, vehicle, plate, message, rejection_reason, admin_notes } = statusData;
    
    // Store session data
    sessionStorage.setItem('phame_rider_id', rider_id);
    sessionStorage.setItem('phame_rider_name', name);
    sessionStorage.setItem('phame_rider_vehicle', vehicle);
    sessionStorage.setItem('phame_rider_plate', plate);
    sessionStorage.setItem('phame_rider_status', status);
    
    switch(status) {
        case 'approved':
            sessionStorage.setItem('phame_rider_logged_in', 'true');
            window.location.href = 'rider-dashboard.html';
            break;
            
        case 'pending':
            sessionStorage.setItem('phame_rider_approval_message', message || 'Your application is pending review.');
            window.location.href = 'rider-approval-pending.html';
            break;
            
        case 'rejected':
            sessionStorage.setItem('phame_rider_rejection_reason', rejection_reason || 'Your application was rejected.');
            window.location.href = 'rider-approval-pending.html';
            break;
            
        case 'more_info':
            sessionStorage.setItem('phame_rider_admin_notes', admin_notes || 'More information required.');
            window.location.href = 'rider-approval-pending.html';
            break;
            
        case 'suspended':
        case 'banned':
        case 'investigation':
            window.location.href = 'account-restriction.html';
            break;
            
        default:
            alert('Unable to determine account status. Please contact support.');
    }
}

// ========== Login Functions ==========
async function handlePasswordLogin(e) {
    e.preventDefault();
    
    const phone = formatPhone(phoneInput.value.trim());
    const password = passwordInput.value.trim();
    
    // Validate phone
    if (!phone) {
        setError('phoneInput', 'phoneError', 'Phone number is required');
        return;
    }
    if (!validatePhone(phone)) {
        setError('phoneInput', 'phoneError', 'Enter a valid number starting with 233 (e.g., 233541234567)');
        return;
    }
    clearError('phoneInput', 'phoneError');
    
    // Validate password
    if (!password) {
        setError('passwordInput', 'passwordError', 'Password is required');
        return;
    }
    if (password.length < 6) {
        setError('passwordInput', 'passwordError', 'Password must be at least 6 characters');
        return;
    }
    clearError('passwordInput', 'passwordError');
    
    setLoading(loginBtn, true);
    showLoading(true);
    
    try {
        // Simulate API call
        await new Promise(resolve => setTimeout(resolve, 1500));
        
        // Mock login validation
        if (password === 'password123' || password === 'demo') {
            // Success - check account status
            const statusData = await checkRiderStatus(phone);
            handleRiderStatus(statusData);
        } else {
            loginAttempts++;
            setError('passwordInput', 'passwordError', 'Incorrect password. Please try again.');
            setLoading(loginBtn, false);
            showLoading(false);
        }
    } catch (error) {
        console.error('Login error:', error);
        setError('passwordInput', 'passwordError', 'Login failed. Please try again.');
        setLoading(loginBtn, false);
        showLoading(false);
    }
}

async function handleOTPLogin(e) {
    e.preventDefault();
    
    const phone = formatPhone(otpPhoneInput.value.trim());
    const code = otpCodeInput.value.trim();
    
    if (!code || code.length !== 6) {
        setError('otpCodeInput', 'otpCodeError', 'Please enter the 6-digit verification code');
        return;
    }
    clearError('otpCodeInput', 'otpCodeError');
    
    setLoading(verifyOtpBtn, true);
    showLoading(true);
    
    try {
        await new Promise(resolve => setTimeout(resolve, 1500));
        
        if (code === otpCode) {
            const statusData = await checkRiderStatus(phone);
            handleRiderStatus(statusData);
        } else {
            setError('otpCodeInput', 'otpCodeError', 'Invalid verification code. Please try again.');
            setLoading(verifyOtpBtn, false);
            showLoading(false);
        }
    } catch (error) {
        console.error('OTP verification error:', error);
        setError('otpCodeInput', 'otpCodeError', 'Verification failed. Please try again.');
        setLoading(verifyOtpBtn, false);
        showLoading(false);
    }
}

function sendOTP() {
    const phone = formatPhone(otpPhoneInput.value.trim());
    
    if (!phone) {
        setError('otpPhoneInput', 'otpPhoneError', 'Phone number is required');
        return;
    }
    if (!validatePhone(phone)) {
        setError('otpPhoneInput', 'otpPhoneError', 'Enter a valid number starting with 233 (e.g., 233541234567)');
        return;
    }
    clearError('otpPhoneInput', 'otpPhoneError');
    
    showLoading(true);
    
    // Simulate sending OTP
    setTimeout(() => {
        otpCode = Math.floor(100000 + Math.random() * 900000).toString();
        console.log('OTP sent:', otpCode);
        
        otpCodeGroup.style.display = 'block';
        sendOtpBtn.style.display = 'none';
        verifyOtpBtn.style.display = 'flex';
        resendOtpBtn.style.display = 'block';
        
        showLoading(false);
        alert(`📱 OTP sent to +${phone}\n(Test OTP: ${otpCode})`);
    }, 1500);
}

function resendOTP() {
    const phone = formatPhone(otpPhoneInput.value.trim());
    if (!validatePhone(phone)) {
        setError('otpPhoneInput', 'otpPhoneError', 'Enter a valid phone number');
        return;
    }
    
    otpCode = Math.floor(100000 + Math.random() * 900000).toString();
    console.log('New OTP sent:', otpCode);
    alert(`📱 New OTP sent to +${phone}\n(Test OTP: ${otpCode})`);
}

// ========== UI Functions ==========
function togglePasswordVisibility() {
    const type = passwordInput.type === 'password' ? 'text' : 'password';
    passwordInput.type = type;
    const icon = togglePassword.querySelector('i');
    icon.classList.toggle('fa-eye');
    icon.classList.toggle('fa-eye-slash');
}

function switchMethod(method) {
    currentMethod = method;
    
    methodBtns.forEach(btn => {
        btn.classList.toggle('active', btn.dataset.method === method);
    });
    
    passwordForm.classList.toggle('active', method === 'password');
    otpForm.classList.toggle('active', method === 'otp');
    
    // Reset OTP form
    if (method === 'otp') {
        otpCodeGroup.style.display = 'none';
        sendOtpBtn.style.display = 'flex';
        verifyOtpBtn.style.display = 'none';
        resendOtpBtn.style.display = 'none';
        otpCodeInput.value = '';
        clearError('otpPhoneInput', 'otpPhoneError');
        clearError('otpCodeInput', 'otpCodeError');
    }
}

// ========== Login History ==========
function loadLoginHistory() {
    const lastLogin = localStorage.getItem('phame_rider_last_login');
    if (lastLogin) {
        lastLoginSpan.textContent = lastLogin;
        loginHistory.style.display = 'block';
    }
}

function updateLoginHistory() {
    const now = new Date();
    const formatted = now.toLocaleString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
    localStorage.setItem('phame_rider_last_login', formatted);
}

// ========== Event Listeners ==========
function setupEventListeners() {
    // Password login
    document.getElementById('passwordForm').addEventListener('submit', handlePasswordLogin);
    
    // OTP login
    document.getElementById('otpForm').addEventListener('submit', handleOTPLogin);
    
    // Toggle password visibility
    togglePassword.addEventListener('click', togglePasswordVisibility);
    
    // Send OTP
    sendOtpBtn.addEventListener('click', sendOTP);
    
    // Resend OTP
    resendOtpBtn.addEventListener('click', resendOTP);
    
    // Method toggle
    methodBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            switchMethod(btn.dataset.method);
        });
    });
    
    // Forgot password
    forgotLink.addEventListener('click', (e) => {
        e.preventDefault();
        window.location.href = 'rider-forgot-password.html';
    });
    
    // Enter key for OTP
    otpCodeInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter' && verifyOtpBtn.style.display !== 'none') {
            verifyOtpBtn.click();
        }
    });
    
    // Auto-format phone inputs
    [phoneInput, otpPhoneInput].forEach(input => {
        input.addEventListener('input', function() {
            // Only allow digits
            this.value = this.value.replace(/\D/g, '');
            // Limit to 12 digits
            if (this.value.length > 12) {
                this.value = this.value.slice(0, 12);
            }
        });
    });
    
    // Remember Me
    const savedPhone = localStorage.getItem('phame_rider_phone');
    if (savedPhone) {
        phoneInput.value = savedPhone;
        rememberMe.checked = true;
    }
    
    rememberMe.addEventListener('change', function() {
        if (this.checked) {
            localStorage.setItem('phame_rider_phone', phoneInput.value.trim());
        } else {
            localStorage.removeItem('phame_rider_phone');
        }
    });
}

// ========== Initialize ==========
function init() {
    loadLoginHistory();
    setupEventListeners();
    
    // Clear any previous session
    sessionStorage.removeItem('phame_rider_logged_in');
}

// Start the app
init();

// ========== Forgot Password Handler ==========
// This function is called from the forgot password page
window.handleForgotPassword = function(phone) {
    // Mock password reset
    console.log('Password reset requested for:', phone);
    return Promise.resolve({ success: true });
};