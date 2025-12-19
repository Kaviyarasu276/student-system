const API_URL = 'http://localhost:3000/api';
let currentUser = null;

// DOM Elements
const elements = {
    // Auth
    loginBtn: document.getElementById('login-btn'),
    registerBtn: document.getElementById('register-btn'),
    logoutBtn: document.getElementById('logout-btn'),
    userName: document.getElementById('user-name'),
    
    // Modals
    loginModal: document.getElementById('login-modal'),
    registerModal: document.getElementById('register-modal'),
    studentModal: document.getElementById('student-modal'),
    dashboard: document.getElementById('dashboard'),
    
    // Forms
    loginForm: document.getElementById('login-form'),
    registerForm: document.getElementById('register-form'),
    studentForm: document.getElementById('student-form'),
    
    // Inputs
    searchInput: document.getElementById('search'),
    studentsBody: document.getElementById('students-body'),
    
    // Buttons
    addBtn: document.getElementById('add-btn'),
    
    // Other
    toast: document.getElementById('toast'),
    modalTitle: document.getElementById('modal-title')
};

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    setupEventListeners();
    checkAuth();
});

// Event Listeners
function setupEventListeners() {
    // Auth
    elements.loginBtn.addEventListener('click', () => showModal(elements.loginModal));
    elements.registerBtn.addEventListener('click', () => showModal(elements.registerModal));
    elements.logoutBtn.addEventListener('click', logout);
    
    // Student
    elements.addBtn.addEventListener('click', () => showStudentModal());
    
    // Close buttons
    document.getElementById('close-login').addEventListener('click', () => hideModal(elements.loginModal));
    document.getElementById('close-register').addEventListener('click', () => hideModal(elements.registerModal));
    document.getElementById('close-student').addEventListener('click', () => hideModal(elements.studentModal));
    
    // Forms
    elements.loginForm.addEventListener('submit', handleLogin);
    elements.registerForm.addEventListener('submit', handleRegister);
    elements.studentForm.addEventListener('submit', handleStudentSave);
    
    // Search
    elements.searchInput.addEventListener('input', handleSearch);
    
    // Close modals on click outside
    document.querySelectorAll('.modal').forEach(modal => {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) hideModal(modal);
        });
    });
}

// Show/Hide Modals
function showModal(modal) {
    modal.classList.add('active');
}

function hideModal(modal) {
    modal.classList.remove('active');
}

// Show Toast Message
function showToast(message, type = 'success') {
    elements.toast.textContent = message;
    elements.toast.className = 'toast show';
    if (type === 'error') elements.toast.classList.add('error');
    
    setTimeout(() => {
        elements.toast.classList.remove('show');
    }, 3000);
}

// Check Authentication
function checkAuth() {
    const user = localStorage.getItem('currentUser');
    if (user) {
        currentUser = JSON.parse(user);
        showDashboard();
    }
}

// Show Dashboard
function showDashboard() {
    elements.dashboard.classList.remove('hidden');
    document.querySelector('.auth-buttons').classList.add('hidden');
    elements.userName.textContent = currentUser.name;
    loadStudents();
}

// Handle Login
async function handleLogin(e) {
    e.preventDefault();
    
    const rollNo = document.getElementById('login-roll').value;
    const password = document.getElementById('login-password').value;
    
    try {
        const response = await fetch(`${API_URL}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ rollNo, password })
        });
        
        const data = await response.json();
        
        if (!response.ok) {
            throw new Error(data.error || 'Login failed');
        }
        
        currentUser = data;
        localStorage.setItem('currentUser', JSON.stringify(data));
        
        hideModal(elements.loginModal);
        showDashboard();
        showToast('Login successful!');
    } catch (error) {
        showToast(error.message, 'error');
    }
}

// Handle Register
async function handleRegister(e) {
    e.preventDefault();
    
    const rollNo = document.getElementById('reg-roll').value;
    const name = document.getElementById('reg-name').value;
    const password = document.getElementById('reg-password').value;
    
    const subjects = {
        mathematics: 0,
        physics: 0,
        chemistry: 0,
        english: 0,
        computer: 0
    };
    
    try {
        const response = await fetch(`${API_URL}/students`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ rollNo, name, password, subjects })
        });
        
        const data = await response.json();
        
        if (!response.ok) {
            throw new Error(data.error || 'Registration failed');
        }
        
        currentUser = data;
        localStorage.setItem('currentUser', JSON.stringify(data));
        
        hideModal(elements.registerModal);
        showDashboard();
        showToast('Registration successful!');
    } catch (error) {
        showToast(error.message, 'error');
    }
}

// Logout
function logout() {
    currentUser = null;
    localStorage.removeItem('currentUser');
    elements.dashboard.classList.add('hidden');
    document.querySelector('.auth-buttons').classList.remove('hidden');
    showToast('Logged out successfully');
}

// Load Students from MongoDB
async function loadStudents() {
    try {
        const response = await fetch(`${API_URL}/students`);
        const students = await response.json();
        
        if (!response.ok) {
            throw new Error('Failed to load students');
        }
        
        renderStudents(students);
        updateStats(students);
    } catch (error) {
        showToast(error.message, 'error');
    }
}

// Render Students Table
function renderStudents(students) {
    elements.studentsBody.innerHTML = '';
    
    students.forEach(student => {
        const grade = getGrade(student.percentage);
        const row = document.createElement('tr');
        
        row.innerHTML = `
            <td>${student.rollNo}</td>
            <td>${student.name}</td>
            <td>${student.subjects.mathematics}</td>
            <td>${student.subjects.physics}</td>
            <td>${student.subjects.chemistry}</td>
            <td>${student.subjects.english}</td>
            <td>${student.subjects.computer}</td>
            <td>${student.total}</td>
            <td>${student.percentage.toFixed(2)}%</td>
            <td class="grade-${grade}">${grade}</td>
            <td>
                <button class="btn btn-secondary btn-sm" onclick="editStudent('${student._id}')">
                    <i class="fas fa-edit"></i> Edit
                </button>
                <button class="btn btn-danger btn-sm" onclick="deleteStudent('${student._id}', '${student.name}')">
                    <i class="fas fa-trash"></i> Delete
                </button>
            </td>
        `;
        
        elements.studentsBody.appendChild(row);
    });
}

// Get Grade
function getGrade(percentage) {
    if (percentage >= 90) return 'A';
    if (percentage >= 80) return 'B';
    if (percentage >= 70) return 'C';
    if (percentage >= 60) return 'D';
    return 'F';
}

// Update Statistics
function updateStats(students) {
    const total = students.length;
    const avgPercentage = students.reduce((sum, s) => sum + s.percentage, 0) / total || 0;
    const topStudent = students.reduce((top, s) => s.percentage > (top?.percentage || 0) ? s : top, null);
    
    document.getElementById('total-count').textContent = total;
    document.getElementById('avg-percentage').textContent = `${avgPercentage.toFixed(2)}%`;
    document.getElementById('top-student').textContent = topStudent ? 
        `${topStudent.name} (${topStudent.percentage.toFixed(2)}%)` : '-';
}

// Show Student Modal (Add/Edit)
function showStudentModal(student = null) {
    elements.modalTitle.textContent = student ? 'Edit Student' : 'Add Student';
    
    if (student) {
        document.getElementById('student-id').value = student._id;
        document.getElementById('student-roll').value = student.rollNo;
        document.getElementById('student-name').value = student.name;
        document.getElementById('math-marks').value = student.subjects.mathematics;
        document.getElementById('physics-marks').value = student.subjects.physics;
        document.getElementById('chemistry-marks').value = student.subjects.chemistry;
        document.getElementById('english-marks').value = student.subjects.english;
        document.getElementById('computer-marks').value = student.subjects.computer;
    } else {
        document.getElementById('student-form').reset();
        document.getElementById('student-id').value = '';
    }
    
    showModal(elements.studentModal);
}

// Handle Student Save (Add/Update)
async function handleStudentSave(e) {
    e.preventDefault();
    
    const id = document.getElementById('student-id').value;
    const rollNo = document.getElementById('student-roll').value;
    const name = document.getElementById('student-name').value;
    const password = document.getElementById('student-password').value;
    
    const subjects = {
        mathematics: parseInt(document.getElementById('math-marks').value) || 0,
        physics: parseInt(document.getElementById('physics-marks').value) || 0,
        chemistry: parseInt(document.getElementById('chemistry-marks').value) || 0,
        english: parseInt(document.getElementById('english-marks').value) || 0,
        computer: parseInt(document.getElementById('computer-marks').value) || 0
    };
    
    try {
        const url = id ? `${API_URL}/students/${id}` : `${API_URL}/students`;
        const method = id ? 'PUT' : 'POST';
        
        const body = { rollNo, name, subjects };
        if (password) body.password = password;
        
        const response = await fetch(url, {
            method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
        });
        
        const data = await response.json();
        
        if (!response.ok) {
            throw new Error(data.error || 'Operation failed');
        }
        
        hideModal(elements.studentModal);
        loadStudents();
        showToast(id ? 'Student updated successfully!' : 'Student added successfully!');
    } catch (error) {
        showToast(error.message, 'error');
    }
}

// Edit Student
async function editStudent(id) {
    try {
        const response = await fetch(`${API_URL}/students`);
        const students = await response.json();
        const student = students.find(s => s._id === id);
        
        if (student) {
            showStudentModal(student);
        }
    } catch (error) {
        showToast('Error loading student', 'error');
    }
}

// Delete Student
async function deleteStudent(id, name) {
    if (!confirm(`Are you sure you want to delete ${name}?`)) return;
    
    try {
        const response = await fetch(`${API_URL}/students/${id}`, {
            method: 'DELETE'
        });
        
        if (!response.ok) {
            throw new Error('Failed to delete student');
        }
        
        loadStudents();
        showToast('Student deleted successfully!');
    } catch (error) {
        showToast(error.message, 'error');
    }
}

// Handle Search
function handleSearch() {
    const searchTerm = elements.searchInput.value.toLowerCase();
    const rows = elements.studentsBody.getElementsByTagName('tr');
    
    for (let row of rows) {
        const text = row.textContent.toLowerCase();
        row.style.display = text.includes(searchTerm) ? '' : 'none';
    }
}

// Make functions globally available
window.editStudent = editStudent;
window.deleteStudent = deleteStudent;