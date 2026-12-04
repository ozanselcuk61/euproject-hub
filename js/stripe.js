/* ====================================
   EUProject Hub — Stripe Payment Integration
   ==================================== */

var STRIPE_PUBLISHABLE_KEY = 'pk_live_51TS4PP5lr58PCaKEzTUzlyhsliOFKoR9bAz2TQvqaoB3bExtasVTrAmNkUaH3YAT0rdY8fibbSyOONxh4wKbNZjX00xvlNDM1r';
// Configure distinct Stripe Price IDs per tier in your Stripe Dashboard
var STRIPE_PRICE_IDS = {
    standard: 'price_1TS4jk5lr58PCaKEKvt9wVDE', // TODO: replace with Standard (€5/mo) Stripe Price ID
    plus: 'price_1TS4jk5lr58PCaKEKvt9wVDE',     // Plus (€15/mo) Stripe Price ID
    premium: 'price_1TS4jk5lr58PCaKEKvt9wVDE'   // TODO: replace with Premium (€30/mo) Stripe Price ID
};
var STRIPE_PRICE_ID = STRIPE_PRICE_IDS.plus;
var stripe = null;

function initStripe() {
    if (typeof Stripe !== 'undefined') {
        stripe = Stripe(STRIPE_PUBLISHABLE_KEY);
    }
}

// Check if user has any paid plan
function hasPaidPlan(user) {
    return !!(user && (user.plan === 'standard' || user.plan === 'plus' || user.plan === 'premium'));
}

// Check if user can perform premium actions
function canUsePremiumFeature() {
    var user = AppState.currentUser;
    if (!user) return false;
    if (hasPaidPlan(user)) return true;
    if (user.projectAccess && AppState.currentProjectId) {
        if (user.projectAccess.indexOf(AppState.currentProjectId) >= 0) return true;
    }
    if (!user.trialEnd) return true;
    return new Date() <= new Date(user.trialEnd);
}

// Check if user can create NEW projects
function canCreateProject() {
    var user = AppState.currentUser;
    if (!user) return false;
    if (hasPaidPlan(user)) return true;
    if (!user.trialEnd) return true;
    return new Date() <= new Date(user.trialEnd);
}

// Check project limits per plan
function canCreateMoreProjects() {
    var user = AppState.currentUser;
    if (!user) return false;
    var ownedCount = Object.values(Projects).filter(function(p) { return p.ownerId === user.id && p.status !== 'archived'; }).length;
    if (user.plan === 'standard' && ownedCount >= 1) return false;
    if (user.plan === 'plus' && ownedCount >= 5) return false;
    if (user.plan === 'premium') return true;
    // Trial users
    if (!user.trialEnd || new Date() <= new Date(user.trialEnd)) return true;
    return false;
}

// Guard function - call before any add/edit/delete action
function requirePremium(actionName) {
    if (canUsePremiumFeature()) return true;
    showUpgradeModal(actionName);
    return false;
}

// Guard for project creation - stricter than requirePremium
function requirePremiumForProjectCreation() {
    if (canCreateProject()) return true;
    openModal('Subscription Required',
        '<div style="text-align:center;padding:20px 0">' +
        '<div style="width:64px;height:64px;border-radius:50%;background:var(--primary-50);display:flex;align-items:center;justify-content:center;margin:0 auto 16px"><i class="fas fa-lock" style="font-size:28px;color:var(--primary)"></i></div>' +
        '<h3 style="font-size:20px;margin-bottom:8px">Create Your Own Projects</h3>' +
        '<p style="color:var(--gray-500);margin-bottom:16px">You can access projects you\'ve been invited to for free.<br>To create your own projects, choose a plan.</p>' +
        '<div style="font-size:24px;font-weight:800;color:var(--primary);margin-bottom:20px">From €5<span style="font-size:14px;font-weight:500;color:var(--gray-500)">/month</span></div></div>',
        '<button class="btn btn-secondary" onclick="closeModal()">Maybe Later</button>' +
        '<button class="btn btn-primary btn-lg" onclick="closeModal();showUpgradeModal(\'create projects\')"><i class="fas fa-credit-card"></i> Choose a Plan</button>');
    return false;
}

function showUpgradeModal(actionName) {
    var safeAction = typeof escapeHtml === 'function' ? escapeHtml(actionName || 'use this feature') : (actionName || 'use this feature');
    openModal('Choose a Plan',
        '<div style="text-align:center;padding:10px 0 20px">' +
        '<div style="width:64px;height:64px;border-radius:50%;background:var(--warning-light);display:flex;align-items:center;justify-content:center;margin:0 auto 16px"><i class="fas fa-crown" style="font-size:28px;color:var(--warning)"></i></div>' +
        '<h3 style="font-size:20px;margin-bottom:8px">Upgrade to Continue</h3>' +
        '<p style="color:var(--gray-500);margin-bottom:20px">To ' + safeAction + ', choose a plan. <strong>First month free!</strong></p></div>' +
        '<div style="display:flex;flex-direction:column;gap:10px">' +
        '<div style="border:2px solid var(--gray-200);border-radius:var(--radius);padding:14px;cursor:pointer;display:flex;justify-content:space-between;align-items:center" onclick="closeModal();startCheckout(\'standard\')" onmouseover="this.style.borderColor=\'var(--primary)\'" onmouseout="this.style.borderColor=\'var(--gray-200)\'">' +
        '<div><strong>Standard</strong><div style="font-size:12px;color:var(--gray-500)">1 project · Unlimited members · 5 GB</div></div><span style="font-weight:800;color:var(--primary);font-size:18px">€5<span style="font-size:12px;font-weight:500">/mo</span></span></div>' +
        '<div style="border:2px solid var(--primary);border-radius:var(--radius);padding:14px;cursor:pointer;background:var(--primary-50);display:flex;justify-content:space-between;align-items:center" onclick="closeModal();startCheckout(\'plus\')">' +
        '<div><strong>Plus</strong> <span style="background:var(--primary);color:#fff;padding:1px 6px;border-radius:50px;font-size:10px">POPULAR</span><div style="font-size:12px;color:var(--gray-500)">5 projects · Unlimited members · 10 GB</div></div><span style="font-weight:800;color:var(--primary);font-size:18px">€15<span style="font-size:12px;font-weight:500">/mo</span></span></div>' +
        '<div style="border:2px solid var(--gray-200);border-radius:var(--radius);padding:14px;cursor:pointer;display:flex;justify-content:space-between;align-items:center" onclick="closeModal();startCheckout(\'premium\')" onmouseover="this.style.borderColor=\'var(--primary)\'" onmouseout="this.style.borderColor=\'var(--gray-200)\'">' +
        '<div><strong>Premium</strong><div style="font-size:12px;color:var(--gray-500)">Unlimited projects · Unlimited members · 20 GB</div></div><span style="font-weight:800;color:var(--primary);font-size:18px">€30<span style="font-size:12px;font-weight:500">/mo</span></span></div></div>',
        '<button class="btn btn-secondary" onclick="closeModal()">Maybe Later</button>');
}

// Check if user's trial has expired
function isTrialExpired() {
    var user = AppState.currentUser;
    if (!user) return false;
    if (hasPaidPlan(user)) return false;
    if (!user.trialEnd) return false;
    return new Date() > new Date(user.trialEnd);
}

// Get days remaining in trial
function getTrialDaysRemaining() {
    var user = AppState.currentUser;
    if (!user) return 0;
    if (hasPaidPlan(user)) return -1; // paid plan, no trial
    if (!user.trialEnd) return 0;
    var remaining = Math.ceil((new Date(user.trialEnd) - new Date()) / (1000 * 60 * 60 * 24));
    return Math.max(0, remaining);
}

// Redirect to Stripe Checkout
function startCheckout(planType) {
    if (!stripe) {
        showToast('Payment system loading, please try again.', 'error');
        return;
    }

    var user = AppState.currentUser;
    if (!user) {
        showToast('Please log in first.', 'error');
        return;
    }

    var selectedPlan = STRIPE_PRICE_IDS[planType] ? planType : 'plus';
    var selectedPriceId = STRIPE_PRICE_IDS[selectedPlan];

    // Create checkout session via Cloud Function
    var checkoutUrl = 'https://us-central1-euproject-hub.cloudfunctions.net/createCheckoutSession';

    fetch(checkoutUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            priceId: selectedPriceId,
            planType: selectedPlan,
            userId: user.id,
            email: user.email,
            successUrl: window.location.origin + window.location.pathname + '?payment=success&session_id={CHECKOUT_SESSION_ID}#page-settings',
            cancelUrl: window.location.origin + window.location.pathname + '#page-settings'
        })
    })
    .then(function(response) {
        if (!response.ok) throw new Error('Checkout endpoint returned ' + response.status);
        return response.json();
    })
    .then(function(data) {
        if (data.sessionId) {
            return stripe.redirectToCheckout({ sessionId: data.sessionId });
        } else if (data.url) {
            window.location.href = data.url;
        } else {
            showToast('Redirecting to payment...', 'info');
            openStripePaymentLink(selectedPriceId);
        }
    })
    .catch(function(error) {
        console.error('Checkout error:', error);
        openStripePaymentLink(selectedPriceId);
    });
}

// Fallback: Stripe Checkout in client-only mode
function openStripePaymentLink(priceId) {
    var user = AppState.currentUser;
    if (stripe) {
        stripe.redirectToCheckout({
            lineItems: [{ price: priceId || STRIPE_PRICE_ID, quantity: 1 }],
            mode: 'subscription',
            successUrl: window.location.origin + window.location.pathname + '?payment=success&session_id={CHECKOUT_SESSION_ID}#page-settings',
            cancelUrl: window.location.origin + window.location.pathname + '?payment=cancel#page-settings',
            customerEmail: user ? user.email : undefined
        }).then(function(result) {
            if (result.error) {
                showToast(result.error.message, 'error');
            }
        });
    }
}

// Handle return from Stripe Checkout — NEVER trust URL params to mutate plan directly
function handlePaymentSuccess() {
    var urlParams = new URLSearchParams(window.location.search);
    var paymentStatus = urlParams.get('payment');
    if (paymentStatus === 'success') {
        var user = AppState.currentUser;
        // Clean URL immediately
        window.history.replaceState({}, document.title, window.location.pathname + window.location.hash);

        if (user) {
            // Refresh authoritative plan status from Firestore (updated by Stripe webhook)
            getUserData(user.id).then(function(userData) {
                if (userData && hasPaidPlan(userData)) {
                    AppState.currentUser.plan = userData.plan;
                    var planNames = { standard: 'Standard', plus: 'Plus', premium: 'Premium' };
                    showToast('Welcome to ' + (planNames[userData.plan] || 'Pro') + '! All features unlocked.', 'success');
                    var banner = document.getElementById('trialBanner');
                    if (banner) banner.remove();
                    if (AppState.currentPage === 'settings') navigateTo('settings');
                } else {
                    showToast('Payment received! Your subscription will activate as soon as Stripe confirms it.', 'info');
                }
            });
        }
    } else if (paymentStatus === 'cancel') {
        window.history.replaceState({}, document.title, window.location.pathname + window.location.hash);
        showToast('Checkout cancelled.', 'info');
    }
}

// Check trial status and show warning if needed
function checkTrialStatus() {
    var user = AppState.currentUser;
    if (!user || hasPaidPlan(user)) {
        var existing = document.getElementById('trialBanner');
        if (existing) existing.remove();
        return;
    }

    var daysLeft = getTrialDaysRemaining();
    if (daysLeft === 0 && user.trialEnd) {
        showTrialExpiredBanner();
    } else if (daysLeft <= 7 && daysLeft > 0) {
        showTrialWarningBanner(daysLeft);
    }
}

function showTrialWarningBanner(daysLeft) {
    var existing = document.getElementById('trialBanner');
    if (existing) existing.remove();

    var banner = document.createElement('div');
    banner.id = 'trialBanner';
    banner.style.cssText = 'background:linear-gradient(90deg,#f59e0b,#f97316);color:#fff;padding:10px 24px;text-align:center;font-size:14px;font-weight:500;position:relative;z-index:60;';
    banner.innerHTML = '<i class="fas fa-clock"></i> Your free trial ends in <strong>' + daysLeft + ' days</strong>. ' +
        '<a href="#" onclick="showUpgradeModal(\'continue after your trial\');return false" style="color:#fff;text-decoration:underline;font-weight:700">Choose a Plan (from €5/mo)</a>' +
        ' <button onclick="this.parentElement.remove()" style="position:absolute;right:12px;top:50%;transform:translateY(-50%);background:none;border:none;color:#fff;cursor:pointer;font-size:16px">&times;</button>';

    var mainContent = document.querySelector('.main-content');
    if (mainContent) mainContent.insertBefore(banner, mainContent.firstChild);
}

function showTrialExpiredBanner() {
    var existing = document.getElementById('trialBanner');
    if (existing) existing.remove();

    var banner = document.createElement('div');
    banner.id = 'trialBanner';
    banner.style.cssText = 'background:linear-gradient(90deg,#ef4444,#dc2626);color:#fff;padding:14px 24px;text-align:center;font-size:14px;font-weight:500;position:relative;z-index:60;';
    banner.innerHTML = '<i class="fas fa-exclamation-triangle"></i> Your free trial has expired. ' +
        '<a href="#" onclick="showUpgradeModal(\'continue using all features\');return false" style="color:#fff;text-decoration:underline;font-weight:700">Choose a Plan (from €5/mo)</a>' +
        ' to continue using all features.';

    var mainContent = document.querySelector('.main-content');
    if (mainContent) mainContent.insertBefore(banner, mainContent.firstChild);
}

// Manage subscription (customer portal)
function openCustomerPortal() {
    var user = AppState.currentUser;
    if (!user) return;

    var portalUrl = 'https://us-central1-euproject-hub.cloudfunctions.net/createPortalSession';

    fetch(portalUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            userId: user.id,
            returnUrl: window.location.href
        })
    })
    .then(function(response) { return response.json(); })
    .then(function(data) {
        if (data.url) {
            window.location.href = data.url;
        }
    })
    .catch(function(error) {
        console.error('Portal error:', error);
        showToast('Could not open subscription manager.', 'error');
    });
}
