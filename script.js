document.addEventListener('DOMContentLoaded', () => {
    // Navigation Logic
    const navBtns = document.querySelectorAll('.nav-btn');
    const views = document.querySelectorAll('.view');
    const notification = document.getElementById('notification');
    navBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            // Update active button
            navBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            // Show target view
            const targetAction = btn.getAttribute('data-action');
            views.forEach(view => {
                if(view.id === `view-${targetAction}`) {
                    view.classList.remove('hidden');
                    if(targetAction === 'showAll') fetchAllEmployees();
                } else {
                    view.classList.add('hidden');
                }
            });
        });
    });
    // Helper: Show Notification
    function showNotification(message, type = 'success') {
        notification.textContent = message;
        notification.className = `notification show ${type}`;
        setTimeout(() => {
            notification.classList.remove('show');
        }, 3000);
    }
    // Helper: API Call
    async function apiCall(action, data = {}) {
        try {
            const formData = new FormData();
            formData.append('action', action);
            for (const key in data) {
                formData.append(key, data[key]);
            }
            const response = await fetch('api.php', {
                method: 'POST',
                body: formData
            });
            if(!response.ok) throw new Error('Network response was not ok');
            const result = await response.json();
            return result;
        } catch (error) {
            console.error('API Error:', error);
            return { success: false, message: 'Server error occurred. Is your PHP server running?' };
        }
    }
    // 1. Insert Employee
    document.getElementById('form-insert').addEventListener('submit', async (e) => {
        e.preventDefault();
        const data = {
            name: document.getElementById('ins-name').value,
            gender: document.getElementById('ins-gender').value,
            email: document.getElementById('ins-email').value,
            phone: document.getElementById('ins-phone').value,
            position: document.getElementById('ins-position').value,
            salary: document.getElementById('ins-salary').value
        };
        const res = await apiCall('insert', data);
        if(res.success) {
            showNotification('Employee added successfully!');
            e.target.reset();
        } else {
            showNotification(res.message, 'error');
        }
    });
    // 2. Delete Employee
    // Fetch info first
    document.getElementById('form-delete-fetch').addEventListener('submit', async (e) => {
        e.preventDefault();
        const id = document.getElementById('del-id').value;
        const res = await apiCall('get', { id });
        if(res.success && res.data) {
            const emp = res.data;
            const html = `
                <tr><th>ID</th><td>${emp.id}</td></tr>
                <tr><th>Name</th><td>${emp.name}</td></tr>
                <tr><th>Gender</th><td>${emp.gender === 'F' ? 'Female' : 'Male'}</td></tr>
                <tr><th>Email</th><td>${emp.email}</td></tr>
                <tr><th>Phone</th><td>${emp.phone || 'N/A'}</td></tr>
                <tr><th>Position</th><td>${emp.position}</td></tr>
                <tr><th>Salary</th><td>$${parseFloat(emp.salary).toLocaleString()}</td></tr>
            `;
            document.getElementById('delete-info-tbody').innerHTML = html;
            document.getElementById('confirm-del-id').value = emp.id;
            document.getElementById('delete-info').classList.remove('hidden');
        } else {
            showNotification('Employee not found', 'error');
            document.getElementById('delete-info').classList.add('hidden');
        }
    });
    // Confirm deletion
    document.getElementById('form-delete-confirm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const id = document.getElementById('confirm-del-id').value;
        const res = await apiCall('delete', { id });
        
        if(res.success) {
            showNotification('Employee deleted successfully!');
            document.getElementById('delete-info').classList.add('hidden');
            document.getElementById('form-delete-fetch').reset();
        } else {
            showNotification(res.message || 'Error deleting employee', 'error');
        }
    });
    // 3. Search Employee
    document.getElementById('form-search').addEventListener('submit', async (e) => {
        e.preventDefault();
        const query = document.getElementById('search-query').value;
        const res = await apiCall('search', { query });
        
        const resultsContainer = document.getElementById('search-results');
        resultsContainer.classList.remove('hidden');
        if(res.success && res.data.length > 0) {
            let html = `
                <table class="glass-table">
                    <thead><tr><th>ID</th><th>Name</th><th>Position</th></tr></thead>
                    <tbody>
            `;
            res.data.forEach(emp => {
                html += `<tr><td>${emp.id}</td><td>${emp.name}</td><td>${emp.position}</td></tr>`;
            });
            html += `</tbody></table>`;
            resultsContainer.innerHTML = html;
        } else {
            resultsContainer.innerHTML = '<p class="text-center">No employees found.</p>';
        }
    });
    // 4. Edit Info
    // Fetch info first
    document.getElementById('form-edit-fetch').addEventListener('submit', async (e) => {
        e.preventDefault();
        const id = document.getElementById('edit-id').value;
        const res = await apiCall('get', { id });
        if(res.success && res.data) {
            document.getElementById('upd-id').value = res.data.id;
            document.getElementById('upd-name').value = res.data.name;
            document.getElementById('upd-gender').value = res.data.gender || 'M';
            document.getElementById('upd-email').value = res.data.email;
            document.getElementById('upd-phone').value = res.data.phone || '';
            document.getElementById('upd-position').value = res.data.position;
            document.getElementById('upd-salary').value = res.data.salary;
            document.getElementById('form-edit-save').classList.remove('hidden');
        } else {
            showNotification('Employee not found', 'error');
            document.getElementById('form-edit-save').classList.add('hidden');
        }
    });
    // Save info
    document.getElementById('form-edit-save').addEventListener('submit', async (e) => {
        e.preventDefault();
        const data = {
            id: document.getElementById('upd-id').value,
            name: document.getElementById('upd-name').value,
            gender: document.getElementById('upd-gender').value,
            email: document.getElementById('upd-email').value,
            phone: document.getElementById('upd-phone').value,
            position: document.getElementById('upd-position').value,
            salary: document.getElementById('upd-salary').value
        };
        const res = await apiCall('update', data);
        if(res.success) {
            showNotification('Employee info updated!');
        } else {
            showNotification(res.message, 'error');
        }
    });
    // 5. Show All Employees
    async function fetchAllEmployees() {
        const tbody = document.getElementById('all-employees-tbody');
        tbody.innerHTML = '<tr><td colspan="8" class="text-center loading">Loading data...</td></tr>';
        
        const res = await apiCall('getAll');
        if(res.success) {
            if(res.data.length === 0) {
                tbody.innerHTML = '<tr><td colspan="8" class="text-center">No employees found.</td></tr>';
                return;
            }
            let html = '';
            res.data.forEach(emp => {
                html += `
                    <tr>
                        <td>${emp.id}</td>
                        <td>${emp.name}</td>
                        <td>${emp.gender === 'F' ? 'Female' : 'Male'}</td>
                        <td>${emp.email}</td>
                        <td>${emp.phone || 'N/A'}</td>
                        <td>${emp.position}</td>
                        <td>$${parseFloat(emp.salary).toLocaleString()}</td>
                        <td>${new Date(emp.created_at).toLocaleDateString()}</td>
                    </tr>
                `;
            });
            tbody.innerHTML = html;
        } else {
            tbody.innerHTML = `<tr><td colspan="8" class="text-center" style="color:var(--danger-color)">Error loading data. Are you running the PHP server?</td></tr>`;
        }
    }
    document.getElementById('refresh-all').addEventListener('click', fetchAllEmployees);
    // Initial Load
    fetchAllEmployees();
});
