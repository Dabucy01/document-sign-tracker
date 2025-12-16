// Default departments
const defaultDepartments = [
    'ฝ่ายผลิต',
    'ฝ่ายบำรุงรักษา',
    'ฝ่ายจัดหาและส่งเสริมเชื้อเพลิงภาคตะวันออกเฉียงเหนือ',
    'แผนกวิศวกรรม',
    'แผนกสำนักงานและบริหารคุณภาพ',
    'แผนกบัญชี',
    'แผนกทรัพยากรบุคคล',
    'แผนกอาชีวอนามัย ความปลอดภัยและสิ่งแวดล้อม'
];

// Initialize data
let departments = JSON.parse(localStorage.getItem('departments')) || [];
let documents = JSON.parse(localStorage.getItem('documents')) || [];

// Initialize departments if empty
if (departments.length === 0) {
    departments = defaultDepartments.map(name => ({
        id: Date.now() + Math.random(),
        name: name,
        isDefault: true,
        createdAt: new Date().toISOString()
    }));
    departments.push({
        id: 'other',
        name: 'อื่นๆ (ระบุ)',
        isDefault: true,
        createdAt: new Date().toISOString()
    });
    saveDepartments();
}

// Save functions
function saveDepartments() {
    localStorage.setItem('departments', JSON.stringify(departments));
    updateDepartmentSelects();
    if (typeof renderDepartmentList === 'function') {
        renderDepartmentList();
    }
}

function saveDocuments() {
    localStorage.setItem('documents', JSON.stringify(documents));
    updateStats();
    renderDocuments();
}

// Update date
function updateDate() {
    const dateElement = document.getElementById('currentDate');
    if (dateElement) {
        const options = { 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric',
            weekday: 'long'
        };
        dateElement.textContent = new Date().toLocaleDateString('th-TH', options);
    }
}

// Get document number (sequential)
function getDocNumber(id) {
    const index = documents.findIndex(d => d.id === id);
    if (index === -1) return '#' + id;
    return '#' + (documents.length - index);
}

// Status and Priority text
function getStatusText(status) {
    const statusMap = {
        'pending': 'รอเซ็น',
        'in-progress': 'กำลังเซ็น',
        'completed': 'เซ็นเสร็จแล้ว'
    };
    return statusMap[status] || status;
}

function getPriorityText(priority) {
    const priorityMap = {
        'high': 'ด่วน',
        'medium': 'ปานกลาง',
        'normal': 'ปกติ'
    };
    return priorityMap[priority] || priority;
}

// Update statistics
function updateStats() {
    const today = new Date().toDateString();
    const todayDocs = documents.filter(doc => 
        new Date(doc.createdAt).toDateString() === today
    );

    const pendingEl = document.getElementById('statPending');
    const progressEl = document.getElementById('statInProgress');
    const completedEl = document.getElementById('statCompleted');
    const totalEl = document.getElementById('statTotal');

    if (pendingEl) pendingEl.textContent = todayDocs.filter(d => d.status === 'pending').length;
    if (progressEl) progressEl.textContent = todayDocs.filter(d => d.status === 'in-progress').length;
    if (completedEl) completedEl.textContent = todayDocs.filter(d => d.status === 'completed').length;
    if (totalEl) totalEl.textContent = todayDocs.length;
}

// Show alert
function showAlert(message, type = 'success') {
    const alertBox = document.getElementById('alertBox');
    if (alertBox) {
        alertBox.textContent = message;
        alertBox.className = `alert ${type}`;
        setTimeout(() => {
            alertBox.className = 'alert';
        }, 4000);
    }
}

// Update department selects
function updateDepartmentSelects() {
    const departmentSelect = document.getElementById('department');
    const filterDepartment = document.getElementById('filterDepartment');
    
    if (departmentSelect) {
        departmentSelect.innerHTML = '<option value="">-- เลือกแผนก/ฝ่าย --</option>';
        departments.forEach(dept => {
            const option = document.createElement('option');
            option.value = dept.id;
            option.textContent = dept.name;
            departmentSelect.appendChild(option);
        });
    }

    if (filterDepartment) {
        filterDepartment.innerHTML = '<option value="all">ทุกแผนก/ฝ่าย</option>';
        departments.filter(d => d.id !== 'other').forEach(dept => {
            const option = document.createElement('option');
            option.value = dept.id;
            option.textContent = dept.name;
            filterDepartment.appendChild(option);
        });
    }
}

// Render documents
function renderDocuments() {
    const searchBox = document.getElementById('searchBox');
    const filterDept = document.getElementById('filterDepartment');
    const filterStatus = document.getElementById('filterStatus');
    const filterPriority = document.getElementById('filterPriority');

    const searchTerm = searchBox ? searchBox.value.toLowerCase() : '';
    const deptFilter = filterDept ? filterDept.value : 'all';
    const statusFilter = filterStatus ? filterStatus.value : 'all';
    const priorityFilter = filterPriority ? filterPriority.value : 'all';

    let filtered = documents.filter(doc => {
        const matchSearch = !searchTerm || 
            doc.departmentName.toLowerCase().includes(searchTerm) ||
            doc.submitter.toLowerCase().includes(searchTerm) ||
            getDocNumber(doc.id).toLowerCase().includes(searchTerm);

        const matchDept = deptFilter === 'all' || doc.departmentId == deptFilter;
        const matchStatus = statusFilter === 'all' || doc.status === statusFilter;
        const matchPriority = priorityFilter === 'all' || doc.priority === priorityFilter;

        return matchSearch && matchDept && matchStatus && matchPriority;
    });

    const listContainer = document.getElementById('documentList');
    if (!listContainer) return;

    if (filtered.length === 0) {
        listContainer.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon">📭</div>
                <p>ไม่พบเอกสารที่ค้นหา</p>
            </div>
        `;
        return;
    }

    // Check if in admin mode (check for global isAdminMode variable)
    const isAdmin = typeof isAdminMode !== 'undefined' && isAdminMode === true;

    listContainer.innerHTML = filtered.map(doc => {
        const createdDate = new Date(doc.createdAt).toLocaleString('th-TH');
        const priorityClass = doc.priority === 'high' ? 'priority-high' : '';
        const docNum = getDocNumber(doc.id);
        
        let actionButtons = '';
        
        if (isAdmin) {
            // QR Code button (always show for admin)
            actionButtons += `
                <button class="btn btn-qr btn-sm" 
                        onclick="event.stopPropagation(); showQRCode(${doc.id})">
                    📱 QR Code
                </button>
            `;
            
            if (doc.status === 'pending') {
                actionButtons += `
                    <button class="btn btn-info btn-sm" 
                            onclick="event.stopPropagation(); updateStatus(${doc.id}, 'in-progress')">
                        ✍️ ส่งให้ผอ.เซ็น
                    </button>
                `;
            } else if (doc.status === 'in-progress') {
                actionButtons += `
                    <button class="btn btn-success btn-sm" 
                            onclick="event.stopPropagation(); updateStatus(${doc.id}, 'completed')">
                        ✅ เซ็นเสร็จแล้ว
                    </button>
                    <button class="btn btn-warning btn-sm" 
                            onclick="event.stopPropagation(); undoStatus(${doc.id})">
                        ↩️ ย้อนกลับ
                    </button>
                `;
            } else if (doc.status === 'completed') {
                actionButtons += `
                    <button class="btn btn-warning btn-sm" 
                            onclick="event.stopPropagation(); undoStatus(${doc.id})">
                        ↩️ ย้อนกลับ
                    </button>
                `;
            }
        }
        
        // SharePoint badge (show for both admin and normal users)
        const sharepointBadge = doc.sharepointUrl ? 
            `<a href="${doc.sharepointUrl}" target="_blank" class="sharepoint-badge" onclick="event.stopPropagation()">
                📁 SharePoint
            </a>` : '';
        
        return `
            <div class="document-card status-${doc.status} ${priorityClass}">
                <div class="document-header">
                    <div>
                        <div class="document-ref">${sharepointBadge}</div>
                        ${doc.priority !== 'normal' ? `<span class="priority-badge ${doc.priority}">🔥 ${getPriorityText(doc.priority)}</span>` : ''}
                    </div>
                    <span class="status-badge ${doc.status}">
                        ${getStatusText(doc.status)}
                    </span>
                </div>
                <div class="document-details">
                    <div>
                        <span class="department-badge">🏢 ${doc.departmentName}</span>
                    </div>
                    <div style="margin-top: 10px;"><strong>จำนวนเอกสาร:</strong> ${doc.docCount} ฉบับ</div>
                    <div><strong>ผู้นำส่ง:</strong> ${doc.submitter}</div>
                    <div><strong>วันที่รับ:</strong> ${createdDate}</div>
                    ${doc.note ? `<div><strong>หมายเหตุ:</strong> ${doc.note}</div>` : ''}
                </div>
                ${actionButtons ? `<div class="action-buttons">${actionButtons}</div>` : ''}
            </div>
        `;
    }).join('');
}

// Update document status (Admin only)
function updateStatus(id, newStatus) {
    const doc = documents.find(d => d.id === id);
    if (!doc) return;

    const statusActions = {
        'in-progress': 'ส่งเอกสารให้ผู้อำนวยการเซ็น',
        'completed': 'ผู้อำนวยการเซ็นเอกสารเสร็จสิ้น'
    };

    doc.status = newStatus;
    doc.timeline.push({
        status: newStatus,
        timestamp: new Date().toISOString(),
        action: statusActions[newStatus],
        by: 'เจ้าหน้าที่ประจำ'
    });

    if (newStatus === 'completed') {
        doc.completedAt = new Date().toISOString();
    }

    saveDocuments();
    showAlert(`✅ อัพเดทสถานะเป็น "${getStatusText(newStatus)}" เรียบร้อยแล้ว`);
}

// Undo status (Admin only)
function undoStatus(id) {
    const doc = documents.find(d => d.id === id);
    if (!doc) return;

    let previousStatus = '';
    let actionText = '';

    if (doc.status === 'completed') {
        previousStatus = 'in-progress';
        actionText = 'ย้อนกลับเป็น "กำลังเซ็น"';
    } else if (doc.status === 'in-progress') {
        previousStatus = 'pending';
        actionText = 'ย้อนกลับเป็น "รอเซ็น"';
    } else {
        showAlert('ไม่สามารถย้อนกลับได้', 'error');
        return;
    }

    if (!confirm(`ต้องการย้อนกลับสถานะเป็น "${getStatusText(previousStatus)}" หรือไม่?`)) {
        return;
    }

    doc.status = previousStatus;
    doc.timeline.push({
        status: previousStatus,
        timestamp: new Date().toISOString(),
        action: `⚠️ ${actionText} (แก้ไขโดยเจ้าหน้าที่)`,
        by: 'เจ้าหน้าที่ประจำ'
    });

    if (previousStatus !== 'completed') {
        delete doc.completedAt;
    }

    saveDocuments();
    showAlert(`↩️ ย้อนกลับสถานะเป็น "${getStatusText(previousStatus)}" เรียบร้อยแล้ว`, 'warning');
}

// Add department (Admin only)
function addDepartment() {
    const nameInput = document.getElementById('newDepartmentName');
    if (!nameInput) return;

    const name = nameInput.value.trim();

    if (!name) {
        showAlert('กรุณากรอกชื่อแผนก/ฝ่าย', 'error');
        return;
    }

    if (departments.some(d => d.name.toLowerCase() === name.toLowerCase())) {
        showAlert('แผนก/ฝ่ายนี้มีอยู่แล้ว', 'error');
        return;
    }

    const newDept = {
        id: Date.now(),
        name: name,
        isDefault: false,
        createdAt: new Date().toISOString()
    };

    const otherIndex = departments.findIndex(d => d.id === 'other');
    if (otherIndex !== -1) {
        departments.splice(otherIndex, 0, newDept);
    } else {
        departments.push(newDept);
    }

    saveDepartments();
    nameInput.value = '';
    showAlert(`✅ เพิ่มแผนก/ฝ่าย "${name}" เรียบร้อยแล้ว`);
}

// Delete department (Admin only)
function deleteDepartment(id) {
    const dept = departments.find(d => d.id === id);
    
    if (dept.isDefault) {
        showAlert('ไม่สามารถลบแผนก/ฝ่ายเริ่มต้นได้', 'error');
        return;
    }

    const usedCount = documents.filter(d => d.departmentId === id).length;
    if (usedCount > 0) {
        if (!confirm(`แผนก/ฝ่ายนี้มีเอกสาร ${usedCount} รายการ\nต้องการลบหรือไม่?`)) {
            return;
        }
    }

    departments = departments.filter(d => d.id !== id);
    saveDepartments();
    showAlert(`✅ ลบแผนก/ฝ่าย "${dept.name}" เรียบร้อยแล้ว`);
}

// Render department list (Admin only)
function renderDepartmentList() {
    const container = document.getElementById('departmentList');
    if (!container) return;
    
    const customDepts = departments.filter(d => !d.isDefault);
    const defaultDepts = departments.filter(d => d.isDefault);

    if (customDepts.length === 0 && defaultDepts.length === 0) {
        container.innerHTML = '<div class="empty-state"><p>ไม่มีแผนก/ฝ่าย</p></div>';
        return;
    }

    let html = '';

    if (defaultDepts.length > 0) {
        html += '<h4 style="color: #64748b; margin-bottom: 10px; font-size: 14px;">แผนก/ฝ่ายเริ่มต้น</h4>';
        defaultDepts.forEach(dept => {
            if (dept.id === 'other') return;
            const count = documents.filter(d => d.departmentId === dept.id).length;
            html += `
                <div class="department-item default">
                    <div>
                        <div class="department-name">${dept.name}</div>
                        <div class="department-meta">ไม่สามารถลบได้</div>
                    </div>
                    <span class="count-badge">${count} เอกสาร</span>
                </div>
            `;
        });
    }

    if (customDepts.length > 0) {
        html += '<h4 style="color: #64748b; margin: 20px 0 10px; font-size: 14px;">แผนก/ฝ่ายที่เพิ่มเอง</h4>';
        customDepts.forEach(dept => {
            const count = documents.filter(d => d.departmentId === dept.id).length;
            html += `
                <div class="department-item">
                    <div>
                        <div class="department-name">${dept.name}</div>
                        <div class="department-meta">เพิ่มเมื่อ ${new Date(dept.createdAt).toLocaleString('th-TH')}</div>
                    </div>
                    <div style="display: flex; gap: 10px; align-items: center;">
                        <span class="count-badge">${count} เอกสาร</span>
                        <button class="btn btn-danger btn-sm" onclick="deleteDepartment(${dept.id})" style="width: auto;">
                            🗑️ ลบ
                        </button>
                    </div>
                </div>
            `;
        });
    }

    container.innerHTML = html;
}

// Switch tabs (Admin only)
function switchTab(tab) {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));

    if (tab === 'submit') {
        document.querySelector('.tab:nth-child(1)').classList.add('active');
        document.getElementById('submitTab').classList.add('active');
    } else {
        document.querySelector('.tab:nth-child(2)').classList.add('active');
        document.getElementById('manageTab').classList.add('active');
        renderDepartmentList();
    }
}

// Event listeners setup
function setupEventListeners() {
    // Department select change
    const deptSelect = document.getElementById('department');
    if (deptSelect) {
        deptSelect.addEventListener('change', function() {
            const otherInput = document.getElementById('otherDepartmentInput');
            const otherName = document.getElementById('otherDepartmentName');
            
            if (this.value === 'other') {
                otherInput.style.display = 'block';
                otherName.required = true;
            } else {
                otherInput.style.display = 'none';
                otherName.required = false;
                otherName.value = '';
            }
        });
    }

    // Document form submit
    const docForm = document.getElementById('documentForm');
    if (docForm) {
        docForm.addEventListener('submit', function(e) {
            e.preventDefault();

            const deptId = document.getElementById('department').value;
            let deptName = '';

            if (deptId === 'other') {
                deptName = document.getElementById('otherDepartmentName').value.trim();
                if (!deptName) {
                    showAlert('กรุณาระบุชื่อแผนก/ฝ่าย', 'error');
                    return;
                }
            } else {
                const dept = departments.find(d => d.id == deptId);
                deptName = dept ? dept.name : '';
            }

            const docCount = parseInt(document.getElementById('docCount').value);
            const submitter = document.getElementById('submitter').value;
            const priority = document.getElementById('priority').value;
            const note = document.getElementById('note').value;
            const sharepointUrl = document.getElementById('sharepointUrl') ? 
                                  document.getElementById('sharepointUrl').value.trim() : '';

            const newDoc = {
                id: Date.now(),
                departmentId: deptId,
                departmentName: deptName,
                docCount: docCount,
                submitter: submitter,
                sharepointUrl: sharepointUrl,
                priority: priority,
                note: note,
                status: 'pending',
                createdAt: new Date().toISOString(),
                timeline: [
                    {
                        status: 'pending',
                        timestamp: new Date().toISOString(),
                        action: `บันทึกเอกสาร ${docCount} ฉบับจาก${deptName}เข้าระบบ`,
                        by: submitter
                    }
                ]
            };

            documents.unshift(newDoc);
            saveDocuments();
            this.reset();
            document.getElementById('otherDepartmentInput').style.display = 'none';
            showAlert(`✅ บันทึกเอกสารสำเร็จ!`);
        });
    }

    // Search and filters
    const searchBox = document.getElementById('searchBox');
    const filterDept = document.getElementById('filterDepartment');
    const filterStatus = document.getElementById('filterStatus');
    const filterPriority = document.getElementById('filterPriority');

    if (searchBox) searchBox.addEventListener('input', renderDocuments);
    if (filterDept) filterDept.addEventListener('change', renderDocuments);
    if (filterStatus) filterStatus.addEventListener('change', renderDocuments);
    if (filterPriority) filterPriority.addEventListener('change', renderDocuments);

    // Add department with Enter key
    const newDeptInput = document.getElementById('newDepartmentName');
    if (newDeptInput) {
        newDeptInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                e.preventDefault();
                addDepartment();
            }
        });
    }
}