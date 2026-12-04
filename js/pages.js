/* ====================================
   EUProject Hub — Page Renderers Part 1
   Dashboard, Projects, Overview
   ==================================== */

// ---- DASHBOARD ----
function renderDashboard(container) {
    var allProjects = Object.values(Projects).filter(function(p) { return p.status !== 'archived'; });
    var projectCount = allProjects.length;

    if (projectCount === 0) {
        container.innerHTML = '<div class="page-header"><h1>Dashboard</h1></div>' +
            '<div class="empty-state"><i class="fas fa-rocket"></i><h3>Welcome to EUProject Hub!</h3><p>Create your first project to get started.</p>' +
            '<button class="btn btn-primary btn-lg" onclick="openNewProjectModal()"><i class="fas fa-plus"></i> Create Your First Project</button>' +
            '<button class="btn btn-secondary btn-lg" onclick="openTemplateModal()" style="margin-left:12px"><i class="fas fa-copy"></i> Use Template</button></div>';
        return;
    }

    // Aggregate stats across ALL projects
    var totalBudget = 0;
    var totalPartners = 0;
    var totalOpenTasks = 0;
    var totalAllTasks = 0;
    var totalWPs = 0;
    var overallProgress = 0;
    var wpCount = 0;

    allProjects.forEach(function(p) {
        totalBudget += (p.totalBudget || 0);
        totalPartners += (Partners[p.id] || []).length;
        var pTasks = Tasks[p.id] || [];
        totalAllTasks += pTasks.length;
        totalOpenTasks += pTasks.filter(function(t) { return t.status !== 'completed'; }).length;
        var pWPs = WorkPackages[p.id] || [];
        totalWPs += pWPs.length;
        pWPs.forEach(function(wp) { overallProgress += (wp.progress || 0); wpCount++; });
    });
    var avgProgress = wpCount > 0 ? Math.round(overallProgress / wpCount) : 0;

    container.innerHTML =
        '<div class="page-header"><h1>Dashboard</h1><div class="page-header-actions">' +
        '<button class="btn btn-primary" onclick="openNewProjectModal()"><i class="fas fa-plus"></i> New Project</button></div></div>' +

        // Global stats
        '<div class="stats-grid">' +
        '<div class="stat-card"><div class="stat-card-header"><span class="stat-card-label">Active Projects</span>' +
        '<div class="stat-card-icon" style="background:var(--primary-50);color:var(--primary)"><i class="fas fa-project-diagram"></i></div></div>' +
        '<div class="stat-card-value">' + projectCount + '</div></div>' +

        '<div class="stat-card"><div class="stat-card-header"><span class="stat-card-label">Overall Progress</span>' +
        '<div class="stat-card-icon" style="background:var(--success-light);color:var(--success)"><i class="fas fa-chart-line"></i></div></div>' +
        '<div class="stat-card-value">' + avgProgress + '%</div>' +
        '<div class="progress-bar mt-4"><div class="progress-fill" style="width:' + avgProgress + '%"></div></div></div>' +

        '<div class="stat-card"><div class="stat-card-header"><span class="stat-card-label">Open Tasks</span>' +
        '<div class="stat-card-icon" style="background:var(--warning-light);color:var(--warning)"><i class="fas fa-tasks"></i></div></div>' +
        '<div class="stat-card-value">' + totalOpenTasks + '</div>' +
        '<div class="stat-card-change">' + totalAllTasks + ' total across all projects</div></div>' +

        '<div class="stat-card"><div class="stat-card-header"><span class="stat-card-label">Total Budget</span>' +
        '<div class="stat-card-icon" style="background:var(--purple-light);color:var(--purple)"><i class="fas fa-euro-sign"></i></div></div>' +
        '<div class="stat-card-value">' + formatCurrency(totalBudget) + '</div>' +
        '<div class="stat-card-change">' + totalPartners + ' partners &middot; ' + totalWPs + ' work packages</div></div>' +
        '</div>' +

        // Project cards
        '<div class="card mb-6"><div class="card-header"><h2><i class="fas fa-folder-open"></i> My Projects</h2>' +
        '<button class="btn btn-sm btn-ghost" onclick="navigateTo(\'projects\')">View All</button></div>' +
        '<div class="card-body" style="padding:16px"><div class="wp-grid">' +
        allProjects.map(function(p) {
            var pWPs = WorkPackages[p.id] || [];
            var pPartners = Partners[p.id] || [];
            var pTasks = Tasks[p.id] || [];
            var pProgress = pWPs.length > 0 ? Math.round(pWPs.reduce(function(s, w) { return s + (w.progress || 0); }, 0) / pWPs.length) : 0;
            var pOpenTasks = pTasks.filter(function(t) { return t.status !== 'completed'; }).length;

            return '<div class="wp-card" onclick="AppState.currentProjectId=\'' + escapeJs(p.id) + '\';updateProjectSelector();navigateTo(\'overview\')" style="cursor:pointer">' +
                '<div class="wp-card-header"><span class="wp-number">' + escapeHtml(p.programme || 'EU Project') + '</span>' +
                '<span class="status-badge status-active">Active</span></div>' +
                '<h3>' + escapeHtml(p.name) + '</h3>' +
                '<div style="margin:12px 0"><div class="progress-label"><span>Progress</span><span>' + pProgress + '%</span></div>' +
                '<div class="progress-bar"><div class="progress-fill ' + (pProgress === 100 ? 'success' : '') + '" style="width:' + pProgress + '%"></div></div></div>' +
                '<div class="wp-meta">' +
                '<span><i class="fas fa-users"></i> ' + pPartners.length + ' partners</span>' +
                '<span><i class="fas fa-tasks"></i> ' + pOpenTasks + ' open tasks</span>' +
                '<span><i class="fas fa-euro-sign"></i> ' + formatCurrency(p.totalBudget) + '</span></div></div>';
        }).join('') +
        '</div></div></div>' +

        // Recent tasks across all projects
        '<div class="content-grid"><div>' +
        '<div class="card"><div class="card-header"><h2><i class="fas fa-clipboard-check"></i> Open Tasks (All Projects)</h2></div>' +
        '<div class="card-body" style="padding:0"><div class="task-list">' +
        (function() {
            var allTasks = [];
            allProjects.forEach(function(p) {
                (Tasks[p.id] || []).forEach(function(t) {
                    if (t.status !== 'completed') {
                        allTasks.push({ task: t, projectName: p.name, projectId: p.id });
                    }
                });
            });
            if (allTasks.length === 0) return '<div class="empty-state" style="padding:30px"><p>No open tasks across any project</p></div>';
            return allTasks.slice(0, 8).map(function(item) {
                return '<div class="task-item">' +
                    '<div class="task-info"><div class="task-title">' + escapeHtml(item.task.title) + '</div>' +
                    '<div class="task-due"><span class="wp-number" style="font-size:10px">' + escapeHtml(item.projectName) + '</span> ' +
                    (item.task.wp ? '<span class="wp-number" style="font-size:10px;margin-left:4px">' + escapeHtml(item.task.wp) + '</span> ' : '') +
                    (item.task.due ? 'Due: ' + formatDate(item.task.due) : '') + '</div></div>' +
                    '<span class="status-badge status-' + (item.task.priority === 'high' ? 'overdue' : 'pending') + '">' + escapeHtml(item.task.priority || 'medium') + '</span></div>';
            }).join('');
        })() +
        '</div></div></div></div>' +

        // Partners summary across all projects
        '<div>' +
        '<div class="card"><div class="card-header"><h2><i class="fas fa-users"></i> All Partners (' + totalPartners + ')</h2></div>' +
        '<div class="card-body">' +
        (function() {
            var allPartners = [];
            allProjects.forEach(function(p) {
                (Partners[p.id] || []).forEach(function(pr) {
                    allPartners.push({ partner: pr, projectName: p.name });
                });
            });
            if (allPartners.length === 0) return '<p class="text-sm text-muted">No partners added yet.</p>';
            return allPartners.slice(0, 6).map(function(item) {
                return '<div style="display:flex;align-items:center;gap:12px;padding:8px 0;border-bottom:1px solid var(--gray-100)">' +
                    '<div class="user-avatar" style="width:36px;height:36px;font-size:12px">' + escapeHtml(item.partner.initials || 'P') + '</div>' +
                    '<div style="flex:1"><div style="font-size:13px;font-weight:600">' + escapeHtml(item.partner.name) + '</div>' +
                    '<div style="font-size:11px;color:var(--gray-400)">' + escapeHtml(item.partner.country || '') + ' &middot; ' + escapeHtml(item.projectName) + '</div></div>' +
                    '<span class="partner-role ' + (item.partner.role === 'coordinator' ? 'role-coordinator' : 'role-partner') + '">' + escapeHtml(item.partner.role || 'partner') + '</span></div>';
            }).join('');
        })() +
        '</div></div></div></div>';
}

function toggleTask(taskId) {
    if (!taskId || !AppState.currentProjectId) return;
    var tasks = getCurrentTasks();
    var task = tasks.find(function(t) { return t._id === taskId; });
    if (task) {
        task.status = task.status === 'completed' ? 'pending' : 'completed';
        updateInSubCollection(AppState.currentProjectId, 'tasks', taskId, { status: task.status });
        navigateTo(AppState.currentPage);
    }
}

// ---- MY PROJECTS ----
function renderProjects(container) {
    var projectList = Object.values(Projects);
    var active = projectList.filter(function(p) { return p.status !== 'archived'; });
    var archived = projectList.filter(function(p) { return p.status === 'archived'; });

    container.innerHTML =
        '<div class="page-header"><h1>My Projects</h1><div class="page-header-actions">' +
        '<button class="btn btn-primary" onclick="openNewProjectModal()"><i class="fas fa-plus"></i> Create Project</button></div></div>' +

        '<div class="tabs" id="projectTabs">' +
        '<button class="tab-btn active" onclick="showProjectTab(\'active\')">Current Projects (' + active.length + ')</button>' +
        '<button class="tab-btn" onclick="showProjectTab(\'archived\')">Archived (' + archived.length + ')</button></div>' +

        '<div id="activeProjects"><div class="wp-grid">' +
        (active.length > 0 ? active.map(function(p) {
            var wps = WorkPackages[p.id] || [];
            var prog = wps.length > 0 ? Math.round(wps.reduce(function(s, w) { return s + (w.progress || 0); }, 0) / wps.length) : 0;
            var pCount = (Partners[p.id] || []).length;
            return '<div class="wp-card" onclick="AppState.currentProjectId=\'' + escapeJs(p.id) + '\';document.getElementById(\'projectSelector\').value=\'' + escapeJs(p.id) + '\';navigateTo(\'overview\')">' +
            '<div class="wp-card-header"><span class="wp-number">' + escapeHtml(p.programme || 'EU Project') + '</span>' +
            '<span class="status-badge status-active">Active</span></div>' +
            '<h3>' + escapeHtml(p.name) + '</h3><p>' + escapeHtml((p.description || '').substring(0, 120)) + '</p>' +
            '<div style="margin:12px 0"><div class="progress-label"><span>Progress</span><span>' + prog + '%</span></div>' +
            '<div class="progress-bar"><div class="progress-fill" style="width:' + prog + '%"></div></div></div>' +
            '<div class="wp-meta"><span><i class="fas fa-users"></i> ' + pCount + ' partners</span>' +
            '<span><i class="fas fa-euro-sign"></i> ' + formatCurrency(p.totalBudget) + '</span>' +
            '<span><i class="fas fa-clock"></i> ' + (p.duration || 24) + ' months</span></div>' +
            '<div style="margin-top:12px;text-align:right"><button class="btn btn-sm btn-ghost" onclick="event.stopPropagation();archiveProject(\'' + escapeJs(p.id) + '\')"><i class="fas fa-archive"></i> Archive</button></div></div>';
        }).join('') : '<div class="empty-state"><i class="fas fa-folder-open"></i><h3>No projects yet</h3><p>Create your first EU project to get started.</p>' +
        '<button class="btn btn-primary" onclick="openNewProjectModal()"><i class="fas fa-plus"></i> Create Project</button></div>') +
        '</div></div>' +

        '<div id="archivedProjects" class="hidden"><div class="wp-grid">' +
        (archived.length > 0 ? archived.map(function(p) {
            return '<div class="wp-card"><div class="wp-card-header"><span class="wp-number">' + escapeHtml(p.programme || '') + '</span>' +
            '<span class="status-badge status-draft">Archived</span></div>' +
            '<h3>' + escapeHtml(p.name) + '</h3><p>' + escapeHtml((p.description || '').substring(0, 80)) + '</p>' +
            '<button class="btn btn-sm btn-ghost mt-4" onclick="unarchiveProject(\'' + escapeJs(p.id) + '\')"><i class="fas fa-undo"></i> Restore</button></div>';
        }).join('') : '<div class="empty-state"><p>No archived projects</p></div>') +
        '</div></div>';
}

function showProjectTab(tab) {
    document.querySelectorAll('#projectTabs .tab-btn').forEach(function(b, i) {
        b.classList.toggle('active', (tab === 'active' && i === 0) || (tab === 'archived' && i === 1));
    });
    document.getElementById('activeProjects').classList.toggle('hidden', tab !== 'active');
    document.getElementById('archivedProjects').classList.toggle('hidden', tab !== 'archived');
}

function archiveProject(pid) {
    if (!requirePremium('archive projects')) return;
    if (!Projects[pid] || !confirm('Archive this project?')) return;
    Projects[pid].status = 'archived';
    saveProjectToFirestore(pid, { status: 'archived' }).then(function() {
        updateProjectSelector();
        showToast('Project archived', 'info');
        navigateTo('projects');
    });
}

function unarchiveProject(pid) {
    if (!requirePremium('restore projects')) return;
    if (!Projects[pid]) return;
    Projects[pid].status = 'active';
    saveProjectToFirestore(pid, { status: 'active' }).then(function() {
        updateProjectSelector();
        showToast('Project restored', 'success');
        navigateTo('projects');
    });
}

// ---- CREATE PROJECT ----
function openNewProjectModal() {
    if (!requirePremiumForProjectCreation()) return;
    if (typeof canCreateMoreProjects === 'function' && !canCreateMoreProjects()) {
        var user = AppState.currentUser;
        var planName = user.plan || 'trial';
        openModal('Project Limit Reached',
            '<div style="text-align:center;padding:20px"><i class="fas fa-folder-open" style="font-size:48px;color:var(--warning);margin-bottom:16px"></i>' +
            '<h3>You\'ve reached your project limit</h3>' +
            '<p style="color:var(--gray-500)">Your <strong>' + escapeHtml(planName) + '</strong> plan allows ' + (planName === 'standard' ? '1 project' : '5 projects') + '. Upgrade to create more.</p></div>',
            '<button class="btn btn-secondary" onclick="closeModal()">Cancel</button>' +
            '<button class="btn btn-primary" onclick="closeModal();navigateTo(\'settings\')"><i class="fas fa-arrow-up"></i> Upgrade Plan</button>');
        return;
    }
    openModal('Create New Project',
        '<div class="form-group"><label class="form-label">Project Name *</label>' +
        '<input type="text" class="form-input" id="npName" placeholder="e.g., DigiSkills4EU"></div>' +
        '<div class="form-row"><div class="form-group"><label class="form-label">Programme</label>' +
        '<select class="form-select" id="npProgramme" onchange="updateGrantOptions()">' +
        '<optgroup label="KA220 — Cooperation Partnerships">' +
        '<option>Erasmus+ KA220-HED</option><option>Erasmus+ KA220-VET</option><option>Erasmus+ KA220-SCH</option><option>Erasmus+ KA220-ADU</option><option>Erasmus+ KA220-YOU</option></optgroup>' +
        '<optgroup label="KA210 — Small-Scale Partnerships">' +
        '<option>Erasmus+ KA210-HED</option><option>Erasmus+ KA210-VET</option><option>Erasmus+ KA210-SCH</option><option>Erasmus+ KA210-ADU</option><option>Erasmus+ KA210-YOU</option></optgroup>' +
        '<optgroup label="KA150 — Youth Projects">' +
        '<option>Erasmus+ KA152-YOU</option><option>Erasmus+ KA153-YOU</option><option>Erasmus+ KA154-YOU</option></optgroup>' +
        '<optgroup label="Other">' +
        '<option>Erasmus+ KA171</option><option>Erasmus+ Sport</option><option>Other EU Programme</option></optgroup>' +
        '</select></div>' +
        '<div class="form-group"><label class="form-label">Grant Amount (Lump Sum)</label>' +
        '<select class="form-select" id="npGrant" onchange="toggleCustomGrant()">' +
        '<option value="30000">€30,000</option><option value="60000">€60,000</option>' +
        '<option value="120000">€120,000</option><option value="250000" selected>€250,000</option><option value="400000">€400,000</option>' +
        '<option value="custom">Custom amount</option></select>' +
        '<input type="number" class="form-input mt-4" id="npGrantCustom" placeholder="Enter amount in EUR (e.g. 28300)" style="display:none"></div></div>' +
        '<div class="form-row"><div class="form-group"><label class="form-label">Start Date</label>' +
        '<input type="date" class="form-input" id="npStart"></div>' +
        '<div class="form-group"><label class="form-label">Duration (months)</label>' +
        '<select class="form-select" id="npDuration" onchange="toggleCustomDuration(\'np\')"><option>12</option><option selected>24</option><option>36</option><option value="custom">Custom</option></select>' +
        '<input type="number" class="form-input mt-4" id="npDurationCustom" placeholder="Enter months (e.g. 18)" style="display:none" min="1" max="60"></div></div>' +
        '<div class="form-group"><label class="form-label">Project Number</label>' +
        '<input type="text" class="form-input" id="npNumber" placeholder="e.g., 2025-1-PL01-KA220-HED-000123456"></div>' +
        '<div class="form-group"><label class="form-label">Description</label>' +
        '<textarea class="form-textarea" id="npDesc" rows="3" placeholder="Brief project description..."></textarea></div>',
        '<button class="btn btn-secondary" onclick="closeModal()">Cancel</button>' +
        '<button class="btn btn-primary" onclick="handleCreateProject()"><i class="fas fa-check"></i> Create Project</button>', true);
}

function updateGrantOptions() {
    var prog = document.getElementById('npProgramme');
    var grant = document.getElementById('npGrant');
    if (!prog || !grant) return;
    var val = prog.value;
    if (val.indexOf('KA210') >= 0) {
        grant.value = '30000';
    } else if (val.indexOf('KA152') >= 0 || val.indexOf('KA153') >= 0 || val.indexOf('KA154') >= 0) {
        grant.value = 'custom';
    } else if (val.indexOf('KA220') >= 0) {
        grant.value = '250000';
    }
    toggleCustomGrant();
}

function toggleCustomDuration(prefix) {
    var sel = document.getElementById(prefix + 'Duration');
    var field = document.getElementById(prefix + 'DurationCustom');
    if (!sel || !field) return;
    field.style.display = sel.value === 'custom' ? 'block' : 'none';
    if (sel.value === 'custom') field.focus();
}

function toggleCustomGrant() {
    var grant = document.getElementById('npGrant') || document.getElementById('epGrant');
    var customField = document.getElementById('npGrantCustom') || document.getElementById('epGrantCustom');
    if (!grant) return;
    if (grant.value === 'custom') {
        if (customField) customField.style.display = 'block';
    } else {
        if (customField) customField.style.display = 'none';
    }
}

function handleCreateProject() {
    var name = document.getElementById('npName').value.trim();
    if (!name) { alert('Please enter a project name.'); return; }

    var programme = document.getElementById('npProgramme').value;
    var grantVal = document.getElementById('npGrant').value;
    var totalBudget = grantVal === 'custom' ? parseInt(document.getElementById('npGrantCustom').value) || 0 : parseInt(grantVal);
    var startDate = document.getElementById('npStart').value || new Date().toISOString().split('T')[0];
    var durVal = document.getElementById('npDuration').value;
    var duration = durVal === 'custom' ? parseInt(document.getElementById('npDurationCustom').value) || 24 : parseInt(durVal);
    var projectNumber = document.getElementById('npNumber').value.trim();
    var description = document.getElementById('npDesc').value.trim();

    var endDate = '';
    if (startDate) {
        var end = new Date(startDate);
        end.setMonth(end.getMonth() + duration);
        endDate = end.toISOString().split('T')[0];
    }

    var id = name.toLowerCase().replace(/[^a-z0-9]/g, '').substring(0, 12) + '_' + Date.now().toString(36);

    var projectData = {
        id: id, name: name, programme: programme, projectNumber: projectNumber || 'TBD',
        startDate: startDate, endDate: endDate, duration: duration, status: 'active',
        description: description || 'New EU project.', totalBudget: totalBudget,
        coordinator: AppState.currentUser.organization || AppState.currentUser.name,
        coordinatorCountry: '', lumpSum: { totalGrant: totalBudget, wpAllocations: {} },
        createdAt: new Date().toISOString(),
        ownerId: AppState.currentUser.id,
        ownerEmail: AppState.currentUser.email,
        members: [AppState.currentUser.email]
    };

    Projects[id] = projectData;
    Partners[id] = [];
    WorkPackages[id] = [];
    Tasks[id] = [];
    Documents[id] = { folders: [] };
    Meetings[id] = [];
    Dissemination[id] = { summary: { events: 0, publications: 0, socialReach: 0, website_visits: 0 }, activities: [] };
    ActivityStream[id] = [];

    saveProjectToFirestore(id, projectData).then(function() {
        showToast('Project "' + name + '" created!', 'success');

        // Apply template WPs if any
        if (window._pendingTemplateWPs) {
            var templateWPs = window._pendingTemplateWPs;
            window._pendingTemplateWPs = null;
            WorkPackages[id] = [];
            var wpAdds = templateWPs.map(function(twp) {
                var wpData = { number: twp.number, title: twp.title, start: twp.start, end: twp.end, budget: twp.budget, description: twp.description, lead: '', status: 'pending', progress: 0, activities: [] };
                return addToSubCollection(id, 'workpackages', wpData).then(function(result) {
                    if (result && result.id) {
                        wpData._id = result.id;
                        WorkPackages[id].push(wpData);
                    }
                });
            });
            Promise.all(wpAdds).then(function() {
                showToast(templateWPs.length + ' work packages added from template!', 'success');
                if (AppState.currentProjectId === id) navigateTo(AppState.currentPage);
            });
        }
    });

    AppState.currentProjectId = id;
    updateProjectSelector();
    closeModal();
    navigateTo('overview');
}

// ---- PROJECT OVERVIEW ----
function renderOverview(container) {
    var p = getCurrentProject();
    if (!p.id) { container.innerHTML = '<div class="empty-state"><i class="fas fa-folder-open"></i><h3>No project selected</h3><p>Create or select a project first.</p></div>'; return; }
    var partners = getCurrentPartners();
    var wps = getCurrentWPs();
    var progress = getProjectProgress();
    var elapsed = getMonthsElapsed(p.startDate);

    container.innerHTML =
        '<div class="page-header"><h1>' + escapeHtml(p.name) + '</h1><div class="page-header-actions">' +
        '<button class="btn btn-secondary" onclick="openEditProjectModal()"><i class="fas fa-edit"></i> Edit</button>' +
        '<button class="btn btn-primary" onclick="navigateTo(\'ai-report\')"><i class="fas fa-robot"></i> Generate Report</button></div></div>' +

        '<div class="stats-grid">' +
        '<div class="stat-card"><div class="stat-card-header"><span class="stat-card-label">Programme</span></div>' +
        '<div class="stat-card-value" style="font-size:18px">' + escapeHtml(p.programme || 'N/A') + '</div>' +
        '<div class="stat-card-change">' + escapeHtml(p.projectNumber || '') + '</div></div>' +
        '<div class="stat-card"><div class="stat-card-header"><span class="stat-card-label">Duration</span></div>' +
        '<div class="stat-card-value">' + elapsed + '/' + (p.duration || 0) + '</div><div class="stat-card-change">' + (elapsed === 0 ? (parseDate(p.startDate) && parseDate(p.startDate) > new Date() ? 'starts ' + formatDate(p.startDate) : 'months elapsed') : 'months elapsed') + '</div></div>' +
        '<div class="stat-card"><div class="stat-card-header"><span class="stat-card-label">Progress</span></div>' +
        '<div class="stat-card-value">' + progress + '%</div>' +
        '<div class="progress-bar mt-4"><div class="progress-fill" style="width:' + progress + '%"></div></div></div>' +
        '<div class="stat-card"><div class="stat-card-header"><span class="stat-card-label">Total Grant</span></div>' +
        '<div class="stat-card-value" style="color:var(--primary)">' + formatCurrency(p.totalBudget) + '</div></div></div>' +

        '<div class="content-grid"><div>' +
        '<div class="card mb-6"><div class="card-header"><h2>Project Description</h2></div><div class="card-body">' +
        '<p style="line-height:1.8;color:var(--gray-600)">' + escapeHtml(p.description || '') + '</p>' +
        '<div style="margin-top:16px;display:grid;grid-template-columns:1fr 1fr;gap:12px">' +
        '<div style="padding:12px;background:var(--gray-50);border-radius:var(--radius)"><strong style="font-size:12px;color:var(--gray-500)">Start Date</strong><br>' + formatDate(p.startDate) + '</div>' +
        '<div style="padding:12px;background:var(--gray-50);border-radius:var(--radius)"><strong style="font-size:12px;color:var(--gray-500)">End Date</strong><br>' + formatDate(p.endDate) + '</div>' +
        '<div style="padding:12px;background:var(--gray-50);border-radius:var(--radius)"><strong style="font-size:12px;color:var(--gray-500)">Coordinator</strong><br>' + escapeHtml(p.coordinator || 'N/A') + '</div>' +
        '<div style="padding:12px;background:var(--gray-50);border-radius:var(--radius)"><strong style="font-size:12px;color:var(--gray-500)">Country</strong><br>' + escapeHtml(p.coordinatorCountry || 'N/A') + '</div></div></div></div>' +

        '<div class="card"><div class="card-header"><h2>Work Packages (' + wps.length + ')</h2><button class="btn btn-sm btn-ghost" onclick="navigateTo(\'workpackages\')">View All</button></div>' +
        '<div class="card-body" style="padding:0">' +
        (wps.length > 0 ? '<table class="data-table"><thead><tr><th>WP</th><th>Title</th><th>Lead</th><th>Progress</th></tr></thead><tbody>' +
        wps.map(function(wp) {
            return '<tr><td><span class="wp-number">' + escapeHtml(wp.number || '') + '</span></td>' +
            '<td style="font-weight:500">' + escapeHtml(wp.title) + '</td>' +
            '<td style="font-size:13px">' + escapeHtml(wp.lead || '') + '</td>' +
            '<td style="width:120px"><div class="progress-bar"><div class="progress-fill ' + (wp.progress === 100 ? 'success' : '') + '" style="width:' + (wp.progress || 0) + '%"></div></div></td></tr>';
        }).join('') + '</tbody></table>' : '<div class="empty-state" style="padding:30px"><p>No work packages. <a href="#" onclick="navigateTo(\'workpackages\');return false">Add one</a></p></div>') +
        '</div></div></div>' +

        '<div>' +
        '<div class="card mb-6"><div class="card-header"><h2>Partners (' + partners.length + ')</h2></div><div class="card-body">' +
        (partners.length > 0 ? partners.map(function(pr) {
            return '<div style="display:flex;align-items:center;gap:12px;padding:10px 0;border-bottom:1px solid var(--gray-100)">' +
            '<div class="partner-avatar" style="width:40px;height:40px;font-size:14px">' + escapeHtml(pr.initials || 'P') + '</div>' +
            '<div style="flex:1"><div style="font-size:13px;font-weight:600">' + escapeHtml(pr.name) + '</div>' +
            '<div style="font-size:11px;color:var(--gray-400)">' + escapeHtml(pr.country || '') + '</div></div>' +
            '<span class="partner-role ' + (pr.role === 'coordinator' ? 'role-coordinator' : 'role-partner') + '">' + escapeHtml(pr.role || 'partner') + '</span></div>';
        }).join('') : '<p class="text-sm text-muted">No partners added yet.</p>') +
        '</div></div>' +

        '<div class="card"><div class="card-header"><h2>Quick Actions</h2></div><div class="card-body" style="display:flex;flex-direction:column;gap:8px">' +
        '<button class="btn btn-secondary btn-block" onclick="navigateTo(\'partners\')" style="justify-content:flex-start"><i class="fas fa-user-plus"></i> Add Partner</button>' +
        '<button class="btn btn-secondary btn-block" onclick="navigateTo(\'workpackages\')" style="justify-content:flex-start"><i class="fas fa-cubes"></i> Add Work Package</button>' +
        '<button class="btn btn-secondary btn-block" onclick="navigateTo(\'tasks\')" style="justify-content:flex-start"><i class="fas fa-plus"></i> Add Task</button>' +
        '<button class="btn btn-secondary btn-block" onclick="navigateTo(\'documents\')" style="justify-content:flex-start"><i class="fas fa-upload"></i> Upload Document</button>' +
        '<button class="btn btn-secondary btn-block" onclick="exportProjectData(\'csv\')" style="justify-content:flex-start"><i class="fas fa-file-csv"></i> Export CSV</button>' +
        '<button class="btn btn-secondary btn-block" onclick="exportProjectJSON()" style="justify-content:flex-start"><i class="fas fa-download"></i> Export JSON Backup</button>' +
        '<button class="btn btn-primary btn-block" onclick="navigateTo(\'ai-report\')" style="justify-content:flex-start"><i class="fas fa-robot"></i> Generate AI Report</button></div></div></div></div>' +

        // Gantt Chart
        '<div class="card mb-6"><div class="card-header"><h2><i class="fas fa-chart-gantt"></i> Gantt Chart</h2></div>' +
        '<div class="card-body" id="ganttContainer"></div></div>' +

        // Partner Map
        '<div class="card mb-6"><div class="card-header"><h2><i class="fas fa-map-marked-alt"></i> Partner Map</h2></div>' +
        '<div class="card-body" id="partnerMapContainer"></div></div>' +

        // Timeline
        '<div class="card"><div class="card-header"><h2><i class="fas fa-stream"></i> Project Timeline</h2></div>' +
        '<div class="card-body" id="timelineContainer"></div></div>';

    // Render dynamic components
    setTimeout(function() {
        var ganttEl = document.getElementById('ganttContainer');
        var mapEl = document.getElementById('partnerMapContainer');
        var tlEl = document.getElementById('timelineContainer');
        if (ganttEl && typeof renderGanttChart === 'function') renderGanttChart(ganttEl);
        if (mapEl && typeof renderPartnerMap === 'function') renderPartnerMap(mapEl);
        if (tlEl && typeof renderTimeline === 'function') renderTimeline(tlEl);
    }, 50);
}

function openEditProjectModal() {
    if (!requirePremium("edit project details")) return;
    var p = getCurrentProject();
    var programmeGroups = [
        { label: 'KA220 — Cooperation Partnerships', items: ['Erasmus+ KA220-HED','Erasmus+ KA220-VET','Erasmus+ KA220-SCH','Erasmus+ KA220-ADU','Erasmus+ KA220-YOU'] },
        { label: 'KA210 — Small-Scale Partnerships', items: ['Erasmus+ KA210-HED','Erasmus+ KA210-VET','Erasmus+ KA210-SCH','Erasmus+ KA210-ADU','Erasmus+ KA210-YOU'] },
        { label: 'KA150 — Youth Projects', items: ['Erasmus+ KA152-YOU','Erasmus+ KA153-YOU','Erasmus+ KA154-YOU'] },
        { label: 'Other', items: ['Erasmus+ KA171','Erasmus+ Sport','Other EU Programme'] }
    ];
    var grantOptions = [{v:30000,l:'€30,000'},{v:60000,l:'€60,000'},{v:120000,l:'€120,000'},{v:250000,l:'€250,000'},{v:400000,l:'€400,000'}];
    var durationOptions = [12, 24, 36];

    openModal('Edit Project',
        '<div class="form-group"><label class="form-label">Project Name</label><input type="text" class="form-input" id="epName" value="' + escapeHtml(p.name || '') + '"></div>' +
        '<div class="form-row"><div class="form-group"><label class="form-label">Programme</label>' +
        '<select class="form-select" id="epProgramme">' + programmeGroups.map(function(g) {
            return '<optgroup label="' + escapeHtml(g.label) + '">' + g.items.map(function(pr) {
                return '<option' + (p.programme === pr ? ' selected' : '') + '>' + escapeHtml(pr) + '</option>';
            }).join('') + '</optgroup>';
        }).join('') + '</select></div>' +
        '<div class="form-group"><label class="form-label">Grant Amount (Lump Sum)</label>' +
        '<select class="form-select" id="epGrant" onchange="toggleCustomGrant()">' + grantOptions.map(function(g) {
            return '<option value="' + g.v + '"' + (p.totalBudget === g.v ? ' selected' : '') + '>' + g.l + '</option>';
        }).join('') + '<option value="custom"' + (grantOptions.every(function(g) { return g.v !== p.totalBudget; }) ? ' selected' : '') + '>Custom amount</option></select>' +
        '<input type="number" class="form-input mt-4" id="epGrantCustom" value="' + (grantOptions.every(function(g) { return g.v !== p.totalBudget; }) ? (p.totalBudget || '') : '') + '" placeholder="Enter amount in EUR" style="display:' + (grantOptions.every(function(g) { return g.v !== p.totalBudget; }) ? 'block' : 'none') + '"></div></div>' +
        '<div class="form-row"><div class="form-group"><label class="form-label">Start Date</label>' +
        '<input type="date" class="form-input" id="epStart" value="' + escapeHtml(p.startDate || '') + '"></div>' +
        '<div class="form-group"><label class="form-label">Duration (months)</label>' +
        '<select class="form-select" id="epDuration" onchange="toggleCustomDuration(\'ep\')">' + durationOptions.map(function(d) {
            return '<option' + (p.duration === d ? ' selected' : '') + '>' + d + '</option>';
        }).join('') + '<option value="custom"' + (durationOptions.indexOf(p.duration) === -1 ? ' selected' : '') + '>Custom</option></select>' +
        '<input type="number" class="form-input mt-4" id="epDurationCustom" value="' + (durationOptions.indexOf(p.duration) === -1 ? (p.duration || '') : '') + '" placeholder="Enter months" style="display:' + (durationOptions.indexOf(p.duration) === -1 ? 'block' : 'none') + '" min="1" max="60"></div></div>' +
        '<div class="form-group"><label class="form-label">Project Number</label>' +
        '<input type="text" class="form-input" id="epNumber" value="' + escapeHtml(p.projectNumber || '') + '"></div>' +
        '<div class="form-group"><label class="form-label">Description</label>' +
        '<textarea class="form-textarea" id="epDesc" rows="3">' + escapeHtml(p.description || '') + '</textarea></div>' +
        '<div class="form-row"><div class="form-group"><label class="form-label">Coordinator</label>' +
        '<input type="text" class="form-input" id="epCoord" value="' + escapeHtml(p.coordinator || '') + '"></div>' +
        '<div class="form-group"><label class="form-label">Country</label>' +
        '<input type="text" class="form-input" id="epCountry" value="' + escapeHtml(p.coordinatorCountry || '') + '"></div></div>',
        '<button class="btn btn-secondary" onclick="closeModal()">Cancel</button>' +
        '<button class="btn btn-primary" onclick="saveEditProject()"><i class="fas fa-save"></i> Save</button>', true);
}

function saveEditProject() {
    var pid = AppState.currentProjectId;
    var existing = Projects[pid] || {};
    var durVal = document.getElementById('epDuration').value;
    var duration = durVal === 'custom' ? parseInt(document.getElementById('epDurationCustom').value) || 24 : parseInt(durVal);
    var startDate = document.getElementById('epStart').value;
    var endDate = '';
    if (startDate) {
        var end = new Date(startDate);
        end.setMonth(end.getMonth() + duration);
        endDate = end.toISOString().split('T')[0];
    }

    var updates = {
        name: document.getElementById('epName').value.trim(),
        programme: document.getElementById('epProgramme').value,
        totalBudget: document.getElementById('epGrant').value === 'custom' ? parseInt(document.getElementById('epGrantCustom').value) || 0 : parseInt(document.getElementById('epGrant').value),
        startDate: startDate,
        endDate: endDate,
        duration: duration,
        projectNumber: document.getElementById('epNumber').value.trim(),
        description: document.getElementById('epDesc').value.trim(),
        coordinator: document.getElementById('epCoord').value.trim(),
        coordinatorCountry: document.getElementById('epCountry').value.trim()
    };
    updates.lumpSum = {
        totalGrant: updates.totalBudget,
        wpAllocations: (existing.lumpSum && existing.lumpSum.wpAllocations) ? existing.lumpSum.wpAllocations : {}
    };

    Object.assign(Projects[pid], updates);
    saveProjectToFirestore(pid, updates).then(function() {
        showToast('Project updated', 'success');
        updateProjectSelector();
        closeModal();
        navigateTo('overview');
    });
}
