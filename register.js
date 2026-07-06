// register.js
/**
 * PHAME Registration Page
 * Handles: multi-step form, OTP verification, password strength, validation,
 * AJAX submission to mock backend endpoints.
 */

'use strict';

// DOM Elements
const step1Form = document.getElementById('step1Form');
const step2Form = document.getElementById('step2Form');
const nextBtn = document.getElementById('nextToOtpBtn');
const backBtn = document.getElementById('backToStep1');
const verifyBtn = document.getElementById('verifyOtpBtn');
const resendBtn = document.getElementById('resendOtpBtn');
const fullnameInput = document.getElementById('fullname');
const phoneInput = document.getElementById('phone');
const emailInput = document.getElementById('email');
const passwordInput = document.getElementById('reg-password');
const confirmInput = document.getElementById('confirm-password');
const otpInput = document.getElementById('otpCode');
const termsCheckbox = document.getElementById('termsCheckbox');
const displayPhoneSpan = document.getElementById('displayPhone');
const formMessage = document.getElementById('formMessage');
const stepIndicators = document.querySelectorAll('.step-indicator');
const toggleButtons = document.querySelectorAll('.toggle-password');
const resendTimerSpan = document.getElementById('resendTimer');

// Error containers
const errorElements = {
  fullname: document.getElementById('fullnameError'),
  phone: document.getElementById('phoneError'),
  email: document.getElementById('emailError'),
  password: document.getElementById('passwordError'),
  confirm: document.getElementById('confirmError'),
  terms: document.getElementById('termsError'),
  otp: document.getElementById('otpError')
};

// Password strength elements
const strengthFill = document.querySelector('.strength-fill');
const strengthText = document.querySelector('.strength-text');

// State
let currentStep = 1;
let otpSent = false;
let resendTimer = null;
let timerInterval = null;
let storedPhoneNumber = '';

// ========== Helper Functions ==========
function showMessage(message, isError = true) {
  if (!formMessage) return;
  formMessage.textContent = message;
  formMessage.style.display = 'block';
  formMessage.className = isError ? 'form-message error' : 'form-message success';
  if (!isError) {
    setTimeout(() => {
      if (formMessage) formMessage.style.display = 'none';
    }, 5000);
  }
}

function clearErrors() {
  Object.values(errorElements).forEach(el => { if (el) el.textContent = ''; });
  if (formMessage) formMessage.style.display = 'none';
}

function setLoading(btn, isLoading, originalText) {
  if (!btn) return;
  const textSpan = btn.querySelector('.btn-text');
  const loaderSpan = btn.querySelector('.btn-loader');
  if (isLoading) {
    btn.disabled = true;
    if (textSpan) textSpan.style.display = 'none';
    if (loaderSpan) loaderSpan.style.display = 'flex';
  } else {
    btn.disabled = false;
    if (textSpan) textSpan.style.display = 'inline-flex';
    if (loaderSpan) loaderSpan.style.display = 'none';
  }
}

// Phone validation (Ghana format)
function validatePhone(phoneNumber) {
  const digits = phoneNumber.replace(/\D/g, '');
  if (digits.length === 9) return true;
  if (digits.length === 10 && digits.startsWith('0')) return true;
  if (digits.length === 12 && digits.startsWith('233')) return true;
  return false;
}

function formatPhoneForAPI(rawPhone) {
  let digits = rawPhone.replace(/\D/g, '');
  if (digits.startsWith('0') && digits.length === 10) {
    digits = '233' + digits.substring(1);
  } else if (digits.length === 9) {
    digits = '233' + digits;
  } else if (digits.startsWith('233') && digits.length === 12) {
    digits = digits;
  }
  return '+' + digits;
}

// Password strength checker
function checkPasswordStrength(password) {
  let strength = 0;
  if (password.length >= 6) strength++;
  if (password.length >= 10) strength++;
  if (/[A-Z]/.test(password)) strength++;
  if (/[0-9]/.test(password)) strength++;
  if (/[^A-Za-z0-9]/.test(password)) strength++;
  
  let width = 0;
  let text = 'Weak';
  let color = '#DC2626';
  
  if (strength >= 4) {
    width = 100;
    text = 'Strong';
    color = '#10B981';
  } else if (strength === 3) {
    width = 70;
    text = 'Medium';
    color = '#F59E0B';
  } else if (strength === 2) {
    width = 40;
    text = 'Fair';
    color = '#F97316';
  } else if (strength >= 1) {
    width = 20;
    text = 'Weak';
    color = '#DC2626';
  }
  
  if (strengthFill) {
    strengthFill.style.width = width + '%';
    strengthFill.style.backgroundColor = color;
  }
  if (strengthText) strengthText.textContent = text;
  return strength >= 3;
}

// Validate Step 1
function validateStep1() {
  clearErrors();
  let isValid = true;
  
  const fullname = fullnameInput.value.trim();
  if (!fullname) {
    errorElements.fullname.textContent = 'Full name is required';
    isValid = false;
  } else if (fullname.length < 3) {
    errorElements.fullname.textContent = 'Name must be at least 3 characters';
    isValid = false;
  }
  
  const phone = phoneInput.value.trim();
  if (!phone) {
    errorElements.phone.textContent = 'Phone number is required';
    isValid = false;
  } else if (!validatePhone(phone)) {
    errorElements.phone.textContent = 'Enter a valid Ghana number (e.g., 501234567)';
    isValid = false;
  }
  
  const email = emailInput.value.trim();
  if (email && !/^\S+@\S+\.\S+$/.test(email)) {
    errorElements.email.textContent = 'Enter a valid email address';
    isValid = false;
  }
  
  const password = passwordInput.value;
  if (!password) {
    errorElements.password.textContent = 'Password is required';
    isValid = false;
  } else if (password.length < 8) {
    errorElements.password.textContent = 'Password must be at least 8 characters';
    isValid = false;
  } else if (!checkPasswordStrength(password) && password.length >= 8) {
    // Accept even if medium, but warn
    if (!confirm('Your password is weak. Consider using uppercase, numbers, and symbols. Continue anyway?')) {
      isValid = false;
    }
  }
  
  const confirm = confirmInput.value;
  if (password !== confirm) {
    errorElements.confirm.textContent = 'Passwords do not match';
    isValid = false;
  }
  
  if (!termsCheckbox.checked) {
    errorElements.terms.textContent = 'You must agree to Terms & Privacy Policy';
    isValid = false;
  }
  
  return isValid;
}

// Move to Step 2 (Send OTP)
async function sendOtpAndProceed() {
  if (!validateStep1()) return;
  
  const phone = phoneInput.value.trim();
  const formattedPhone = formatPhoneForAPI(phone);
  storedPhoneNumber = formattedPhone;
  displayPhoneSpan.textContent = formattedPhone;
  
  setLoading(nextBtn, true, '');
  
  // Mock API call to /backend/auth/send_otp.php
  try {
    await new Promise(resolve => setTimeout(resolve, 1000));
    // Simulate success response
    const mockResponse = { status: 'success', message: 'OTP sent successfully' };
    
    if (mockResponse.status === 'success') {
      otpSent = true;
      currentStep = 2;
      updateSteps();
      step1Form.classList.remove('active-step');
      step2Form.classList.add('active-step');
      startResendTimer();
      showMessage('OTP sent successfully', false);
    } else {
      showMessage(mockResponse.message || 'Failed to send OTP');
    }
  } catch (error) {
    console.error('Error sending OTP:', error);
    showMessage('An error occurred. Please try again.');
  } finally {
    setLoading(nextBtn, false, 'Next');
  }
}

// Update step indicators
function updateSteps() {
  stepIndicators.forEach((indicator, index) => {
    if (index + 1 === currentStep) {
      indicator.classList.add('active');
    } else {
      indicator.classList.remove('active');
    }
  });
}

// Start resend timer
function startResendTimer() {
  let timeLeft = 60;
  resendBtn.disabled = true;
  resendTimerSpan.textContent = timeLeft;
  
  if (timerInterval) clearInterval(timerInterval);
  timerInterval = setInterval(() => {
    timeLeft--;
    resendTimerSpan.textContent = timeLeft;
    
    if (timeLeft <= 0) {
      clearInterval(timerInterval);
      resendBtn.disabled = false;
      resendTimerSpan.textContent = '60';
    }
  }, 1000);
}

// Verify OTP
async function verifyOtp() {
  clearErrors();
  const otp = otpInput.value.trim();
  
  if (!otp || otp.length !== 6) {
    errorElements.otp.textContent = 'Enter a valid 6-digit OTP';
    return;
  }
  
  setLoading(verifyBtn, true, '');
  
  try {
    await new Promise(resolve => setTimeout(resolve, 1000));
    const mockResponse = { status: 'success', message: 'OTP verified successfully' };
    
    if (mockResponse.status === 'success') {
      showMessage('Registration successful!', false);
      // Redirect or complete registration flow
      setTimeout(() => {
        window.location.href = '/dashboard'; // Adjust as needed
      }, 2000);
    } else {
      showMessage(mockResponse.message || 'Invalid OTP');
    }
  } catch (error) {
    console.error('Error verifying OTP:', error);
    showMessage('An error occurred. Please try again.');
  } finally {
    setLoading(verifyBtn, false, 'Verify');
  }
}

// Go back to Step 1
function goBackToStep1() {
  currentStep = 1;
  updateSteps();
  step2Form.classList.remove('active-step');
  step1Form.classList.add('active-step');
  clearErrors();
  if (timerInterval) clearInterval(timerInterval);
}

// Resend OTP
async function resendOtp() {
  setLoading(resendBtn, true, '');
  
  try {
    await new Promise(resolve => setTimeout(resolve, 1000));
    const mockResponse = { status: 'success', message: 'OTP resent successfully' };
    
    if (mockResponse.status === 'success') {
      otpInput.value = '';
      startResendTimer();
      showMessage('OTP resent successfully', false);
    } else {
      showMessage(mockResponse.message || 'Failed to resend OTP');
    }
  } catch (error) {
    console.error('Error resending OTP:', error);
    showMessage('An error occurred. Please try again.');
  } finally {
    setLoading(resendBtn, false, 'Resend');
  }
}

// Toggle password visibility
toggleButtons.forEach(btn => {
  btn.addEventListener('click', function() {
    const target = this.dataset.target;
    const input = document.getElementById(target);
    const icon = this.querySelector('i');
    
    if (input.type === 'password') {
      input.type = 'text';
      icon.classList.remove('fa-eye');
      icon.classList.add('fa-eye-slash');
    } else {
      input.type = 'password';
      icon.classList.remove('fa-eye-slash');
      icon.classList.add('fa-eye');
    }
  });
});

// Event Listeners
if (nextBtn) nextBtn.addEventListener('click', sendOtpAndProceed);
if (backBtn) backBtn.addEventListener('click', goBackToStep1);
if (verifyBtn) verifyBtn.addEventListener('click', verifyOtp);
if (resendBtn) resendBtn.addEventListener('click', resendOtp);

// Real-time password strength
if (passwordInput) {
  passwordInput.addEventListener('input', function() {
    checkPasswordStrength(this.value);
  });
}

// Initialize
if (step1Form) step1Form.classList.add('active-step');
if (resendTimerSpan) resendTimerSpan.textContent = '60';