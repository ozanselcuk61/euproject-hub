/* ====================================
   EUProject Hub — Main Application
   ==================================== */

var appInitialized = false;

// ---- App Initialization ----
document.addEventListener('DOMContentLoaded', function() {
    initFirebase();
    setupAuthListener();
});

window.addEventListener('hashchange', function() {
    if (window.location.hash.startsWith('#page-')) {
        var page = window.location.hash.replace('#page-', '');
        navigateTo(page);
    } else if (!AppState.currentUser && (window.location.hash === '#register' || window.location.hash === '#login')) {
        showAuth(window.location.hash === '#register' ? 'register' : 'login');
    }
});

// ---- Auth UI ----
function showAuth(mode) {
    document.getElementById('authPage').classList.remove('hidden');
    document.getElementById('appLayout').classList.add('hidden');
    var errorEl = document.getElementById('authError');
    if (errorEl) { errorEl.style.display = 'none'; errorEl.textContent = ''; }

    if (mode === 'register') {
        document.getElementById('loginForm').classList.add('hidden');
        document.getElementById('registerForm').classList.remove('hidden');
        document.getElementById('authTitle').textContent = 'Start Your Free Trial';
        document.getElementById('authSubtitle').textContent = '30 days free. No credit card required.';
        document.getElementById('authToggleText').textContent = 'Already have an account? ';
        document.getElementById('authToggle').textContent = 'Log in';
    } else {
        document.getElementById('loginForm').classList.remove('hidden');
        document.getElementById('registerForm').classList.add('hidden');
        document.getElementById('authTitle').textContent = 'Welcome Back';
        document.getElementById('authSubtitle').textContent = 'Log in to manage your EU projects';
        document.getElementById('authToggleText').textContent = "Don't have an account? ";
        document.getElementById('authToggle').textContent = 'Sign up free';
    }

    document.getElementById('authToggle').onclick = function(e) {
        e.preventDefault();
        showAuth(mode === 'login' ? 'register' : 'login');
    };

    // Login form handler
    document.getElementById('loginForm').onsubmit = function(e) {
        e.preventDefault();
        var form = e.target;
        var email = form.querySelector('input[type="email"]').value;
        var password = form.querySelector('input[type="password"]').value;

        if (!email || !password) {
            showAuthError('Please fill in all fields.');
            return;
        }

        form.classList.add('auth-loading');
        loginWithEmail(email, password).then(function(result) {
            form.classList.remove('auth-loading');
            if (!result.success) {
                showAuthError(result.error);
            } else {
                showToast('Welcome back!', 'success');
            }
        });
    };

    // Register form handler
    document.getElementById('registerForm').onsubmit = function(e) {
        e.preventDefault();
        var form = e.target;
        var inputs = form.querySelectorAll('.form-input');
        var firstName = inputs[0].value;
        var lastName = inputs[1].value;
        var email = inputs[2].value;
        var organization = inputs[3].value;
        var password = inputs[4].value;

        if (!firstName || !lastName || !email || !password) {
            showAuthError('Please fill in all required fields.');
            return;
        }

        if (password.length < 6) {
            showAuthError('Password must be at least 6 characters.');
            return;
        }

        form.classList.add('auth-loading');
        registerWithEmail(email, password, firstName, lastName, organization).then(function(result) {
            form.classList.remove('auth-loading');
            if (!result.success) {
                showAuthError(result.error);
            } else {
                showToast('Account created! Welcome to EUProject Hub.', 'success');
            }
        });
    };
}

// Google login handler
function handleGoogleLogin() {
    var btn = document.getElementById('googleSignIn');
    btn.classList.add('auth-loading');
    loginWithGoogle().then(function(result) {
        btn.classList.remove('auth-loading');
        if (result && !result.success) {
            showAuthError(result.error);
        }
    }).catch(function(err) {
        btn.classList.remove('auth-loading');
        console.error('Google login error:', err);
    });
}

// ---- Show App ----
function showApp() {
    document.getElementById('authPage').classList.add('hidden');
    document.getElementById('appLayout').classList.remove('hidden');

    if (!appInitialized) {
        setupSidebar();
        setupProjectSelector();
        setupModal();
        setupGlobalSearch();
        initStripe();
        initEmailJS();
        initDarkMode();
        if (typeof updateSidebarLabels === 'function') updateSidebarLabels();
        appInitialized = true;
    }

    updateUserUI();
    handlePaymentSuccess();
    checkTrialStatus();
    checkPendingInvites();
    updateNotificationDot();
    setTimeout(function() { if (typeof checkDeadlineReminders === 'function') checkDeadlineReminders(); }, 2000);

    if (!window.location.hash.startsWith('#page-')) {
        window.location.hash = '#page-dashboard';
    }
    var page = window.location.hash.replace('#page-', '') || 'dashboard';
    navigateTo(page);
}

// ---- Global Search & Notifications ----
function setupGlobalSearch() {
    var input = document.getElementById('globalSearchInput');
    if (!input) return;
    input.addEventListener('keydown', function(e) {
        if (e.key === 'Enter') {
            e.preventDefault();
            runGlobalSearch(input.value.trim());
        }
    });
}

function runGlobalSearch(query) {
    if (!query) return;
    var q = query.toLowerCase();
    var matches = [];

    Object.values(Projects).forEach(function(p) {
        if (p.status === 'archived') return;
        if ((p.name || '').toLowerCase().indexOf(q) >= 0 || (p.programme || '').toLowerCase().indexOf(q) >= 0) {
            matches.push({ type: 'Project', title: p.name, sub: p.programme || '', pid: p.id, page: 'overview' });
        }
        (Partners[p.id] || []).forEach(function(pr) {
            if ((pr.name || '').toLowerCase().indexOf(q) >= 0 || (pr.country || '').toLowerCase().indexOf(q) >= 0 || (pr.contact || '').toLowerCase().indexOf(q) >= 0) {
                matches.push({ type: 'Partner', title: pr.name, sub: p.name + (pr.country ? ' · ' + pr.country : ''), pid: p.id, page: 'partners' });
            }
        });
        (WorkPackages[p.id] || []).forEach(function(wp) {
            if ((wp.title || '').toLowerCase().indexOf(q) >= 0 || (wp.number || '').toLowerCase().indexOf(q) >= 0) {
                matches.push({ type: 'Work Package', title: (wp.number ? wp.number + ': ' : '') + wp.title, sub: p.name, pid: p.id, page: 'workpackages' });
            }
        });
        (Tasks[p.id] || []).forEach(function(t) {
            if ((t.title || '').toLowerCase().indexOf(q) >= 0 || (t.assignee || '').toLowerCase().indexOf(q) >= 0) {
                matches.push({ type: 'Task', title: t.title, sub: p.name + (t.wp ? ' · ' + t.wp : ''), pid: p.id, page: 'tasks' });
            }
        });
    });

    var body = matches.length > 0
        ? matches.slice(0, 20).map(function(m) {
            return '<div style="display:flex;justify-content:space-between;align-items:center;padding:10px 12px;border-bottom:1px solid var(--gray-100);cursor:pointer" ' +
                'onclick="AppState.currentProjectId=\'' + escapeJs(m.pid) + '\';updateProjectSelector();closeModal();navigateTo(\'' + escapeJs(m.page) + '\')">' +
                '<div><div style="font-size:14px;font-weight:600">' + escapeHtml(m.title) + '</div>' +
                '<div style="font-size:11px;color:var(--gray-400)">' + escapeHtml(m.sub) + '</div></div>' +
                '<span class="status-badge status-pending">' + escapeHtml(m.type) + '</span></div>';
        }).join('')
        : '<div class="empty-state" style="padding:30px"><i class="fas fa-search"></i><p>No results found for "' + escapeHtml(query) + '"</p></div>';

    openModal('Search: ' + query, body, '<button class="btn btn-secondary" onclick="closeModal()">Close</button>');
}

function updateNotificationDot() {
    var dot = document.getElementById('notificationDot');
    if (!dot) return;
    var hasAlerts = false;
    var now = new Date();
    Object.values(Projects).forEach(function(p) {
        if (p.status === 'archived') return;
        (Tasks[p.id] || []).forEach(function(t) {
            if (t.status === 'completed' || !t.due) return;
            var daysLeft = Math.ceil((new Date(t.due) - now) / (1000 * 60 * 60 * 24));
            if (daysLeft <= 7) hasAlerts = true;
        });
    });
    dot.classList.toggle('hidden', !hasAlerts);
}

function openNotificationsModal() {
    var now = new Date();
    var warnings = [];
    Object.values(Projects).forEach(function(p) {
        if (p.status === 'archived') return;
        (Tasks[p.id] || []).forEach(function(t) {
            if (t.status === 'completed' || !t.due) return;
            var daysLeft = Math.ceil((new Date(t.due) - now) / (1000 * 60 * 60 * 24));
            if (daysLeft <= 7) {
                warnings.push({ task: t.title, project: p.name, pid: p.id, days: daysLeft });
            }
        });
    });
    warnings.sort(function(a, b) { return a.days - b.days; });

    var body = warnings.length > 0
        ? warnings.map(function(w) {
            var label = w.days < 0 ? Math.abs(w.days) + 'd overdue' : w.days === 0 ? 'Due today' : w.days + 'd left';
            var color = w.days < 0 ? 'var(--danger)' : w.days <= 3 ? 'var(--warning)' : 'var(--primary)';
            return '<div style="display:flex;justify-content:space-between;align-items:center;padding:10px 0;border-bottom:1px solid var(--gray-100);cursor:pointer" ' +
                'onclick="AppState.currentProjectId=\'' + escapeJs(w.pid) + '\';updateProjectSelector();closeModal();navigateTo(\'tasks\')">' +
                '<div><div style="font-size:13px;font-weight:600">' + escapeHtml(w.task) + '</div>' +
                '<div style="font-size:11px;color:var(--gray-400)">' + escapeHtml(w.project) + '</div></div>' +
                '<span style="font-size:11px;font-weight:700;color:' + color + '">' + label + '</span></div>';
        }).join('')
        : '<div class="empty-state" style="padding:30px"><i class="fas fa-bell-slash"></i><p>No upcoming deadlines in the next 7 days.</p></div>';

    openModal('Notifications & Deadlines', body, '<button class="btn btn-primary" onclick="closeModal()">Close</button>');
}

// ---- Sidebar ----
function setupSidebar() {
    document.querySelectorAll('.sidebar-link').forEach(function(link) {
        link.addEventListener('click', function() {
            var page = link.dataset.page;
            navigateTo(page);
        });
    });
    document.getElementById('sidebarToggle').addEventListener('click', function() {
        document.getElementById('sidebar').classList.toggle('open');
        var overlay = document.getElementById('sidebarOverlay');
        if (overlay) overlay.classList.toggle('active');
    });
    document.getElementById('sidebarClose').addEventListener('click', closeSidebar);
    var overlay = document.getElementById('sidebarOverlay');
    if (overlay) overlay.addEventListener('click', closeSidebar);
}

function closeSidebar() {
    document.getElementById('sidebar').classList.remove('open');
    var overlay = document.getElementById('sidebarOverlay');
    if (overlay) overlay.classList.remove('active');
}

function setupProjectSelector() {
    document.getElementById('projectSelector').addEventListener('change', function(e) {
        AppState.currentProjectId = e.target.value;
        navigateTo(AppState.currentPage);
    });
}

// ---- Modal ----
function setupModal() {
    document.getElementById('modalClose').addEventListener('click', closeModal);
    document.getElementById('modalOverlay').addEventListener('click', function(e) {
        if (e.target === document.getElementById('modalOverlay')) closeModal();
    });
}

function openModal(title, bodyHtml, footerHtml, isLarge) {
    document.getElementById('modalTitle').textContent = title;
    document.getElementById('modalBody').innerHTML = bodyHtml;
    document.getElementById('modalFooter').innerHTML = footerHtml || '';
    var mc = document.getElementById('modalContainer');
    if (isLarge) mc.classList.add('modal-lg'); else mc.classList.remove('modal-lg');
    document.getElementById('modalOverlay').classList.add('active');
}

function closeModal() {
    document.getElementById('modalOverlay').classList.remove('active');
}

// ---- Navigation ----
function navigateTo(page) {
    AppState.currentPage = page;
    document.querySelectorAll('.sidebar-link').forEach(function(l) { l.classList.remove('active'); });
    var activeLink = document.querySelector('.sidebar-link[data-page="' + page + '"]');
    if (activeLink) activeLink.classList.add('active');

    var breadcrumb = document.getElementById('breadcrumb');
    var project = getCurrentProject();
    var pageNames = {
        dashboard: 'Dashboard', projects: 'My Projects', overview: 'Project Overview',
        partners: 'Partners', workpackages: 'Work Packages', tasks: 'Tasks',
        documents: 'Documents', budget: 'Budget & Finance', dissemination: 'Dissemination',
        meetings: 'Meetings & TPMs', 'ai-report': 'AI Report Generator', settings: 'Settings'
    };
    var pageName = pageNames[page] || page;

    if (['dashboard', 'projects', 'settings'].includes(page)) {
        breadcrumb.innerHTML = '<a href="#" data-page="dashboard">Home</a><i class="fas fa-chevron-right" style="font-size:10px"></i><span class="current">' + escapeHtml(pageName) + '</span>';
    } else {
        breadcrumb.innerHTML = '<a href="#" data-page="dashboard">Home</a><i class="fas fa-chevron-right" style="font-size:10px"></i><a href="#" data-page="overview">' + escapeHtml(project.name) + '</a><i class="fas fa-chevron-right" style="font-size:10px"></i><span class="current">' + escapeHtml(pageName) + '</span>';
    }
    breadcrumb.querySelectorAll('a').forEach(function(a) {
        a.addEventListener('click', function(e) { e.preventDefault(); navigateTo(a.dataset.page); });
    });

    var content = document.getElementById('pageContent');
    var renderers = {
        dashboard: renderDashboard, projects: renderProjects, overview: renderOverview,
        partners: renderPartners, workpackages: renderWorkPackages, tasks: renderTasks,
        documents: renderDocuments, budget: renderBudget, dissemination: renderDissemination,
        meetings: renderMeetings, 'ai-report': renderAIReport, settings: renderSettings
    };
    var renderer = renderers[page];
    if (renderer) renderer(content);
    else content.innerHTML = '<div class="empty-state"><i class="fas fa-construction"></i><h3>Coming Soon</h3><p>This page is under development.</p></div>';

    closeSidebar();
    if (typeof updateSidebarBadges === 'function') updateSidebarBadges();
    updateNotificationDot();
}
