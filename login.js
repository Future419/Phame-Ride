// login.js
/**
 * PHAME Login Page
 * Handles: form validation, password toggle, loading state,
 * AJAX submission, and demo interactions.
 */

'use strict';

// DOM Elements
const form = document.getElementById('loginForm');
const phoneInput = document.getElementById('phone');
const passwordInput = document.getElementById('password');
const phoneError = document.getElementById('phoneError');
const passwordError = document.getElementById('passwordError');
const formMessage = document.getElementById('formMessage');
const loginBtn = document.getElementById('loginBtn');
const btnText = loginBtn?.querySelector('.btn-text');
const btnLoader = loginBtn?.querySelector('.btn-loader');
const togglePasswordBtn = document.getElementById('togglePassword');
const rememberCheckbox = document.getElementById('rememberMe');
const forgotLink = document.getElementById('forgotPasswordLink');
const registerLink = document.getElementById('registerLink');
const homeLink = document.getElementById('homeLink');

// Modal elements (demo forgot password)
const modal = document.getElementById('demoModal');
const closeModalBtn = document.querySelector('.close-modal');
const modalCloseBtn = document.querySelector('.modal-btn');

// Helper: Show/hide loading state
function setLoading(isLoading) {
  if (!loginBtn) return;
  if (isLoading) {
    loginBtn.disabled = true;
    if (btnText) btnText.style.display = 'none';
    if (btnLoader) btnLoader.style.display = 'flex';
    loginBtn.style.opacity = '0.8';
  } else {
    loginBtn.disabled = false;
    if (btnText) btnText.style.display = 'inline';
    if (btnLoader) btnLoader.style.display = 'none';
    loginBtn.style.opacity = '1';
  }
}

// Clear error messages
function clearErrors() {
  if (phoneError) phoneError.textContent = '';
  if (passwordError) passwordError.textContent = '';
  if (formMessage) {
    formMessage.style.display = 'none';
    formMessage.textContent = '';
    formMessage.className = 'form-message';
  }
}

// Phone number validation (Ghana format: 9 or 10 digits starting with 0, but we combine with +233)
function validatePhone(phoneNumber) {
  // Remove all non-digits
  const digits = phoneNumber.replace(/\D/g, '');
  // Ghana numbers after +233: typically 9 digits (starting with 2, 4, 5, 6, etc.)
  // Accept 9 digits exactly or if they enter a leading zero we handle gracefully.
  if (digits.length === 9) {
    return true;
  }
  // Alternatively if user typed 024... they omitted +233, we still accept after trimming first digit?
  if (digits.length === 10 && digits.startsWith('0')) {
    return true; // e.g., 0501234567
  }
  if (digits.length === 12 && digits.startsWith('233')) {
    return true; // e.g., 233501234567
  }
  return false;
}

// Format phone number for API (+233XXXXXXXXX)
function formatPhoneForAPI(rawPhone) {
  let digits = rawPhone.replace(/\D/g, '');
  // if starts with 0 (local format), replace with +233
  if (digits.startsWith('0') && digits.length === 10) {
    digits = '233' + digits.substring(1);
  }
  // if already has 233 prefix and length 12
  if (digits.startsWith('233') && digits.length === 12) {
    digits = digits;
  }
  // if length 9, prepend 233
  if (digits.length === 9) {
    digits = '233' + digits;
  }
  return '+' + digits;
}

// Validate form fields (client-side)
function validateForm() {
  let isValid = true;
  clearErrors();

  // Phone validation
  const phoneValue = phoneInput.value.trim();
  if (!phoneValue) {
    phoneError.textContent = 'Phone number is required';
    isValid = false;
  } else if (!validatePhone(phoneValue)) {
    phoneError.textContent = 'Enter a valid phone number (e.g., 501234567 or 0501234567)';
    isValid = false;
  }

  // Password validation
  const passwordValue = passwordInput.value;
  if (!passwordValue) {
    passwordError.textContent = 'Password is required';
    isValid = false;
  } else if (passwordValue.length < 4) {
    passwordError.textContent = 'Password must be at least 4 characters';
    isValid = false;
  }

  return isValid;
}

// Show message (error or success)
function showMessage(message, isError = true) {
  if (!formMessage) return;
  formMessage.textContent = message;
  formMessage.style.display = 'block';
  formMessage.className = isError ? 'form-message error' : 'form-message success';
  // Auto-hide after 4 seconds for non-critical errors
  if (!isError) {
    setTimeout(() => {
      if (formMessage) formMessage.style.display = 'none';
    }, 4000);
  }
}

// Handle form submission via AJAX (matching backend endpoint)
async function handleLoginSubmit(e) {
  e.preventDefault();

  if (!validateForm()) return;

  setLoading(true);

  // Prepare data
  const rawPhone = phoneInput.value.trim();
  const formattedPhone = formatPhoneForAPI(rawPhone);
  const password = passwordInput.value;
  const remember = rememberCheckbox.checked;

  // Simulated AJAX request to /backend/auth/login.php
  // For production, replace with actual fetch.
  try {
    // Simulate network delay (remove in production or keep for realism)
    await new Promise(resolve => setTimeout(resolve, 1200));

    // Mock API response structure as per requirement
    // In a real scenario, you would send: { phone: formattedPhone, password, remember }
    const mockResponse = {
      status: "success",
      message: "Login successful",
      redirect: "dashboard.html"
    };

    // For demo purposes, any valid credentials with password 'password123' will succeed
    // Otherwise we simulate a generic error (just for demonstration)
    // But to match real flow, we mimic backend validation.
    // Since no backend, we always return success but with realistic condition.
    if (password === 'password123' || password === 'demo') {
      mockResponse.status = "success";
      mockResponse.message = "Login successful";
    } else {
      // For realistic feedback, if password is not 'password123' show error
      // This provides a testing experience: use any phone + password = password123
      mockResponse.status = "error";
      mockResponse.message = "Invalid phone number or password";
    }

    // Simulate JSON response
    const data = mockResponse;

    if (data.status === 'success') {
      showMessage(data.message, false);
      // Store session flag (demo)
      if (remember) {
        localStorage.setItem('phame_remember', 'true');
        sessionStorage.setItem('phame_user', formattedPhone);
      } else {
        sessionStorage.setItem('phame_user', formattedPhone);
      }
      // Redirect after slight delay
      setTimeout(() => {
        window.location.href = data.redirect || 'dashboard.html';
      }, 1000);
    } else {
      showMessage(data.message || 'Login failed. Check your credentials.');
      setLoading(false);
    }
  } catch (error) {
    console.error('Login error:', error);
    showMessage('Network error. Please try again.');
    setLoading(false);
  } finally {
    // only disable loading if not redirected
    if (!(formMessage?.style.display === 'block' && formMessage?.innerText.includes('success'))) {
      // already handled, but we need to ensure loading stops on error
      if (formMessage?.innerText.includes('Invalid')) setLoading(false);
    }
  }
}

// Password Toggle Visibility
function togglePasswordVisibility() {
  if (!passwordInput || !togglePasswordBtn) return;
  const type = passwordInput.type === 'password' ? 'text' : 'password';
  passwordInput.type = type;
  const icon = togglePasswordBtn.querySelector('i');
  if (icon) {
    icon.classList.toggle('fa-eye');
    icon.classList.toggle('fa-eye-slash');
  }
}

// Demo Forgot Password Modal
function openForgotModal() {
  if (modal) modal.style.display = 'flex';
}

function closeForgotModal() {
  if (modal) modal.style.display = 'none';
}

// Remember Me: Load saved phone number if exists
function loadRememberedUser() {
  const remembered = localStorage.getItem('phame_remember');
  const savedUser = sessionStorage.getItem('phame_user');
  if (remembered && savedUser && phoneInput) {
    // Remove +233 prefix for display purposes
    let displayPhone = savedUser.replace('+233', '');
    if (displayPhone.startsWith('233')) displayPhone = displayPhone.substring(3);
    if (!displayPhone.startsWith('0') && displayPhone.length === 9) displayPhone = '0' + displayPhone;
    phoneInput.value = displayPhone;
    if (rememberCheckbox) rememberCheckbox.checked = true;
  }
}

// Register link handler (demo navigation)
function handleRegister() {
  alert('Register page coming soon. This is a demo flow.');
}

// Home return handler
function handleHomeReturn(e) {
  e.preventDefault();
  window.location.href = '/';
}

// Event listeners
if (form) {
  form.addEventListener('submit', handleLoginSubmit);
}

if (togglePasswordBtn) {
  togglePasswordBtn.addEventListener('click', togglePasswordVisibility);
}

if (forgotLink) {
  forgotLink.addEventListener('click', (e) => {
    e.preventDefault();
    openForgotModal();
  });
}

if (registerLink) {
  registerLink.addEventListener('click', (e) => {
    e.preventDefault();
    handleRegister();
  });
}

if (homeLink) {
  homeLink.addEventListener('click', handleHomeReturn);
}

// Modal close events
if (closeModalBtn) closeModalBtn.addEventListener('click', closeForgotModal);
if (modalCloseBtn) modalCloseBtn.addEventListener('click', closeForgotModal);
window.addEventListener('click', (e) => {
  if (e.target === modal) closeForgotModal();
});

// Load remembered user on page load
document.addEventListener('DOMContentLoaded', () => {
  loadRememberedUser();
  // Additional: Clear any leftover loading states
  setLoading(false);
});

// Input focus animations: add visual feedback
const inputs = document.querySelectorAll('input');
inputs.forEach(input => {
  input.addEventListener('focus', () => {
    input.parentElement?.parentElement?.classList.add('focused');
  });
  input.addEventListener('blur', () => {
    input.parentElement?.parentElement?.classList.remove('focused');
  });
});

// For demo experience, prefill a test credential (optional)
// Uncomment for easier testing: 
// if (phoneInput && passwordInput) {
//   phoneInput.value = '501234567';
//   passwordInput.value = 'password123';
// }