const API_URL = '/api';
const token = localStorage.getItem('adminToken');
const currentPath = window.location.pathname;

if (!token && !currentPath.includes('login.html')) {
    window.location.href = 'login.html';
}

if (token && currentPath.includes('login.html')) {
    window.location.href = 'index.html';
}

const loginForm = document.getElementById('loginForm');
if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const username = document.getElementById('username').value;
        const password = document.getElementById('password').value;
        try {
            const res = await fetch(`${API_URL}/admin/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password })
            });
            const data = await res.json();
            if (data.success) {
                localStorage.setItem('adminToken', data.token);
                window.location.href = 'index.html';
            } else {
                document.getElementById('errorMsg').style.display = 'block';
            }
        } catch (err) {
            console.error('Login error', err);
        }
    });
}

function logout() {
    localStorage.removeItem('adminToken');
    window.location.href = 'login.html';
}

const authHeaders = {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
};

async function fetchAuth(url, options = {}) {
    options.headers = { ...options.headers, ...authHeaders };
    const res = await fetch(url, options);
    if (res.status === 401 || res.status === 403) {
        logout();
    }
    return res;
}

// Data fetching for pages
async function loadDashboard() {
    // Quick load counts from API by fetching all arrays and using length.
    try {
        const [projRes, servRes, inqRes] = await Promise.all([
            fetchAuth(`${API_URL}/projects`),
            fetchAuth(`${API_URL}/services`),
            fetchAuth(`${API_URL}/inquiries`)
        ]);
        
        const projs = await projRes.json();
        const servs = await servRes.json();
        const inqs = await inqRes.json();
        
        document.getElementById('count-projects').innerText = projs.length;
        document.getElementById('count-services').innerText = servs.length;
        document.getElementById('count-inquiries').innerText = inqs.length;
    } catch(e) { console.error('Error loading dashboard', e); }
}

async function loadProjects() {
    try {
        const res = await fetchAuth(`${API_URL}/projects`);
        const data = await res.json();
        const tbody = document.getElementById('projects-body');
        tbody.innerHTML = data.map(p => `
            <tr>
                <td>${p.id}</td>
                <td>${p.title}</td>
                <td>${p.status}</td>
                <td>
                    <button class="btn btn-danger" onclick="deleteItem('projects', ${p.id})">Delete</button>
                </td>
            </tr>
        `).join('');
    } catch(e) { console.error(e); }
}

async function loadServices() {
    try {
        const res = await fetchAuth(`${API_URL}/services`);
        const data = await res.json();
        const tbody = document.getElementById('services-body');
        tbody.innerHTML = data.map(s => `
            <tr>
                <td>${s.id}</td>
                <td>${s.name}</td>
                <td><i class="${s.icon}"></i> ${s.icon}</td>
                <td>
                    <button class="btn btn-danger" onclick="deleteItem('services', ${s.id})">Delete</button>
                </td>
            </tr>
        `).join('');
    } catch(e) { console.error(e); }
}

async function loadInquiries() {
    try {
        const res = await fetchAuth(`${API_URL}/inquiries`);
        const data = await res.json();
        const tbody = document.getElementById('inquiries-body');
        tbody.innerHTML = data.map(i => `
            <tr>
                <td>${i.id}</td>
                <td>${i.name}</td>
                <td>${i.email}</td>
                <td>${i.message}</td>
                <td>${new Date(i.created_at).toLocaleDateString()}</td>
            </tr>
        `).join('');
    } catch(e) { console.error(e); }
}

async function deleteItem(type, id) {
    if (confirm(`Are you sure you want to delete this ${type}?`)) {
        try {
            const res = await fetchAuth(`${API_URL}/${type}/${id}`, { method: 'DELETE' });
            if (res.ok) {
                if (type === 'projects') loadProjects();
                if (type === 'services') loadServices();
            }
        } catch(e) { console.error(e); }
    }
}

// Modals
function showModal(id) {
    document.getElementById(id).classList.add('active');
}
function hideModal(id) {
    document.getElementById(id).classList.remove('active');
}

// Add forms
const createProjectForm = document.getElementById('createProjectForm');
if (createProjectForm) {
    createProjectForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const title = document.getElementById('p-title').value;
        const description = document.getElementById('p-desc').value;
        const image_url = document.getElementById('p-img').value;
        const status = document.getElementById('p-status').value;
        
        const res = await fetchAuth(`${API_URL}/projects`, {
            method: 'POST',
            body: JSON.stringify({ title, description, image_url, status })
        });
        if (res.ok) {
            hideModal('projectModal');
            e.target.reset();
            loadProjects();
        }
    });
}

const createServiceForm = document.getElementById('createServiceForm');
if (createServiceForm) {
    createServiceForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = document.getElementById('s-name').value;
        const description = document.getElementById('s-desc').value;
        const icon = document.getElementById('s-icon').value;
        
        const res = await fetchAuth(`${API_URL}/services`, {
            method: 'POST',
            body: JSON.stringify({ name, description, icon })
        });
        if (res.ok) {
            hideModal('serviceModal');
            e.target.reset();
            loadServices();
        }
    });
}

document.addEventListener("DOMContentLoaded", () => {
    if (document.getElementById('count-projects')) loadDashboard();
    if (document.getElementById('projects-body')) loadProjects();
    if (document.getElementById('services-body')) loadServices();
    if (document.getElementById('inquiries-body')) loadInquiries();
});
