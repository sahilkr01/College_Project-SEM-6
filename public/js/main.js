const API_URL = '/api';

async function fetchHomeData() {
    try {
        const servicesContainer = document.getElementById('featured-services');
        const projectsContainer = document.getElementById('featured-projects');
        const allServicesContainer = document.getElementById('all-services');
        const allProjectsContainer = document.getElementById('all-projects');

        if (servicesContainer || allServicesContainer) {
            const res = await fetch(`${API_URL}/services`);
            const services = await res.json();
            const target = allServicesContainer || servicesContainer;
            const limit = allServicesContainer ? services.length : 3;
            
            target.innerHTML = services.slice(0,limit).map(s => `
                <div class="card">
                    <div class="card-icon"><i class="${s.icon || 'fas fa-hammer'}"></i></div>
                    <h3>${s.name}</h3>
                    <p>${s.description}</p>
                </div>
            `).join('');

            if (services.length === 0) {
               target.innerHTML = '<p>No services found. Add some from the admin panel!</p>';
            }
        }

        if (projectsContainer || allProjectsContainer) {
            const res = await fetch(`${API_URL}/projects`);
            const projects = await res.json();
            const target = allProjectsContainer || projectsContainer;
            const limit = allProjectsContainer ? projects.length : 3;
            
            target.innerHTML = projects.slice(0,limit).map(p => `
                <div class="card">
                    <img src="${p.image_url || 'images/project_ph.png'}" class="card-img-top" alt="${p.title}">
                    <h3>${p.title}</h3>
                    <p>${p.description}</p>
                    <span style="color: var(--primary-color); font-weight: bold; margin-top: 10px; display: block;">Status: ${p.status}</span>
                </div>
            `).join('');

            if (projects.length === 0) {
               target.innerHTML = '<p>No projects found. Add some from the admin panel!</p>';
            }
        }
    } catch (e) {
        console.error("Error fetching data", e);
    }
}

async function handleContact(e) {
    e.preventDefault();
    const name = document.getElementById('name').value;
    const email = document.getElementById('email').value;
    const message = document.getElementById('message').value;
    
    try {
        const res = await fetch(`${API_URL}/inquiries`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, email, message })
        });
        if (res.ok) {
            alert('Message sent successfully!');
            e.target.reset();
        }
    } catch (err) {
        alert('Error sending message.');
    }
}

document.addEventListener("DOMContentLoaded", () => {
    fetchHomeData();
    
    const contactForm = document.getElementById('contactForm');
    if (contactForm) {
        contactForm.addEventListener('submit', handleContact);
    }
});
