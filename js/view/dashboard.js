const API_URL = "http://localhost:3000/users";
const currentUser = JSON.parse(sessionStorage.getItem('currentUser'));

// Variables for paging and filters
let currentPage = 1;
const tasksPerPage = 5;
let dashboardFilter = 'All'; // Current filter status

document.addEventListener('DOMContentLoaded', () => {
    if (!currentUser) return window.location.href = "index.html";

    renderHeader();
    renderDashboard();

    const buttons = {
        'menu-dashboard': () => {
            dashboardFilter = 'All';
            setActiveLink('menu-dashboard');
            renderDashboard();
        },
        'menu-tasks': () => {
            currentPage = 1;
            setActiveLink('menu-tasks');
            renderMyTasks();
        },
        'menu-profile': () => {
            setActiveLink('menu-profile');
            renderAdminProfile();
        }
    };

    Object.keys(buttons).forEach(id => {
        const btn = document.getElementById(id);
        if (btn) {
            btn.onclick = (e) => {
                e.preventDefault();
                buttons[id]();
            };
        }
    });

    const taskForm = document.getElementById('form-new-task');
    if (taskForm) {
        taskForm.onsubmit = async (e) => {
            e.preventDefault();
            const userId = document.getElementById('task-assignee').value;
            const newTask = {
                id: Date.now(),
                title: document.getElementById('task-title').value,
                category: document.getElementById('task-category').value,
                priority: document.getElementById('task-priority').value,
                date: document.getElementById('task-date').value,
                status: 'Pending'
            };
            await addOrUpdateTask(userId, newTask);
            bootstrap.Modal.getInstance(document.getElementById('taskModal')).hide();
            e.target.reset();
            const activeId = document.querySelector('.nav-link.active').id;
            activeId === 'menu-tasks' ? renderMyTasks() : renderDashboard();
        };
    }
});

// SEARCH AND FILTER LOGIC
window.filterDashboard = (status) => {
    dashboardFilter = status;
    renderDashboard();
};

window.searchDashboard = (query) => {
    const rows = document.querySelectorAll('#dashboard-table-body tr');
    const q = query.toLowerCase();
    rows.forEach(row => {
        const text = row.innerText.toLowerCase();
        row.style.display = text.includes(q) ? '' : 'none';
    });
};

// Specific search function for My Tasks
window.searchMyTasks = (query) => {
    const rows = document.querySelectorAll('#mytasks-table-body tr');
    const q = query.toLowerCase();
    rows.forEach(row => {
        const text = row.innerText.toLowerCase();
        row.style.display = text.includes(q) ? '' : 'none';
    });
};

// DASHBOARD
async function renderDashboard() {
    const res = await fetch(API_URL);
    const users = await res.json();
    const content = document.getElementById('content-area');

    let total = 0, completed = 0, inProgress = 0;
    users.forEach(u => {
        (u.complexTasks || []).forEach(t => {
            total++;
            if (t.status === 'Completed') completed++;
            if (t.status === 'In Progress') inProgress++;
        });
    });
    content.innerHTML = `
        <div class="d-flex justify-content-between align-items-center mb-4">
            <div>
                <h2 class="fw-bold m-0">Task Manager</h2>
                <p class="text-muted small">Overview of your current academic performance tasks.</p>
            </div>
            <button class="btn btn-primary px-4 fw-bold shadow-sm" onclick="openNewTask()">
                <i class="bi bi-plus-lg me-2"></i> New Task
            </button>
        </div>

        <div class="row g-3 mb-4">
            ${renderMetric("Total Tasks", total, "bi-layers", "bg-primary text-white")}
            ${renderMetric("In Progress", inProgress, "bi-clock-history", "bg-info text-white")}
            ${renderMetric("Completed", completed, "bi-check-circle", "bg-success text-white")}
            ${renderMetric("Efficiency", total > 0 ? Math.round((completed / total) * 100) + '%' : '0%', "bi-graph-up", "bg-warning text-dark")}
        </div>

        <div class="card border-0 shadow-sm rounded-3">
            <div class="p-3 bg-white border-bottom d-flex justify-content-between align-items-center flex-wrap gap-3">
                <div class="input-group" style="max-width: 350px;">
                    <span class="input-group-text bg-white border-end-0 text-muted"><i class="bi bi-search"></i></span>
                    <input type="text" class="form-control border-start-0 ps-0" placeholder="Search tasks..." onkeyup="searchDashboard(this.value)">
                </div>
                <div class="btn-group shadow-sm">
                    <button class="btn btn-sm ${dashboardFilter === 'All' ? 'btn-dark' : 'btn-outline-secondary'}" onclick="filterDashboard('All')">All Tasks</button>
                    <button class="btn btn-sm ${dashboardFilter === 'Pending' ? 'btn-dark' : 'btn-outline-secondary'}" onclick="filterDashboard('Pending')">Pending</button>
                    <button class="btn btn-sm ${dashboardFilter === 'Completed' ? 'btn-dark' : 'btn-outline-secondary'}" onclick="filterDashboard('Completed')">Completed</button>
                </div>
            </div>
            <div class="table-responsive">
                <table class="table mb-0 align-middle table-hover">
                    <thead class="bg-light text-muted small">
                        <tr>
                            <th class="ps-4">TASK NAME</th>
                            <th>ASSIGNEE</th>
                            <th>STATUS</th>
                            <th>Priority</th>
                            <th>Due Date</th>
                            <th class="text-end pe-4">ACTIONS</th>
                        </tr>
                    </thead>
                    <tbody id="dashboard-table-body">${renderSimpleRows(users)}</tbody>
                </table>
            </div>
        </div>`;
}

// MY TASKS (WITH METRICS AND SEARCH ENGINE ACCORDING TO IMAGE)
async function renderMyTasks() {
    const res = await fetch(API_URL);
    const users = await res.json();
    const content = document.getElementById('content-area');

    let allTasks = [];
    users.forEach(u => (u.complexTasks || []).forEach(t => allTasks.push({ ...t, userId: u.id })));

    // Calculations for higher metrics
    const total = allTasks.length;
    const completed = allTasks.filter(t => t.status === 'Completed').length;
    const inProgress = allTasks.filter(t => t.status === 'In Progress').length;
    const pending = allTasks.filter(t => t.status === 'Pending').length;

    const indexOfLastTask = currentPage * tasksPerPage;
    const indexOfFirstTask = indexOfLastTask - tasksPerPage;
    const currentTasks = allTasks.slice(indexOfFirstTask, indexOfLastTask);
    const totalPages = Math.ceil(allTasks.length / tasksPerPage);

    content.innerHTML = `
        <div class="d-flex justify-content-between align-items-center mb-4">
            <div>
                <h2 class="fw-bold m-0">Task Management</h2>
                <p class="text-muted small">View, edit, and organize all academic tasks in one place.</p>
            </div>
            <button class="btn btn-primary px-4 fw-bold shadow-sm" onclick="openNewTask()">
                <i class="bi bi-plus-lg me-2"></i> New Task
            </button>
        </div>

        <div class="row g-3 mb-4">
            ${renderMetric("Total Tasks", total, "bi-layers", "bg-white text-primary", true)}
            ${renderMetric("In Progress", inProgress, "bi-clock-history", "bg-white text-info", true)}
            ${renderMetric("Completed", completed, "bi-check-circle", "bg-white text-success", true)}
            ${renderMetric("Pending Review", pending, "bi-exclamation-circle", "bg-white text-danger", true)}
        </div>

        <div class="card border-0 shadow-sm rounded-3">
            <div class="p-3 bg-white border-bottom">
                <div class="input-group" style="max-width: 350px;">
                    <span class="input-group-text bg-white border-end-0 text-muted"><i class="bi bi-search"></i></span>
                    <input type="text" class="form-control border-start-0 ps-0" placeholder="Search by title, ID, or tag..." onkeyup="searchMyTasks(this.value)">
                </div>
            </div>

            <div class="table-responsive">
                <table class="table table-hover align-middle mb-0">
                    <thead class="bg-light text-muted small">
                        <tr>
                            <th class="ps-4" style="width: 40px;"><input type="checkbox" class="form-check-input"></th>
                            <th>TASK NAME</th>
                            <th>CATEGORY</th>
                            <th>PRIORITY</th>
                            <th>STATUS</th>
                        </tr>
                    </thead>
                    <tbody id="mytasks-table-body">
                        ${currentTasks.map(t => renderTaskRow(t)).join('')}
                    </tbody>
                </table>
            </div>
            
            <div class="p-3 bg-white d-flex justify-content-between align-items-center border-top">
                <span class="text-muted small">Showing ${indexOfFirstTask + 1} to ${Math.min(indexOfLastTask, allTasks.length)} of ${allTasks.length} results</span>
                <nav><ul class="pagination pagination-sm mb-0">
                    <li class="page-item ${currentPage === 1 ? 'disabled' : ''}"><a class="page-link" href="#" onclick="changePage(${currentPage - 1})">Previous</a></li>
                    ${Array.from({ length: totalPages }, (_, i) => i + 1).map(p => `
                        <li class="page-item ${currentPage === p ? 'active' : ''}"><a class="page-link" href="#" onclick="changePage(${p})">${p}</a></li>
                    `).join('')}
                    <li class="page-item ${currentPage === totalPages ? 'disabled' : ''}"><a class="page-link" href="#" onclick="changePage(${currentPage + 1})">Next</a></li>
                </ul></nav>
            </div>
        </div>`;
}

// REST OF FUNCTIONS (NO CHANGES)

function renderSimpleRows(users) {
    let html = '';
    users.forEach(u => {
        (u.complexTasks || []).forEach(t => {
            if (dashboardFilter !== 'All' && t.status !== dashboardFilter) return;
            const statusClass = t.status === 'Completed' ? 'bg-success-subtle text-success' : t.status === 'In Progress' ? 'bg-primary-subtle text-primary' : 'bg-warning-subtle text-warning';
            html += `
            <tr>
                <td class="ps-4"><div class="fw-bold text-dark small">${t.title}</div><div class="text-muted tiny">ID: #TASK-${t.id.toString().slice(-4)}</div></td>
                <td><div class="d-flex align-items-center"><img src="https://i.pravatar.cc/150?u=${u.id}" class="rounded-circle me-2" width="24"><span class="small">${u.fullName}</span></div></td>
                <td><span class="badge ${statusClass} rounded-pill px-3" style="font-size: 0.7rem;">${t.status}</span></td>
                <td>
                    <i class="bi bi-circle-fill ${t.priority === 'High' ? 'text-danger' : 'text-warning'} me-2" style="font-size: 0.5rem;"></i>
                        <span class="small">
                        ${t.priority}
                    </span>
                </td>
                <td>${u.date}</td>
                <td class="text-end pe-4">
                    <button class="btn btn-sm text-muted" onclick="editTask('${u.id}', ${t.id})"><i class="bi bi-pencil"></i></button>
                    <button class="btn btn-sm text-danger" onclick="deleteTask('${u.id}', ${t.id})"><i class="bi bi-trash"></i></button>
                </td>
            </tr>`;
        });
    });
    return html || '<tr><td colspan="4" class="text-center py-4 text-muted small">No tasks found</td></tr>';
}

function setActiveLink(id) {
    document.querySelectorAll('.nav-link').forEach(link => link.classList.remove('active'));
    const activeBtn = document.getElementById(id);
    if (activeBtn) activeBtn.classList.add('active');
    document.getElementById('breadcrumb-text').innerText = activeBtn.innerText.trim();
}

async function addOrUpdateTask(userId, task) {
    const res = await fetch(`${API_URL}/${userId}`);
    const user = await res.json();
    const tasks = user.complexTasks || [];
    const index = tasks.findIndex(t => t.id === task.id);
    index !== -1 ? tasks[index] = task : tasks.push(task);

    await Swal.fire({
        icon: 'success',
        title: 'Updated',
        showConfirmButton: false,
        timer: 1000
    });

    await fetch(`${API_URL}/${userId}`, {
        method: 'PATCH',
        headers: {
            'Content-Type': 'application/json'
        }, body: JSON.stringify({ complexTasks: tasks })
    })
}

window.editTask = async (userId, taskId) => {
    const res = await fetch(`${API_URL}/${userId}`);
    const user = await res.json();
    const task = user.complexTasks.find(t => t.id === taskId);
    const { value: formValues } = await Swal.fire({
        title: 'Edit Task',
        html: `<input id="swal-title" class="form-control mb-2" value="${task.title}">
            <select id="swal-status" class="form-select"><option value="In Progress">In Progress</option><option value="Completed">Completed</option><option value="Pending">Pending</option></select>`,
        preConfirm: () => ({ ...task, title: document.getElementById('swal-title').value, status: document.getElementById('swal-status').value })
    });
    if (formValues) { await addOrUpdateTask(userId, formValues); renderDashboard(); }
};

window.deleteTask = async (userId, taskId) => {
    const result = await Swal.fire({ title: 'Are you sure?', icon: 'warning', showCancelButton: true });
    if (result.isConfirmed) {
        const res = await fetch(`${API_URL}/${userId}`);
        const user = await res.json();
        const filtered = user.complexTasks.filter(t => t.id !== taskId);
        await fetch(`${API_URL}/${userId}`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json'
            }, body: JSON.stringify({ complexTasks: filtered })
        });
        renderDashboard();
    }
};

async function renderAdminProfile() {
    const res = await fetch(`${API_URL}/${currentUser.id}`);
    const admin = await res.json();
    const content = document.getElementById('content-area');
    content.innerHTML = `
    <div class="container-fluid py-2">
        <h2 class="fw-bold mb-4">My Profile</h2>
        <div class="row g-4">
            <div class="col-md-4">
                <div class="card border-0 shadow-sm text-center p-4 rounded-4 bg-white">
                    <div class="mx-auto rounded-circle overflow-hidden mb-3 border border-5 border-white shadow-sm" style="width: 150px; height: 150px;">
                        <img src="https://i.pravatar.cc/300?u=${admin.id}" class="w-100 h-100 object-fit-cover">
                    </div>
                    <h3 class="fw-bold mb-1">${admin.fullName}</h3>
                    <span class="badge bg-primary rounded-pill mb-4 px-3 py-2 text-uppercase">System Admin</span>
                    <div class="bg-light p-2 rounded-3 border mb-4 text-muted small">${admin.email}</div>
                        <div class="border-top pt-3">
                            <div class="h3 fw-bold mb-0">${admin.complexTasks?.length || 0}</div>
                                <div class="text-muted small fw-bold">Tasks</div>
                            </div>
                        </div>
                    </div>
                    <div class="col-md-8">
                        <div class="card border-0 shadow-sm p-5 rounded-4 bg-white">
                            <div class="d-flex justify-content-between align-items-center mb-4">
                                <h4 class="fw-bold m-0">Personal Information</h4>
                                <button class="btn btn-sm btn-outline-dark rounded-3 px-3">
                                    <i class="bi bi-pencil me-2"></i>Edit Profile
                                </button>
                            </div>
                            <div class="row g-4">${renderInfoItem("Full Name", admin.fullName)}${renderInfoItem("Employee ID", "CZ-" + admin.id.toString().toUpperCase().slice(0, 6))}${renderInfoItem("Phone", admin.phone || "+1 (555) 123-4567")}
                                <div class="col-md-6">
                                    <label class="text-muted small fw-bold d-block mb-1">Department</label>
                                    <div>
                                        <span class="badge px-3 py-2 fs-6 fw-bold" style="background-color: #FFB300; color: #000; border-radius: 8px;">${admin.department || 'Computer Science'}</span>
                                        </div>
                                    </div>
                                    ${renderInfoItem("Role Level", "Senior Administrator")}${renderInfoItem("Join Date", admin.date || "September 14, 2020")}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>`;
}

function renderTaskRow(t) {
    const statusClass = t.status === 'Completed' ? 'bg-success-subtle text-success' : t.status === 'In Progress' ? 'bg-primary-subtle text-primary' : 'bg-warning-subtle text-warning';
    return `
    <tr>
        <td class="ps-4">
            <input type="checkbox" class="form-check-input">
        </td>
        <td>
            <div class="fw-bold text-dark mb-0">
                ${t.title}
            </div>
            <div class="text-muted tiny">
                ID: #TASK-${t.id.toString().slice(-4)}
            </div>
        </td>
        <td>
            <span class="badge bg-light text-dark border fw-normal px-2">
                ${t.category}
            </span>
        </td>
        <td>
            <i class="bi bi-circle-fill ${t.priority === 'High' ? 'text-danger' : 'text-warning'} me-2" style="font-size: 0.5rem;"></i>
            <span class="small">
                ${t.priority}
            </span>
        </td>
        <td>
            <span class="badge ${statusClass} rounded-pill px-3">
                ${t.status}
            </span>
        </td>
    </tr>`;
}

function renderMetric(title, value, icon, color, isWhiteCard = false) {
    const iconBg = isWhiteCard ? 'bg-light' : '';
    return `<div class="col-md-3">
        <div class="metric-card shadow-sm bg-white p-3 rounded-3 border">
            <div class="d-flex justify-content-between align-items-start">
                <div>
                    <p class="text-muted small fw-bold mb-1">${title}</p>
                    <h3 class="fw-bold mb-0">${value}</h3>
                </div>
                <div class="icon-circle ${color} ${iconBg} p-2 rounded" style="width:40px; height:40px; display:flex; align-items:center; justify-content:center;">
                    <i class="bi ${icon}"></i>
                </div>
            </div>
        </div>
    </div>`;
}

function renderInfoItem(label, value) {
    return `<div class="col-md-6"><label class="text-muted small fw-bold d-block mb-1">${label}</label><div class="fs-5 fw-semibold">${value}</div></div>`;
}

function renderHeader() {
    const userInfo = document.getElementById('header-user-info');
    if (userInfo) userInfo.innerHTML = `
    <div class="text-end d-none d-md-block">
        <div style="cursor: pointer;" class="fw-bold small">${currentUser.fullName}</div>
        <div style="cursor: pointer;" class="text-muted tiny">${currentUser.role}</div>
    </div>
    <img src="https://i.pravatar.cc/150?u=${currentUser.id}" style="cursor: pointer;" class="rounded-circle border ms-2" width="38">
    <i class="bi bi-box-arrow-right text-danger fs-4 ms-2 cursor-pointer" style="cursor: pointer;" onclick="logout()"></i>`;
}

window.changePage = (page) => { currentPage = page; renderMyTasks(); };
window.logout = () => { sessionStorage.removeItem('currentUser'); window.location.href = "index.html"; };
window.openNewTask = async () => {
    const res = await fetch(API_URL);
    const users = await res.json();
    document.getElementById('task-assignee').innerHTML = users.filter(u => u.role !== 'admin').map(u => `<option value="${u.id}">${u.fullName}</option>`).join('');
    new bootstrap.Modal(document.getElementById('taskModal')).show();
};