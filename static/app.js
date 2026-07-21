// Smart Campus AI - JSON-Driven Single Page Application (SPA) Engine

const STATE = {
    token: localStorage.getItem("token") || null,
    user: JSON.parse(localStorage.getItem("user")) || null,
    activePage: "dashboard",
    theme: localStorage.getItem("theme") || "Vibrant Dark (Glassmorphic)",
    notifications: []
};

// DOM Cache
const dom = {
    loadingScreen: document.getElementById("loading-screen"),
    authWrapper: document.getElementById("auth-wrapper"),
    appWrapper: document.getElementById("app-wrapper"),
    authForm: document.getElementById("auth-form"),
    authFormFields: document.getElementById("auth-form-fields"),
    authTitle: document.getElementById("auth-title"),
    authSubtitle: document.getElementById("auth-subtitle"),
    authSubmitBtn: document.getElementById("auth-submit-btn"),
    authToggleLink: document.getElementById("auth-toggle-link"),
    authToggleText: document.getElementById("auth-toggle-text"),
    userDisplayName: document.getElementById("user-display-name"),
    userDisplayRole: document.getElementById("user-display-role"),
    profileAvatarIcon: document.getElementById("profile-avatar-icon"),
    navList: document.getElementById("nav-list"),
    currentViewTitle: document.getElementById("current-view-title"),
    mainViewContainer: document.getElementById("main-view-container"),
    logoutBtn: document.getElementById("logout-btn"),
    menuToggleBtn: document.getElementById("menu-toggle-btn"),
    sidebar: document.querySelector(".sidebar"),
    notifBellBtn: document.getElementById("notif-bell-btn"),
    notifBadge: document.getElementById("notif-badge"),
    notifDropdownPanel: document.getElementById("notif-dropdown-panel"),
    notifListContainer: document.getElementById("notif-list-container"),
    notifClearBtn: document.getElementById("notif-clear-btn"),
    topUsernameBadge: document.getElementById("top-username-badge")
};

// Navigation layout based on permissions
const NAV_MENU = [
    { name: "dashboard", label: "Dashboard", icon: "fa-chart-pie", roles: ["Student", "Faculty", "Admin"] },
    { name: "attendance", label: "Attendance", icon: "fa-calendar-check", roles: ["Student", "Faculty", "Admin"] },
    { name: "announcements", label: "Notice Board", icon: "fa-bullhorn", roles: ["Student", "Faculty", "Admin"] },
    { name: "assignments", label: "Assignments", icon: "fa-file-signature", roles: ["Student", "Faculty", "Admin"] },
    { name: "timetable", label: "Timetable", icon: "fa-calendar-alt", roles: ["Student", "Faculty", "Admin"] },
    { name: "results", label: "Results", icon: "fa-poll", roles: ["Student", "Faculty", "Admin"] },
    { name: "chatbot", label: "AI Chatbot", icon: "fa-robot", roles: ["Student", "Faculty", "Admin"] },
    { name: "profile", label: "My Profile", icon: "fa-id-card", roles: ["Student", "Faculty", "Admin"] },
    { name: "settings", label: "Settings", icon: "fa-sliders", roles: ["Student", "Faculty", "Admin"] }
];

// Initialize application
document.addEventListener("DOMContentLoaded", () => {
    initApp();
});

function initApp() {
    dom.loadingScreen.classList.add("hidden");
    
    // Check authentication state
    if (STATE.token && STATE.user) {
        showApp();
    } else {
        showAuth("login");
    }

    // Toggle menu for mobile responsiveness
    dom.menuToggleBtn.addEventListener("click", () => {
        dom.sidebar.classList.toggle("hidden");
        dom.sidebar.style.display = dom.sidebar.classList.contains("hidden") ? "none" : "flex";
    });

    // Logout Click Handler
    dom.logoutBtn.addEventListener("click", () => {
        logout();
    });

    // Notification Dropdown Toggle
    dom.notifBellBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        dom.notifDropdownPanel.classList.toggle("hidden");
    });
    
    document.addEventListener("click", () => {
        dom.notifDropdownPanel.classList.add("hidden");
    });

    dom.notifDropdownPanel.addEventListener("click", (e) => {
        e.stopPropagation();
    });

    dom.notifClearBtn.addEventListener("click", () => {
        clearNotifications();
    });
}

// Global API Fetch helper with JWT auth support
async function fetchAPI(url, options = {}) {
    const headers = options.headers || {};
    if (STATE.token) {
        headers["Authorization"] = `Bearer ${STATE.token}`;
    }
    
    options.headers = headers;
    
    try {
        const response = await fetch(url, options);
        if (response.status === 401) {
            // Expired/Invalid token
            showToast("Session expired. Please log in again.", "danger");
            logout();
            throw new Error("Unauthorized");
        }
        if (!response.ok) {
            const errBody = await response.json().catch(() => ({}));
            throw new Error(errBody.detail || `HTTP Error ${response.status}`);
        }
        return await response.json();
    } catch (e) {
        console.error(`API Error: ${url}`, e);
        throw e;
    }
}

// Toast Notifications System
function showToast(message, type = "success") {
    const container = document.getElementById("toast-container");
    const toast = document.createElement("div");
    toast.className = `toast ${type}`;
    
    let icon = "fa-circle-check";
    if (type === "danger") icon = "fa-circle-xmark";
    if (type === "warning") icon = "fa-triangle-exclamation";
    
    toast.innerHTML = `
        <i class="fa-solid ${icon}"></i>
        <span>${message}</span>
    `;
    
    container.appendChild(toast);
    setTimeout(() => toast.classList.add("show"), 100);
    
    // Auto-remove after 4 seconds
    setTimeout(() => {
        toast.classList.remove("show");
        setTimeout(() => toast.remove(), 300);
    }, 4000);
}

// ----------------- Authentication Flow Handler -----------------
let currentAuthMode = "login";

async function showAuth(mode = "login") {
    currentAuthMode = mode;
    dom.authWrapper.classList.remove("hidden");
    dom.appWrapper.classList.add("hidden");
    
    // Fetch appropriate JSON template
    try {
        const schema = await fetchAPI(`/frontend/${mode}.json`);
        renderAuthForm(schema);
    } catch (e) {
        showToast("Failed to load authentication forms.", "danger");
    }
}

function renderAuthForm(schema) {
    dom.authTitle.innerText = schema.title;
    dom.authSubtitle.innerText = schema.subtitle;
    dom.authSubmitBtn.innerText = schema.page === "login" ? "Sign In" : "Register Account";
    
    dom.authFormFields.innerHTML = "";
    
    schema.fields.forEach(field => {
        const formGroup = document.createElement("div");
        formGroup.className = "form-group";
        formGroup.setAttribute("id", `group-${field.name}`);
        
        let inputHtml = "";
        
        if (field.type === "select") {
            const optionsHtml = field.options.map(opt => `<option value="${opt}">${opt}</option>`).join("");
            inputHtml = `
                <label for="${field.name}">${field.label}</label>
                <select name="${field.name}" id="${field.name}" class="form-control" ${field.required ? 'required' : ''}>
                    ${optionsHtml}
                </select>
            `;
        } else {
            inputHtml = `
                <label for="${field.name}">${field.label}</label>
                <input type="${field.type}" name="${field.name}" id="${field.name}" class="form-control" placeholder="${field.placeholder || ''}" ${field.required ? 'required' : ''}>
            `;
        }
        
        formGroup.innerHTML = inputHtml;
        dom.authFormFields.appendChild(formGroup);
        
        // Setup conditional show/hide for specific fields
        if (field.conditional_show) {
            formGroup.classList.add("hidden");
            const dependencyElement = document.getElementById(field.depends_on);
            if (dependencyElement) {
                dependencyElement.addEventListener("change", () => {
                    const match = field.depends_values.includes(dependencyElement.value);
                    if (match) {
                        formGroup.classList.remove("hidden");
                        formGroup.querySelector(".form-control").setAttribute("required", "true");
                    } else {
                        formGroup.classList.add("hidden");
                        formGroup.querySelector(".form-control").removeAttribute("required");
                    }
                });
            }
        }
    });

    // Form Toggle Setup
    if (schema.page === "login") {
        dom.authToggleText.innerHTML = `New to Smart Campus? <a href="#" id="auth-toggle-link">Create an Account</a>`;
        document.getElementById("auth-toggle-link").onclick = (e) => {
            e.preventDefault();
            showAuth("register");
        };
    } else {
        dom.authToggleText.innerHTML = `Already registered? <a href="#" id="auth-toggle-link">Sign In</a>`;
        document.getElementById("auth-toggle-link").onclick = (e) => {
            e.preventDefault();
            showAuth("login");
        };
    }

    // Attach submit triggers
    dom.authForm.onsubmit = async (e) => {
        e.preventDefault();
        const formData = new FormData(dom.authForm);
        
        if (schema.page === "login") {
            await handleLogin(formData, schema);
        } else {
            await handleRegister(formData, schema);
        }
    };
}

async function handleLogin(formData, schema) {
    // Convert to OAuth2Compatible urlencoded format
    const urlencoded = new URLSearchParams();
    urlencoded.append("username", formData.get("username"));
    urlencoded.append("password", formData.get("password"));

    try {
        const data = await fetchAPI(schema.submit_url, {
            method: schema.submit_method,
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: urlencoded
        });
        
        // Save auth details
        STATE.token = data.access_token;
        STATE.user = { username: data.username, role: data.role };
        localStorage.setItem("token", data.access_token);
        localStorage.setItem("user", JSON.stringify(STATE.user));
        
        showToast(`Welcome back, ${data.username}!`, "success");
        showApp();
    } catch (e) {
        showToast(e.message || "Invalid credentials", "danger");
    }
}

async function handleRegister(formData, schema) {
    const payload = {};
    formData.forEach((value, key) => {
        if (value) payload[key] = value;
    });

    try {
        await fetchAPI(schema.submit_url, {
            method: schema.submit_method,
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });
        
        showToast("Registration successful! You can now log in.", "success");
        showAuth("login");
    } catch (e) {
        showToast(e.message || "Registration failed", "danger");
    }
}

function logout() {
    STATE.token = null;
    STATE.user = null;
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    showAuth("login");
}

// ----------------- Main SPA Layout & Core Engine -----------------

function showApp() {
    dom.authWrapper.classList.add("hidden");
    dom.appWrapper.classList.remove("hidden");
    
    // Ingest Sidebar Display Detail
    dom.userDisplayName.innerText = STATE.user.username;
    dom.userDisplayRole.innerText = STATE.user.role;
    dom.topUsernameBadge.innerText = STATE.user.username;
    
    // Adjust avatar icon based on user roles
    if (STATE.user.role === "Admin") {
        dom.profileAvatarIcon.className = "fa-solid fa-user-shield";
    } else if (STATE.user.role === "Faculty") {
        dom.profileAvatarIcon.className = "fa-solid fa-user-tie";
    } else {
        dom.profileAvatarIcon.className = "fa-solid fa-user-graduate";
    }

    // Render Navigation List options based on role permissions
    dom.navList.innerHTML = "";
    NAV_MENU.forEach(item => {
        if (item.roles.includes(STATE.user.role)) {
            const li = document.createElement("li");
            li.innerHTML = `
                <a href="#" class="nav-link ${STATE.activePage === item.name ? 'active' : ''}" data-page="${item.name}">
                    <i class="fa-solid ${item.icon}"></i>
                    <span>${item.label}</span>
                </a>
            `;
            dom.navList.appendChild(li);
        }
    });

    // Attach click events on navigation links
    document.querySelectorAll(".nav-link").forEach(link => {
        link.onclick = (e) => {
            e.preventDefault();
            const page = link.getAttribute("data-page");
            loadPage(page);
        };
    });

    // Poll notifications immediately and load active page
    loadPage(STATE.activePage);
    pollNotifications();
}

async function loadPage(pageName) {
    STATE.activePage = pageName;
    
    // Update active nav class
    document.querySelectorAll(".nav-link").forEach(link => {
        if (link.getAttribute("data-page") === pageName) {
            link.classList.add("active");
        } else {
            link.classList.remove("active");
        }
    });

    dom.mainViewContainer.innerHTML = `
        <div style="display:flex; justify-content:center; padding: 4rem;">
            <div class="loader"></div>
        </div>
    `;

    try {
        const config = await fetchAPI(`/frontend/${pageName}.json`);
        dom.currentViewTitle.innerText = config.title;
        
        dom.mainViewContainer.innerHTML = `
            <div class="view-subtitle-banner">
                <h1>${config.title}</h1>
                <p>${config.subtitle}</p>
            </div>
            <div id="widgets-target"></div>
        `;
        
        renderWidgets(config.widgets, document.getElementById("widgets-target"));
    } catch (e) {
        dom.mainViewContainer.innerHTML = `
            <div class="glass-panel" style="padding:2.5rem; text-align:center;">
                <i class="fa-solid fa-triangle-exclamation" style="font-size:2.5rem; color:var(--danger); margin-bottom:1rem;"></i>
                <h2>Failed to load view</h2>
                <p>${e.message}</p>
            </div>
        `;
    }
}

// ----------------- Dynamic Widget Rendering Engine -----------------

function renderWidgets(widgets, target) {
    widgets.forEach(widget => {
        const widgetWrapper = document.createElement("div");
        
        switch (widget.type) {
            case "metrics":
                widgetWrapper.className = "metrics-grid";
                renderMetricsWidget(widget, widgetWrapper);
                break;
                
            case "layout_split":
                widgetWrapper.className = "grid-cols-12";
                renderSplitLayout(widget, widgetWrapper);
                break;
                
            case "announcements_list":
                widgetWrapper.className = "widget-card glass-panel";
                renderAnnouncementsWidget(widget, widgetWrapper);
                break;
                
            case "students_table":
                widgetWrapper.className = "widget-card glass-panel";
                renderStudentsTable(widget, widgetWrapper);
                break;
                
            case "data_table":
                widgetWrapper.className = "widget-card glass-panel";
                renderDataTable(widget, widgetWrapper);
                break;
                
            case "form":
                widgetWrapper.className = "widget-card glass-panel";
                renderFormWidget(widget, widgetWrapper);
                break;
                
            case "profile_card":
                widgetWrapper.className = "widget-card glass-panel";
                renderProfileCard(widget, widgetWrapper);
                break;
                
            case "attendance_marker_panel":
                widgetWrapper.className = "widget-card glass-panel";
                renderAttendanceMarker(widget, widgetWrapper);
                break;
                
            case "student_assignments_list":
                widgetWrapper.className = "widget-card glass-panel";
                renderStudentAssignments(widget, widgetWrapper);
                break;
                
            case "faculty_submissions_viewer":
                widgetWrapper.className = "widget-card glass-panel";
                renderFacultySubmissionsViewer(widget, widgetWrapper);
                break;
                
            case "timetable_grid":
                widgetWrapper.className = "widget-card glass-panel";
                renderTimetableGrid(widget, widgetWrapper);
                break;
                
            case "chatbot_interface":
                widgetWrapper.className = "widget-card glass-panel";
                renderChatbotInterface(widget, widgetWrapper);
                break;
                
            case "settings_panel":
                widgetWrapper.className = "widget-card glass-panel";
                renderSettingsPanel(widget, widgetWrapper);
                break;
                
            case "notifications_box":
                widgetWrapper.className = "widget-card glass-panel";
                renderNotificationsBox(widget, widgetWrapper);
                break;

            case "conditional_widget":
                if (widget.roles.includes(STATE.user.role)) {
                    renderWidgets(widget.content, target);
                }
                return; // Prevent appending empty wrapper
        }
        
        target.appendChild(widgetWrapper);
    });
}

// 1. Render Metric widgets
async function renderMetricsWidget(widget, container) {
    widget.items.forEach(async (item) => {
        const card = document.createElement("div");
        card.className = "metric-card glass-panel";
        card.innerHTML = `
            <div class="metric-data">
                <p>${item.label}</p>
                <h3 id="${item.id}">...</h3>
            </div>
            <div class="metric-icon-box" style="background:rgba(255,255,255,0.05); color:${item.color || 'var(--primary)'}">
                ${item.icon}
            </div>
        `;
        container.appendChild(card);
        
        // Fetch value asynchronously
        try {
            const res = await fetchAPI(item.endpoint);
            const val = res[item.data_key] !== undefined ? res[item.data_key] : "0";
            document.getElementById(item.id).innerText = `${val}${item.suffix || ''}`;
        } catch (e) {
            document.getElementById(item.id).innerText = "N/A";
        }
    });
}

// 2. Render Split Columns Grid
function renderSplitLayout(widget, container) {
    widget.columns.forEach((col, index) => {
        const colDiv = document.createElement("div");
        colDiv.className = col.width === 8 ? "col-8" : "col-4";
        renderWidgets(col.widgets, colDiv);
        container.appendChild(colDiv);
    });
}

// 3. Render Announcements list notice board
async function renderAnnouncementsWidget(widget, container) {
    container.innerHTML = `<h3 class="widget-card-title">${widget.title}</h3><div class="announcement-list-box">Loading broadcasts...</div>`;
    const listBox = container.querySelector(".announcement-list-box");
    
    try {
        const data = await fetchAPI(widget.endpoint);
        listBox.innerHTML = "";
        
        if (data.length === 0) {
            listBox.innerHTML = `<p class="empty-notifs">No announcements posted on the notice board.</p>`;
            return;
        }
        
        const limit = widget.limit ? data.slice(0, widget.limit) : data;
        
        limit.forEach(ann => {
            const card = document.createElement("div");
            const isAdmin = ann.author_name.toLowerCase() === "admin";
            card.className = `announce-card ${isAdmin ? 'admin-notice' : ''}`;
            
            card.innerHTML = `
                <div class="announce-card-header">
                    <h4>${ann.title}</h4>
                    <span class="announce-badge ${isAdmin ? 'admin' : 'faculty'}">${isAdmin ? 'Admin' : 'Faculty'}</span>
                </div>
                <div class="announce-meta">Posted by: <b>${ann.author_name}</b> | ${ann.created_at}</div>
                <p class="announce-content">${ann.content.replace(/\n/g, '<br>')}</p>
            `;
            
            // Delete button for Admins or authors
            if (STATE.user.role === "Admin" || STATE.user.username === ann.author_name) {
                const deleteBtn = document.createElement("button");
                deleteBtn.className = "btn-danger";
                deleteBtn.style.padding = "0.2rem 0.5rem";
                deleteBtn.style.marginTop = "0.75rem";
                deleteBtn.style.fontSize = "0.75rem";
                deleteBtn.innerHTML = `<i class="fa-solid fa-trash"></i> Delete notice`;
                
                deleteBtn.onclick = async () => {
                    if (confirm("Are you sure you want to delete this announcement?")) {
                        try {
                            await fetchAPI(`/api/announcements/${ann.id}`, { method: "DELETE" });
                            showToast("Announcement deleted.");
                            loadPage(STATE.activePage);
                        } catch (e) {
                            showToast(e.message, "danger");
                        }
                    }
                };
                card.appendChild(deleteBtn);
            }
            listBox.appendChild(card);
        });
    } catch (e) {
        listBox.innerHTML = `<p class="empty-notifs" style="color:var(--danger);">Error loading announcements.</p>`;
    }
}

// 4. Render Students Directory table
async function renderStudentsTable(widget, container) {
    container.innerHTML = `
        <h3 class="widget-card-title">${widget.title}</h3>
        ${widget.searchable ? `
            <div class="search-wrapper">
                <i class="fa-solid fa-magnifying-glass search-icon"></i>
                <input type="text" class="form-control search-control" placeholder="Search directory by name, branch, roll number...">
            </div>
        ` : ''}
        <div class="table-container">
            <table class="data-table">
                <thead>
                    <tr>
                        <th>Roll Number</th>
                        <th>Name</th>
                        <th>Branch</th>
                        <th>Year</th>
                        <th>Registered Date</th>
                        ${STATE.user.role === 'Admin' ? '<th>Actions</th>' : ''}
                    </tr>
                </thead>
                <tbody id="student-table-body">
                    <tr><td colspan="6" style="text-align:center;">Loading directory...</td></tr>
                </tbody>
            </table>
        </div>
    `;
    
    const tbody = container.querySelector("#student-table-body");
    const searchInput = container.querySelector(".search-control");
    
    try {
        let students = await fetchAPI(widget.endpoint);
        if (widget.limit) students = students.slice(0, widget.limit);
        
        function populate(list) {
            tbody.innerHTML = "";
            if (list.length === 0) {
                tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;">No students matched the query.</td></tr>`;
                return;
            }
            
            list.forEach(s => {
                const tr = document.createElement("tr");
                tr.innerHTML = `
                    <td><b>${s.roll_number}</b></td>
                    <td>${s.name}</td>
                    <td>${s.branch}</td>
                    <td>${s.year}</td>
                    <td>${s.created_at.split(" ")[0]}</td>
                    ${STATE.user.role === 'Admin' ? `
                        <td>
                            <button class="btn-danger btn-delete-student" data-roll="${s.roll_number}" style="padding:0.25rem 0.5rem; font-size:0.75rem;"><i class="fa-solid fa-trash"></i></button>
                        </td>
                    ` : ''}
                `;
                
                if (STATE.user.role === 'Admin') {
                    tr.querySelector(".btn-delete-student").onclick = async (e) => {
                        e.stopPropagation();
                        if (confirm(`Delete student roll ${s.roll_number} permanently?`)) {
                            try {
                                await fetchAPI(`/api/students/${s.roll_number}`, { method: "DELETE" });
                                showToast("Student records deleted.");
                                loadPage(STATE.activePage);
                            } catch (e) {
                                showToast(e.message, "danger");
                            }
                        }
                    };
                }
                tbody.appendChild(tr);
            });
        }
        
        populate(students);
        
        if (widget.searchable && searchInput) {
            searchInput.addEventListener("input", () => {
                const query = searchInput.value.toLowerCase();
                const filtered = students.filter(s => 
                    s.name.toLowerCase().includes(query) ||
                    s.roll_number.toLowerCase().includes(query) ||
                    s.branch.toLowerCase().includes(query)
                );
                populate(filtered);
            });
        }
        
    } catch (e) {
        tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; color:var(--danger);">Error loading directory data.</td></tr>`;
    }
}

// 5. Generic Datatable widget
async function renderDataTable(widget, container) {
    container.innerHTML = `<h3 class="widget-card-title">${widget.title}</h3>`;
    const tableDiv = document.createElement("div");
    tableDiv.className = "table-container";
    
    let ths = widget.columns.map(c => `<th>${c.label}</th>`).join("");
    tableDiv.innerHTML = `
        <table class="data-table">
            <thead><tr>${ths}</tr></thead>
            <tbody id="dt-body"><tr><td colspan="${widget.columns.length}" style="text-align:center;">Loading logs...</td></tr></tbody>
        </table>
    `;
    container.appendChild(tableDiv);
    
    const tbody = tableDiv.querySelector("#dt-body");
    
    try {
        const data = await fetchAPI(widget.endpoint);
        tbody.innerHTML = "";
        
        if (data.length === 0) {
            tbody.innerHTML = `<tr><td colspan="${widget.columns.length}" style="text-align:center;">No records available.</td></tr>`;
            return;
        }
        
        data.forEach(item => {
            const tr = document.createElement("tr");
            let rowHtml = "";
            
            widget.columns.forEach(col => {
                const val = item[col.key];
                if (col.badge) {
                    const badgeClass = val.toLowerCase() === "present" || val === "A+" || val === "A" ? "present" : "absent";
                    rowHtml += `<td><span class="badge-status ${badgeClass}">${val}</span></td>`;
                } else {
                    rowHtml += `<td>${val}</td>`;
                }
            });
            
            tr.innerHTML = rowHtml;
            tbody.appendChild(tr);
        });
    } catch (e) {
        tbody.innerHTML = `<tr><td colspan="${widget.columns.length}" style="text-align:center; color:var(--danger);">Error fetching database rows.</td></tr>`;
    }
}

// 6. Dynamic Form builders
async function renderFormWidget(widget, container) {
    container.innerHTML = `<h3 class="widget-card-title">${widget.title}</h3>`;
    
    const form = document.createElement("form");
    form.className = "dynamic-form";
    
    widget.fields.forEach(async (f) => {
        const group = document.createElement("div");
        group.className = "form-group";
        
        let controlHtml = "";
        if (f.type === "select") {
            controlHtml = `<select name="${f.name}" id="form-${f.name}" class="form-control" ${f.required ? 'required' : ''}></select>`;
            group.innerHTML = `<label>${f.label}</label>${controlHtml}`;
            form.appendChild(group);
            
            const selectEl = group.querySelector("select");
            
            if (f.options_endpoint) {
                // Fetch drop options from API dynamically
                try {
                    const data = await fetchAPI(f.options_endpoint);
                    data.forEach(item => {
                        const opt = document.createElement("option");
                        opt.value = item[f.options_value_key];
                        opt.innerText = item[f.options_label_key];
                        selectEl.appendChild(opt);
                    });
                } catch (e) {
                    selectEl.innerHTML = `<option value="">Error loading choices</option>`;
                }
            } else if (f.options) {
                f.options.forEach(opt => {
                    const optEl = document.createElement("option");
                    optEl.value = opt;
                    optEl.innerText = opt;
                    selectEl.appendChild(optEl);
                });
            }
        } else if (f.type === "textarea") {
            controlHtml = `<textarea name="${f.name}" id="form-${f.name}" class="form-control" rows="4" placeholder="${f.placeholder || ''}" ${f.required ? 'required' : ''}></textarea>`;
            group.innerHTML = `<label>${f.label}</label>${controlHtml}`;
            form.appendChild(group);
        } else {
            controlHtml = `<input type="${f.type}" name="${f.name}" id="form-${f.name}" class="form-control" placeholder="${f.placeholder || ''}" ${f.required ? 'required' : ''}>`;
            group.innerHTML = `<label>${f.label}</label>${controlHtml}`;
            form.appendChild(group);
        }
    });

    const submitBtn = document.createElement("button");
    submitBtn.type = "submit";
    submitBtn.className = "btn-primary";
    submitBtn.style.marginTop = "1rem";
    submitBtn.innerText = "Submit Request";
    form.appendChild(submitBtn);
    container.appendChild(form);

    // If load_data_endpoint is defined, pre-fill values (e.g. Profile editing)
    if (widget.load_data_endpoint) {
        try {
            const existing = await fetchAPI(widget.load_data_endpoint);
            widget.fields.forEach(f => {
                const el = form.querySelector(`#form-${f.name}`);
                if (el && existing[f.name] !== undefined) {
                    el.value = existing[f.name];
                }
            });
            // Update action URLs dynamically if roll_number mapping required
            if (widget.submit_url_pattern && existing.roll_number) {
                form.setAttribute("data-action", widget.submit_url_pattern.replace("{roll_number}", existing.roll_number));
            }
        } catch (e) {
            console.warn("Failed to pre-populate form details.");
        }
    }

    form.onsubmit = async (e) => {
        e.preventDefault();
        const payload = {};
        new FormData(form).forEach((val, key) => {
            payload[key] = val;
        });
        
        const actionUrl = form.getAttribute("data-action") || widget.submit_url;
        
        try {
            await fetchAPI(actionUrl, {
                method: widget.submit_method,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });
            
            showToast(widget.success_message || "Action processed successfully.");
            if (widget.redirect_page) {
                loadPage(widget.redirect_page);
            }
        } catch (e) {
            showToast(e.message, "danger");
        }
    };
}

// 7. Profile summary card rendering
async function renderProfileCard(widget, container) {
    container.innerHTML = `<h3 class="widget-card-title">My Portal Profile</h3><div class="profile-loader">Loading profile...</div>`;
    
    let endpoint = STATE.user.role === "Student" ? widget.student_endpoint : widget.faculty_endpoint;
    
    try {
        const details = await fetchAPI(endpoint);
        
        let metaHtml = "";
        if (STATE.user.role === "Student") {
            metaHtml = `
                <div class="profile-detail-item"><label>Roll ID</label><p>${details.roll_number}</p></div>
                <div class="profile-detail-item"><label>Class Year</label><p>${details.year}</p></div>
                <div class="profile-detail-item"><label>Department Branch</label><p>${details.branch}</p></div>
            `;
        } else {
            metaHtml = `
                <div class="profile-detail-item"><label>Faculty Designation</label><p>${details.designation}</p></div>
                <div class="profile-detail-item"><label>Department Sector</label><p>${details.department}</p></div>
            `;
        }
        
        container.innerHTML = `
            <div class="profile-hero">
                <div class="profile-hero-avatar">
                    <i class="fa-solid ${STATE.user.role === 'Student' ? 'fa-user-graduate' : 'fa-user-tie'}"></i>
                </div>
                <div>
                    <h2>${details.name}</h2>
                    <p style="color:var(--primary); font-weight:600;">Role Account: ${STATE.user.role}</p>
                </div>
            </div>
            <div class="profile-details-grid">
                <div class="profile-detail-item"><label>Portal Username</label><p>${STATE.user.username}</p></div>
                ${metaHtml}
                <div class="profile-detail-item"><label>Created At</label><p>${details.created_at.split(" ")[0]}</p></div>
            </div>
        `;
    } catch (e) {
        container.innerHTML = `
            <div style="text-align:center; padding: 2rem 0;">
                <p>Profile detail missing. Complete registration details on registration screens.</p>
            </div>
        `;
    }
}

// 8. Attendance Session roster marker for Faculty
async function renderAttendanceMarker(widget, container) {
    container.innerHTML = `
        <h3 class="widget-card-title">${widget.title}</h3>
        <div class="attendance-marker-header">
            <div class="form-group">
                <label>Subject</label>
                <input type="text" id="att-subject" class="form-control" placeholder="e.g. Artificial Intelligence" required>
            </div>
            <div class="form-group">
                <label>Registry Date</label>
                <input type="date" id="att-date" class="form-control" required>
            </div>
        </div>
        <div class="roster-list">
            <div class="roster-header">
                <div>Roll No</div>
                <div>Name</div>
                <div style="text-align:center;">Status (Present)</div>
            </div>
            <div id="roster-rows-box">Loading classroom directory...</div>
        </div>
        <button id="btn-submit-attendance" class="btn-primary" style="margin-top: 1.5rem;">Submit Registry</button>
    `;
    
    // Set default date to today
    container.querySelector("#att-date").valueAsDate = new Date();
    
    const rowsBox = container.querySelector("#roster-rows-box");
    
    try {
        const students = await fetchAPI(widget.students_endpoint);
        rowsBox.innerHTML = "";
        
        if (students.length === 0) {
            rowsBox.innerHTML = `<div style="text-align:center; padding: 1.5rem; color:var(--text-muted);">No student profiles registered in directories.</div>`;
            return;
        }
        
        students.forEach(s => {
            const div = document.createElement("div");
            div.className = "roster-row";
            div.innerHTML = `
                <div><b>${s.roll_number}</b></div>
                <div>${s.name}</div>
                <div style="text-align:center;">
                    <input type="checkbox" class="roster-check" data-student-id="${s.id}" checked>
                </div>
            `;
            rowsBox.appendChild(div);
        });
        
        container.querySelector("#btn-submit-attendance").onclick = async () => {
            const subject = container.querySelector("#att-subject").value.strip || container.querySelector("#att-subject").value;
            const date = container.querySelector("#att-date").value;
            
            if (!subject) {
                showToast("Subject field is required", "warning");
                return;
            }
            
            const payload = [];
            container.querySelectorAll(".roster-check").forEach(box => {
                payload.push({
                    student_id: parseInt(box.getAttribute("data-student-id")),
                    date: date,
                    status: box.checked ? "Present" : "Absent",
                    subject: subject
                });
            });
            
            try {
                await fetchAPI(widget.submit_url, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(payload)
                });
                showToast("Attendance sheet registered successfully!");
                loadPage("attendance");
            } catch (e) {
                showToast(e.message, "danger");
            }
        };
        
    } catch (e) {
        rowsBox.innerHTML = `<div style="text-align:center; padding: 1.5rem; color:var(--danger);">Error logging directory profiles.</div>`;
    }
}

// 9. Student Homework task lists and file uploads
async function renderStudentAssignments(widget, container) {
    container.innerHTML = `<h3 class="widget-card-title">${widget.title}</h3><div id="assign-cards-box">Loading homework tasks...</div>`;
    const box = container.querySelector("#assign-cards-box");
    
    try {
        const assignments = await fetchAPI(widget.endpoint);
        box.innerHTML = "";
        
        if (assignments.length === 0) {
            box.innerHTML = `<p class="empty-notifs">No campus assignments active at the moment.</p>`;
            return;
        }
        
        assignments.forEach(async (a) => {
            const card = document.createElement("div");
            card.className = "assignment-item-card";
            
            card.innerHTML = `
                <div class="assign-item-header">
                    <h3>${a.title}</h3>
                    <span class="announce-badge faculty">${a.subject}</span>
                </div>
                <div class="assign-item-meta">
                    <span><i class="fa-solid fa-clock"></i> Due: <b>${a.due_date}</b></span>
                    <span>Created: ${a.created_at.split(" ")[0]}</span>
                </div>
                <p class="assign-item-desc">${a.description}</p>
                <div class="assign-item-status-bar" id="sub-status-bar-${a.id}">
                    <span class="text-muted">Loading submission status...</span>
                </div>
            `;
            
            box.appendChild(card);
            
            // Retrieve if student has already submitted for this assignment
            // We can fetch submissions dynamically
            const statusBar = card.querySelector(`#sub-status-bar-${a.id}`);
            
            try {
                // Fetch submissions
                const submissions = await fetchAPI(`/api/assignments/${a.id}/submissions`);
                // Check if current student has a submission in the list
                // To fetch student ID, let's load /api/students/me
                const me = await fetchAPI("/api/students/me");
                const mySub = submissions.find(s => s.student_id === me.id);
                
                if (mySub) {
                    let gradeText = mySub.grade ? `<span class="grade-badge-display">Grade: ${mySub.grade} ${mySub.feedback ? `(${mySub.feedback})` : ''}</span>` : `<span class="badge-status present">Submitted</span>`;
                    statusBar.innerHTML = `
                        <div>
                            <span class="text-muted" style="font-size:0.8rem;">Submitted: ${mySub.submitted_at}</span>
                            <a href="${mySub.file_path.replace(/\\/g, '/')}" target="_blank" style="margin-left:1rem; font-size:0.8rem; color:var(--primary);">Download file</a>
                        </div>
                        ${gradeText}
                    `;
                } else {
                    // Upload button
                    const formHtml = `
                        <div class="upload-btn-wrapper">
                            <button class="btn-upload"><i class="fa-solid fa-upload"></i> Upload PDF/Doc</button>
                            <input type="file" name="file" class="file-uploader" data-assign-id="${a.id}">
                        </div>
                        <span class="text-muted" style="font-size:0.8rem;">Pending submission</span>
                    `;
                    statusBar.innerHTML = formHtml;
                    
                    statusBar.querySelector(".file-uploader").addEventListener("change", async (e) => {
                        const file = e.target.files[0];
                        if (!file) return;
                        
                        const uploadForm = new FormData();
                        uploadForm.append("file", file);
                        
                        try {
                            statusBar.innerHTML = `<span class="text-muted"><i class="fa-solid fa-spinner fa-spin"></i> Uploading document...</span>`;
                            await fetchAPI(widget.upload_url_pattern.replace("{id}", a.id), {
                                method: "POST",
                                body: uploadForm
                            });
                            showToast(`Uploaded '${file.name}' successfully!`);
                            loadPage("assignments");
                        } catch (err) {
                            showToast(err.message, "danger");
                            loadPage("assignments");
                        }
                    });
                }
            } catch (err) {
                statusBar.innerHTML = `<span style="color:var(--danger)">Offline</span>`;
            }
        });
        
    } catch (e) {
        box.innerHTML = `<p class="empty-notifs" style="color:var(--danger);">Error loading coursework tasks.</p>`;
    }
}

// 10. Faculty homework review and grading viewer
async function renderFacultySubmissionsViewer(widget, container) {
    container.innerHTML = `
        <h3 class="widget-card-title">${widget.title}</h3>
        <div class="form-group">
            <label>Select Assignment Task</label>
            <select id="faculty-assign-dropdown" class="form-control">
                <option value="">-- Choose Assignment --</option>
            </select>
        </div>
        <div class="sub-viewer-layout" id="submissions-list-target">
            <p class="empty-notifs">Select an assignment to view student homework copies.</p>
        </div>
    `;
    
    const dropdown = container.querySelector("#faculty-assign-dropdown");
    const listTarget = container.querySelector("#submissions-list-target");
    
    try {
        const assignments = await fetchAPI(widget.assignments_endpoint);
        assignments.forEach(a => {
            const opt = document.createElement("option");
            opt.value = a.id;
            opt.innerText = `${a.subject} - ${a.title}`;
            dropdown.appendChild(opt);
        });
        
        dropdown.addEventListener("change", async () => {
            const assignId = dropdown.value;
            if (!assignId) {
                listTarget.innerHTML = `<p class="empty-notifs">Select an assignment to view student homework copies.</p>`;
                return;
            }
            
            listTarget.innerHTML = `<div style="text-align:center; padding: 2rem;"><div class="loader"></div></div>`;
            
            try {
                const subs = await fetchAPI(widget.submissions_url_pattern.replace("{id}", assignId));
                listTarget.innerHTML = "";
                
                if (subs.length === 0) {
                    listTarget.innerHTML = `<p class="empty-notifs">No submissions uploaded for this task yet.</p>`;
                    return;
                }
                
                subs.forEach(s => {
                    const card = document.createElement("div");
                    card.className = "submission-row-card";
                    
                    let gradeSection = "";
                    if (s.grade) {
                        gradeSection = `<span class="grade-badge-display">Grade: ${s.grade}</span>`;
                    } else {
                        gradeSection = `
                            <button class="btn-primary btn-grade" data-sub-id="${s.id}" style="padding:0.4rem 0.8rem; font-size:0.8rem;">
                                <i class="fa-solid fa-marker"></i> Grade Task
                            </button>
                        `;
                    }
                    
                    card.innerHTML = `
                        <div>
                            <h4 style="font-weight:700;">${s.student_name}</h4>
                            <p class="text-muted" style="font-size:0.8rem;">Roll No: ${s.student_roll}</p>
                        </div>
                        <div>
                            <span class="text-muted" style="font-size:0.8rem;">Submitted: ${s.submitted_at}</span><br>
                            <a href="${s.file_path.replace(/\\/g, '/')}" target="_blank" style="font-size:0.85rem; color:var(--primary); font-weight:600;"><i class="fa-solid fa-file-pdf"></i> Open Submitted Work</a>
                        </div>
                        <div style="text-align:right;">
                            ${gradeSection}
                        </div>
                    `;
                    
                    if (!s.grade) {
                        card.querySelector(".btn-grade").onclick = () => {
                            renderGradingForm(s.id, card, widget.grade_url_pattern);
                        };
                    }
                    listTarget.appendChild(card);
                });
            } catch (err) {
                listTarget.innerHTML = `<p class="empty-notifs" style="color:var(--danger);">Error loading student submissions.</p>`;
            }
        });
        
    } catch (e) {
        console.error(e);
    }
}

function renderGradingForm(subId, cardContainer, gradeUrlPattern) {
    const gradingBox = document.createElement("div");
    gradingBox.className = "sub-grading-panel form-group";
    gradingBox.style.gridColumn = "span 3";
    gradingBox.style.marginTop = "1rem";
    
    gradingBox.innerHTML = `
        <label>Input Grade Marks</label>
        <select class="form-control" id="grade-mark" style="margin-bottom:0.75rem;">
            <option value="A+">A+ (Outstanding)</option>
            <option value="A">A (Excellent)</option>
            <option value="B+">B+ (Good)</option>
            <option value="B">B (Satisfactory)</option>
            <option value="C">C (Pass)</option>
            <option value="F">F (Fail)</option>
        </select>
        <label>Feedback Remarks</label>
        <input type="text" class="form-control" id="grade-feedback" placeholder="Leave descriptive comments..." style="margin-bottom:1rem;">
        <div style="display:flex; gap:0.5rem;">
            <button class="btn-primary" id="btn-submit-grade" style="width:auto;">Submit Marks</button>
            <button class="btn-secondary" id="btn-cancel-grade" style="width:auto;">Cancel</button>
        </div>
    `;
    
    cardContainer.appendChild(gradingBox);
    
    gradingBox.querySelector("#btn-cancel-grade").onclick = () => gradingBox.remove();
    
    gradingBox.querySelector("#btn-submit-grade").onclick = async () => {
        const grade = gradingBox.querySelector("#grade-mark").value;
        const feedback = gradingBox.querySelector("#grade-feedback").value;
        
        try {
            await fetchAPI(gradeUrlPattern.replace("{id}", subId), {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ grade, feedback })
            });
            showToast("Submissions graded successfully.");
            document.getElementById("faculty-assign-dropdown").dispatchEvent(new Event("change"));
        } catch (e) {
            showToast(e.message, "danger");
        }
    };
}

// 11. Timetable Weekly grid
async function renderTimetableGrid(widget, container) {
    container.innerHTML = `<h3 class="widget-card-title">${widget.title}</h3><div class="timetable-responsive">Loading schedule grid...</div>`;
    const respDiv = container.querySelector(".timetable-responsive");
    
    try {
        const data = await fetchAPI(widget.endpoint);
        respDiv.innerHTML = "";
        
        const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
        const timeSlots = ["09:00 - 10:00", "10:15 - 11:15", "11:30 - 12:30", "14:00 - 15:00"];
        
        let headerHtml = "<th>Time Slots</th>" + days.map(d => `<th>${d}</th>`).join("");
        
        let bodyHtml = "";
        timeSlots.forEach(slot => {
            let rowCells = `<td><b>${slot}</b></td>`;
            days.forEach(day => {
                const sessions = data.filter(c => c.day === day && c.time_slot === slot);
                let cellContent = "";
                sessions.forEach(s => {
                    cellContent += `
                        <div class="timetable-cell">
                            <span class="tt-sub">${s.subject}</span>
                            <span class="tt-room"><i class="fa-solid fa-location-dot"></i> ${s.room}</span>
                            <span class="tt-room"><i class="fa-solid fa-user-instructor"></i> ${s.faculty_name}</span>
                        </div>
                    `;
                });
                rowCells += `<td>${cellContent}</td>`;
            });
            bodyHtml += `<tr>${rowCells}</tr>`;
        });
        
        respDiv.innerHTML = `
            <table class="timetable-grid-table">
                <thead><tr>${headerHtml}</tr></thead>
                <tbody>${bodyHtml}</tbody>
            </table>
        `;
    } catch (e) {
        respDiv.innerHTML = `<p class="empty-notifs" style="color:var(--danger);">Error loading class grid timetable.</p>`;
    }
}

// 12. Conversational chatbot terminal widget
function renderChatbotInterface(widget, container) {
    container.innerHTML = `
        <h3 class="widget-card-title">${widget.title}</h3>
        <div class="chat-container">
            <div class="chat-messages" id="chat-logs">
                <div class="chat-msg bot">
                    <span>Hello! I am your Smart Campus Assistant. How can I help you today?</span>
                    <span class="chat-msg-time">${new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                </div>
            </div>
            <form id="chat-form-box" class="chat-input-bar">
                <input type="text" id="chat-input" class="form-control" placeholder="${widget.placeholder || ''}" required autocomplete="off">
                <button type="submit" class="btn-primary" style="width:auto; padding:0 1.5rem;"><i class="fa-solid fa-paper-plane"></i></button>
            </form>
        </div>
    `;
    
    const logs = container.querySelector("#chat-logs");
    const input = container.querySelector("#chat-input");
    const chatForm = container.querySelector("#chat-form-box");
    
    chatForm.onsubmit = async (e) => {
        e.preventDefault();
        const msg = input.value.trim();
        if (!msg) return;
        
        input.value = "";
        
        // Append user bubble
        appendChatBubble("user", msg);
        
        // Loader bubble
        const botLoader = appendChatBubble("bot", `<i class="fa-solid fa-spinner fa-spin"></i> Typing response...`);
        
        try {
            const data = await fetchAPI(widget.submit_url, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ message: msg })
            });
            botLoader.innerHTML = `<span>${data.response.replace(/\n/g, '<br>')}</span><span class="chat-msg-time">${new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>`;
        } catch (err) {
            botLoader.innerHTML = `<span>Sorry, the chatbot service is temporarily offline. Please check back shortly!</span>`;
        }
    };
    
    function appendChatBubble(sender, text) {
        const bubble = document.createElement("div");
        bubble.className = `chat-msg ${sender}`;
        bubble.innerHTML = `
            <span>${text}</span>
            <span class="chat-msg-time">${new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
        `;
        logs.appendChild(bubble);
        logs.scrollTop = logs.scrollHeight;
        return bubble;
    }
}

// 13. Settings custom configuration panels
function renderSettingsPanel(widget, container) {
    container.innerHTML = `<h3 class="widget-card-title">${widget.title}</h3>`;
    
    widget.options.forEach(opt => {
        const row = document.createElement("div");
        row.className = "setting-row";
        
        let controlHtml = "";
        if (opt.type === "select") {
            const optionsHtml = opt.options.map(o => `<option value="${o}" ${STATE.theme === o ? 'selected' : ''}>${o}</option>`).join("");
            controlHtml = `
                <select class="form-control setting-control" id="setting-${opt.name}" style="max-width:200px;">
                    ${optionsHtml}
                </select>
            `;
        } else if (opt.type === "boolean") {
            controlHtml = `
                <input type="checkbox" id="setting-${opt.name}" class="roster-check setting-control" checked style="width:20px; height:20px;">
            `;
        }
        
        row.innerHTML = `
            <div class="setting-info">
                <h4>${opt.label}</h4>
                <p>Modify portal layout configurations</p>
            </div>
            <div>${controlHtml}</div>
        `;
        
        container.appendChild(row);
        
        // Theme settings changer
        if (opt.name === "portal_theme") {
            row.querySelector("select").addEventListener("change", (e) => {
                const selected = e.target.value;
                STATE.theme = selected;
                localStorage.setItem("theme", selected);
                showToast(`Theme switched to '${selected}'!`);
            });
        }
    });
}

// 14. Dashboard notifications listing
async function renderNotificationsBox(widget, container) {
    container.innerHTML = `<h3 class="widget-card-title">${widget.title}</h3><div id="notif-box-list" class="notif-list-container">Loading inbox...</div>`;
    const box = container.querySelector("#notif-box-list");
    
    try {
        const data = await fetchAPI(widget.endpoint);
        box.innerHTML = "";
        
        if (data.length === 0) {
            box.innerHTML = `<p class="empty-notifs">Your alert inbox is completely clear.</p>`;
            return;
        }
        
        const sliceData = widget.limit ? data.slice(0, widget.limit) : data;
        sliceData.forEach(item => {
            const div = document.createElement("div");
            div.className = `notif-item ${item.is_read === 0 ? 'unread' : ''}`;
            
            div.innerHTML = `
                <h4>${item.title}</h4>
                <p>${item.message}</p>
                <span class="notif-time">${item.created_at}</span>
            `;
            
            div.onclick = async () => {
                if (item.is_read === 0) {
                    try {
                        await fetchAPI(`/api/notifications/${item.id}/read`, { method: "POST" });
                        pollNotifications();
                        loadPage(STATE.activePage);
                    } catch (e) {}
                }
            };
            box.appendChild(div);
        });
    } catch (e) {
        box.innerHTML = `<p class="empty-notifs">Error fetching notification alerts.</p>`;
    }
}

// ----------------- Notification Polling Manager -----------------
async function pollNotifications() {
    if (!STATE.token) return;
    try {
        const list = await fetchAPI("/api/notifications");
        STATE.notifications = list;
        
        // Count unreads
        const unreadCount = list.filter(n => n.is_read === 0).length;
        if (unreadCount > 0) {
            dom.notifBadge.innerText = unreadCount;
            dom.notifBadge.classList.remove("hidden");
        } else {
            dom.notifBadge.classList.add("hidden");
        }
        
        // Render dropdown rows
        dom.notifListContainer.innerHTML = "";
        if (list.length === 0) {
            dom.notifListContainer.innerHTML = `<p class="empty-notifs">No notifications</p>`;
            return;
        }
        
        list.slice(0, 5).forEach(item => {
            const div = document.createElement("div");
            div.className = `notif-item ${item.is_read === 0 ? 'unread' : ''}`;
            div.innerHTML = `
                <h4>${item.title}</h4>
                <p>${item.message}</p>
                <span class="notif-time">${item.created_at}</span>
            `;
            
            div.onclick = async (e) => {
                e.stopPropagation();
                if (item.is_read === 0) {
                    try {
                        await fetchAPI(`/api/notifications/${item.id}/read`, { method: "POST" });
                        pollNotifications();
                        loadPage(STATE.activePage);
                    } catch (err) {}
                }
            };
            
            dom.notifListContainer.appendChild(div);
        });
    } catch (e) {
        console.warn("Notifications sync failed.");
    }
}

async function clearNotifications() {
    // Post reads for all unread items
    const unreads = STATE.notifications.filter(n => n.is_read === 0);
    for (let u of unreads) {
        try {
            await fetch( `/api/notifications/${u.id}/read`, {
                method: "POST",
                headers: { "Authorization": `Bearer ${STATE.token}` }
            });
        } catch (e) {}
    }
    showToast("All notifications cleared!");
    pollNotifications();
    if (STATE.activePage === "dashboard") {
        loadPage("dashboard");
    }
}
