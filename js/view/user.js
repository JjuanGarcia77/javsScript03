const API_URL = "http://localhost:3000/users"; //we create a variable for database simulation with JSON -SERVER

document.addEventListener('DOMContentLoaded', () => {
    let currentUser = JSON.parse(sessionStorage.getItem('currentUser'));

    if (!currentUser) {
        window.location.href = "index.html";
        return;
    }

    /*

    we call lod id and create an asynchronous function and then call the api with the featch and url.
    of the api and then we edit and synchronize
    with the editor and save the information data
    */

    const mainContent = document.getElementById('main-content');
    const sidebarUser = document.getElementById('sidebar-user');
    const headerUser = document.getElementById('header-user');

    // synchronization with the editor
    async function syncUserData() {
        try {
            const res = await fetch(`${API_URL}/${currentUser.id}`);
            const freshData = await res.json();
            sessionStorage.setItem('currentUser', JSON.stringify(freshData));
            currentUser = freshData;
        } catch (error) {
            console.error("Error sincronizando datos:", error);
        }
    }

    // PROFILE MANAGEMENT (EDIT)synchronization with the editor
    window.fillUserInfo = async function() {
        const { value: formValues } = await Swal.fire({
            title: 'Edit Your Profile',
            html: `
                <div class="text-start p-2">
                    <label class="form-label fw-bold small text-muted">Full Name</label>
                    <input id="swal-name" class="form-control mb-3" value="${currentUser.fullName || ''}">
                    <label class="form-label fw-bold small text-muted">Phone</label>
                    <input id="swal-phone" class="form-control mb-3" value="${currentUser.phone || ''}">
                    <label class="form-label fw-bold small text-muted">Department</label>
                    <input id="swal-department" class="form-control mb-3" value="${currentUser.department || ''}">
                    <label class="form-label fw-bold small text-muted">Level</label>
                    <input id="swal-level" class="form-control mb-3" value="${currentUser.level || ''}">
                </div>`,
            showCancelButton: true,
            confirmButtonText: 'Save Changes',
            preConfirm: () => ({
                fullName: document.getElementById('swal-name').value.trim(),
                phone: document.getElementById('swal-phone').value.trim(),
                department: document.getElementById('swal-department').value.trim(),
                level: document.getElementById('swal-level').value.trim()
            })
        });

        if (formValues) {
            const response = await fetch(`${API_URL}/${currentUser.id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formValues)
            });

            if (response.ok) {
                await syncUserData(); // We update the local variable
                Swal.fire('Updated!', 'Your profile has been updated.', 'success');
                renderAll(); // Refreshes the entire interface
            }
        }
    };

    //ADMINISTRATOR FUNCTIONS
    window.assignTask = async function() {
        const res = await fetch(API_URL);
        const users = await res.json();
        const userOptions = users
            .filter(u => u.role !== 'admin')
            .map(u => `<option value="${u.id}">${u.fullName}</option>`).join('');

        const { value: formValues } = await Swal.fire({
            title: 'Assign New Task',
            html: `
                <select id="task-user" class="form-select mb-3">${userOptions}</select>
                <input id="task-desc" class="form-control" placeholder="Describe the task...">
            `,
            showCancelButton: true,
            preConfirm: () => ({
                userId: document.getElementById('task-user').value,
                title: document.getElementById('task-desc').value
            })
        });

        if (formValues && formValues.title) {
            const targetUser = users.find(u => u.id == formValues.userId);
            const newTask = {
                id: Date.now(),
                title: formValues.title,
                priority: "Medium",
                date: new Date().toISOString().split('T')[0],
                status: "In Progress"
            };

            const updatedTasks = targetUser.complexTasks ? [...targetUser.complexTasks, newTask] : [newTask];

            await fetch(`${API_URL}/${formValues.userId}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ complexTasks: updatedTasks })
            });

            Swal.fire('Success', 'Task assigned!', 'success');
            renderAdminDashboard();
        }
    };

    window.renderAdminDashboard = async function() {
        const res = await fetch(API_URL);
        const users = await res.json();
        const targetUsers = users.filter(u => u.role !== 'admin');

        mainContent.innerHTML = `
            <div class="d-flex justify-content-between align-items-center mb-4">
                <h2 class="fw-bold">Admin Dashboard</h2>
                <button class="btn btn-dark" onclick="assignTask()">+ Assign Task</button>
            </div>
            <div class="row">
                ${targetUsers.map(u => `
                    <div class="col-md-6 mb-3">
                        <div class="card border-0 shadow-sm p-3">
                            <h6 class="fw-bold text-primary">${u.fullName}</h6>
                            <p class="small text-muted mb-2">${u.email}</p>
                            <ul class="list-group list-group-flush small">
                                ${u.complexTasks?.map(t => `<li class="list-group-item px-0 py-1">● ${t.title} <span class="badge bg-light text-dark float-end">${t.status}</span></li>`).join('') || 'No tasks'}
                            </ul>
                        </div>
                    </div>
                `).join('')}
            </div>`;
    };

    // USER FUNCTIONS (TASKS AND PROFILE)
    window.toggleTaskStatus = async function(taskId) {
        const tasks = currentUser.complexTasks.map(t => {
            if (t.id === taskId) {
                t.status = t.status === "Completed" ? "In Progress" : "Completed";
            }
            return t;
        });

        await fetch(`${API_URL}/${currentUser.id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ complexTasks: tasks })
        });
        
        await syncUserData();
        renderTasksView();
    };

    window.renderTasksView = async () => {
        await syncUserData(); // Sync to see what the admin assigned
        mainContent.innerHTML = `
            <h2 class="fw-bold mb-4">My Tasks</h2>
            <div class="card border-0 shadow-sm">
                <div class="list-group list-group-flush">
                    ${currentUser.complexTasks?.map(t => `
                        <label class="list-group-item d-flex gap-3 align-items-center p-3">
                            <input class="form-check-input flex-shrink-0" type="checkbox" 
                                ${t.status === 'Completed' ? 'checked' : ''} 
                                onchange="toggleTaskStatus(${t.id})">
                            <div class="${t.status === 'Completed' ? 'text-decoration-line-through text-muted' : ''}">
                                <div class="fw-bold">${t.title}</div>
                                <div class="tiny text-muted">${t.priority} - ${t.date}</div>
                            </div>
                        </label>
                    `).join('') || "<div class='p-4'>No tasks found.</div>"}
                </div>
            </div>`;
    };

    window.renderProfile = async function() {
        await syncUserData();
        mainContent.innerHTML = `
            <h2 class="fw-bold mb-4">My Profile</h2>
            <div class="row g-4">
                <div class="col-md-7">
                    <div class="card border-0 shadow-sm p-4">
                        <div class="d-flex justify-content-between align-items-center mb-3">
                            <h5 class="fw-bold m-0">Personal information (Fill out the other fields, click edit)</h5>
                            <button class="btn btn-sm btn-primary" onclick="fillUserInfo()"><i class="bi bi-pencil-square"></i> Edit</button>
                        </div>
                        <hr>
                        <div class="row">
                            <div class="col-6 mb-3"><strong>Name:</strong><br>${currentUser.fullName}</div>
                            <div class="col-6 mb-3"><strong>Department:</strong><br>${currentUser.department || 'N/A'}</div>
                            <div class="col-6 mb-3"><strong>Role:</strong><br>${currentUser.role || 'User'}</div>
                            <div class="col-6 mb-3"><strong>Join Date:</strong><br>${currentUser.date || 'N/A'}</div>
                        </div>
                    </div>
                </div>
                <div class="col-md-5">
                    <div class="card border-0 shadow-sm p-4">
                        <h5 class="fw-bold mb-3">Recent Status</h5>
                        <p>Total Tasks: ${currentUser.complexTasks?.length || 0}</p>
                    </div>
                </div>
            </div>`;
    };

    // NAVIGATION AND RENDER
    window.logout = () => {
        sessionStorage.removeItem('currentUser');
        window.location.href = "index.html";
    };

    function renderSidebarFooter() {
        sidebarUser.innerHTML = `
            <img src="https://i.pravatar.cc/150?u=${currentUser.id}" class="rounded-circle me-2" width="35">
            <div class="lh-1">
                <div class="fw-bold small text-truncate" style="max-width: 120px;">${currentUser.fullName}</div>
                <span class="text-muted tiny">${currentUser.role || 'User'}</span>
            </div>`;
    }

    function renderHeader() {
        headerUser.innerHTML = `
            <div class="d-flex align-items-center gap-2">
                <span class="fw-bold d-none d-md-block">${currentUser.fullName}</span>
                <img src="https://i.pravatar.cc/150?u=${currentUser.id}" class="rounded-circle" width="32">
                <button class="btn btn-sm btn-outline-danger border-0" onclick="logout()"><i class="bi bi-box-arrow-right"></i></button>
            </div>`;
    }

    function renderAll() {
        renderSidebarFooter();
        renderHeader();
        if (currentUser.role === 'admin') renderAdminDashboard();
        else renderProfile();
    }

    document.getElementById('menu-profile').onclick = (e) => { 
        e.preventDefault(); 
        if(currentUser.role === 'admin') renderAdminDashboard(); else renderProfile(); 
    };
    document.getElementById('menu-tasks').onclick = (e) => { e.preventDefault(); renderTasksView(); };

    renderAll();
});