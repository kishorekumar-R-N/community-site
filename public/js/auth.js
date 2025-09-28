class AuthenticationManager {
    constructor() {
        this.currentUser = null;
        this.initializeElements();
        this.initializeEventListeners();
        this.initializeValidation();
    }

    initializeElements() {
        // Screen elements
        this.authScreen = document.getElementById('authScreen');
        this.loginForm = document.getElementById('loginForm');
        this.signupForm = document.getElementById('signupForm');

        // Form elements
        this.loginFormElement = document.getElementById('loginFormElement');
        this.signupFormElement = document.getElementById('signupFormElement');

        // Login inputs
        this.loginUsername = document.getElementById('loginUsername');
        this.loginEmail = document.getElementById('loginEmail');

        // Signup inputs
        this.signupUsername = document.getElementById('signupUsername');
        this.signupEmail = document.getElementById('signupEmail');
        this.signupDisplayName = document.getElementById('signupDisplayName');
        this.agreeTerms = document.getElementById('agreeTerms');

        // Switch buttons
        this.showSignupBtn = document.getElementById('showSignup');
        this.showLoginBtn = document.getElementById('showLogin');

        // Error elements
        this.loginUsernameError = document.getElementById('loginUsernameError');
        this.loginEmailError = document.getElementById('loginEmailError');
        this.signupUsernameError = document.getElementById('signupUsernameError');
        this.signupEmailError = document.getElementById('signupEmailError');
    }

    initializeEventListeners() {
        // Form submissions
        this.loginFormElement.addEventListener('submit', (e) => this.handleLogin(e));
        this.signupFormElement.addEventListener('submit', (e) => this.handleSignup(e));

        // Switch between forms
        this.showSignupBtn.addEventListener('click', () => this.showSignupForm());
        this.showLoginBtn.addEventListener('click', () => this.showLoginForm());

        // Real-time validation
        this.signupUsername.addEventListener('blur', () => this.validateUsername());
        this.signupEmail.addEventListener('blur', () => this.validateEmail());
        this.loginUsername.addEventListener('input', () => this.clearError('loginUsernameError'));
        this.loginEmail.addEventListener('input', () => this.clearError('loginEmailError'));
    }

    initializeValidation() {
        // Username validation regex
        this.usernameRegex = /^[a-zA-Z0-9_]{3,20}$/;
        this.emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        // Debounce timers
        this.usernameTimeout = null;
        this.emailTimeout = null;
    }

    showLoginForm() {
        this.loginForm.classList.add('active');
        this.signupForm.classList.remove('active');
        this.clearAllErrors();
    }

    showSignupForm() {
        this.signupForm.classList.add('active');
        this.loginForm.classList.remove('active');
        this.clearAllErrors();
    }

    clearAllErrors() {
        const errorElements = document.querySelectorAll('.input-error');
        errorElements.forEach(element => {
            element.textContent = '';
        });

        const inputs = document.querySelectorAll('.input-group input');
        inputs.forEach(input => {
            input.classList.remove('error');
        });
    }

    clearError(errorElementId) {
        const errorElement = document.getElementById(errorElementId);
        if (errorElement) {
            errorElement.textContent = '';
        }
        
        const input = errorElement?.parentElement?.querySelector('input');
        if (input) {
            input.classList.remove('error');
        }
    }

    setError(input, errorElement, message) {
        if (input) {
            input.classList.add('error');
        }
        if (errorElement) {
            errorElement.textContent = message;
        }
    }

    async validateUsername() {
        const username = this.signupUsername.value.trim();
        
        if (!username) {
            this.setError(this.signupUsername, this.signupUsernameError, 'Username is required');
            return false;
        }

        if (!this.usernameRegex.test(username)) {
            this.setError(this.signupUsername, this.signupUsernameError, 
                'Username must be 3-20 characters, letters, numbers, and underscores only');
            return false;
        }

        // Debounced availability check
        clearTimeout(this.usernameTimeout);
        this.usernameTimeout = setTimeout(async () => {
            try {
                const response = await fetch(`/api/auth/check-username/${username}`);
                const data = await response.json();
                
                if (!data.available) {
                    this.setError(this.signupUsername, this.signupUsernameError, data.message);
                } else {
                    this.clearError('signupUsernameError');
                }
            } catch (error) {
                console.error('Username validation error:', error);
            }
        }, 500);

        return true;
    }

    async validateEmail() {
        const email = this.signupEmail.value.trim();
        
        if (!email) {
            this.setError(this.signupEmail, this.signupEmailError, 'Email is required');
            return false;
        }

        if (!this.emailRegex.test(email)) {
            this.setError(this.signupEmail, this.signupEmailError, 'Please enter a valid email address');
            return false;
        }

        // Debounced availability check
        clearTimeout(this.emailTimeout);
        this.emailTimeout = setTimeout(async () => {
            try {
                const response = await fetch(`/api/auth/check-email/${email}`);
                const data = await response.json();
                
                if (!data.available) {
                    this.setError(this.signupEmail, this.signupEmailError, data.message);
                } else {
                    this.clearError('signupEmailError');
                }
            } catch (error) {
                console.error('Email validation error:', error);
            }
        }, 500);

        return true;
    }

    async handleLogin(e) {
        e.preventDefault();
        this.clearAllErrors();

        const username = this.loginUsername.value.trim();
        const email = this.loginEmail.value.trim();

        // Validation
        if (!username && !email) {
            this.setError(this.loginUsername, this.loginUsernameError, 'Username is required');
            this.setError(this.loginEmail, this.loginEmailError, 'Or email is required');
            return;
        }

        if (email && !this.emailRegex.test(email)) {
            this.setError(this.loginEmail, this.loginEmailError, 'Please enter a valid email address');
            return;
        }

        this.showLoading();

        try {
            const response = await fetch('/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, email })
            });

            const data = await response.json();

            if (data.success) {
                this.currentUser = data.user;
                this.onLoginSuccess(data.user);
                this.showToast(data.message, 'success');
            } else {
                this.handleAuthError(data);
            }
        } catch (error) {
            console.error('Login error:', error);
            this.showToast('Connection error. Please try again.', 'error');
        } finally {
            this.hideLoading();
        }
    }

    async handleSignup(e) {
        e.preventDefault();
        this.clearAllErrors();

        const username = this.signupUsername.value.trim();
        const email = this.signupEmail.value.trim();
        const displayName = this.signupDisplayName.value.trim() || username;

        // Validation
        let isValid = true;

        if (!username) {
            this.setError(this.signupUsername, this.signupUsernameError, 'Username is required');
            isValid = false;
        } else if (!this.usernameRegex.test(username)) {
            this.setError(this.signupUsername, this.signupUsernameError, 
                'Username must be 3-20 characters, letters, numbers, and underscores only');
            isValid = false;
        }

        if (!email) {
            this.setError(this.signupEmail, this.signupEmailError, 'Email is required');
            isValid = false;
        } else if (!this.emailRegex.test(email)) {
            this.setError(this.signupEmail, this.signupEmailError, 'Please enter a valid email address');
            isValid = false;
        }

        if (!this.agreeTerms.checked) {
            this.showToast('Please agree to the Terms of Service', 'error');
            isValid = false;
        }

        if (!isValid) return;

        this.showLoading();

        try {
            const response = await fetch('/api/auth/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, email, displayName })
            });

            const data = await response.json();

            if (data.success) {
                this.currentUser = data.user;
                this.onLoginSuccess(data.user);
                this.showToast(data.message, 'success');
            } else {
                this.handleAuthError(data);
            }
        } catch (error) {
            console.error('Registration error:', error);
            this.showToast('Connection error. Please try again.', 'error');
        } finally {
            this.hideLoading();
        }
    }

    handleAuthError(data) {
        if (data.errors) {
            // Display field-specific errors
            if (data.errors.username) {
                const isLogin = this.loginForm.classList.contains('active');
                const usernameInput = isLogin ? this.loginUsername : this.signupUsername;
                const errorElement = isLogin ? this.loginUsernameError : this.signupUsernameError;
                this.setError(usernameInput, errorElement, data.errors.username);
            }
            if (data.errors.email) {
                const isLogin = this.loginForm.classList.contains('active');
                const emailInput = isLogin ? this.loginEmail : this.signupEmail;
                const errorElement = isLogin ? this.loginEmailError : this.signupEmailError;
                this.setError(emailInput, errorElement, data.errors.email);
            }
            if (data.errors.general) {
                this.showToast(data.errors.general, 'error');
            }
        } else {
            this.showToast(data.message || 'Authentication failed', 'error');
        }
    }

    onLoginSuccess(user) {
        // This method will be called by the main app when authentication is successful
        // The main app should implement this callback
        if (window.app && window.app.onAuthSuccess) {
            window.app.onAuthSuccess(user);
        }
    }

    async logout() {
        try {
            if (this.currentUser) {
                await fetch('/api/auth/logout', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ userId: this.currentUser.id })
                });
            }
            
            this.currentUser = null;
            this.authScreen.style.display = 'flex';
            this.showLoginForm();
            this.clearAllForms();
            
            if (window.app && window.app.onLogout) {
                window.app.onLogout();
            }
        } catch (error) {
            console.error('Logout error:', error);
        }
    }

    clearAllForms() {
        this.loginFormElement.reset();
        this.signupFormElement.reset();
        this.clearAllErrors();
    }

    showLoading() {
        const loadingOverlay = document.getElementById('loadingOverlay');
        if (loadingOverlay) {
            loadingOverlay.style.display = 'flex';
        }
    }

    hideLoading() {
        const loadingOverlay = document.getElementById('loadingOverlay');
        if (loadingOverlay) {
            loadingOverlay.style.display = 'none';
        }
    }

    showToast(message, type = 'info') {
        // Create toast element
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        toast.innerHTML = `
            <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'}"></i>
            <span>${message}</span>
        `;

        const container = document.getElementById('toastContainer');
        if (container) {
            container.appendChild(toast);

            // Animate in
            setTimeout(() => toast.classList.add('show'), 100);

            // Remove after delay
            setTimeout(() => {
                toast.classList.remove('show');
                setTimeout(() => container.removeChild(toast), 300);
            }, 4000);
        }
    }
}

// Initialize authentication when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.authManager = new AuthenticationManager();
});