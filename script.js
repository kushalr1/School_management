// School File Management System JavaScript with Class-Based Folder System
const API_BASE = "http://localhost:4000/api";
let authToken = null; // in-memory JWT

class SchoolFileManager {
  constructor() {
    this.students = this.loadStudents();
    this.classes = this.loadClasses();
    this.currentStudentId = null;
    this.currentPreviewDocument = null;
    this.currentPreviewStudent = null;
    this.currentUser = null;
    this.currentUserType = null;
    this.currentPath = "All Classes";
    this.currentClassId = null;
    this.init();
  }

  init() {
    this.checkLoginStatus();
    this.bindEvents();
    this.renderClasses();
    this.updateClassSelects();
    this.updatePathDisplay();
  }

  checkLoginStatus() {
    const savedUser = localStorage.getItem("currentUser");
    const savedUserType = localStorage.getItem("currentUserType");

    if (savedUser && savedUserType) {
      this.currentUser = savedUser;
      this.currentUserType = savedUserType;
      this.showMainApp();
    } else {
      this.showLoginPage();
    }
  }

  showLoginPage() {
    document.getElementById("loginPage").style.display = "flex";
    document.getElementById("mainApp").style.display = "none";
  }

  showMainApp() {
    document.getElementById("loginPage").style.display = "none";
    document.getElementById("mainApp").style.display = "block";
    this.updateUserDisplay();
    this.renderStudents();
    this.updateClassFilter();
    this.showMessage(`Welcome back, ${this.currentUser}!`, "info");
  }

  bindEvents() {
    // Login form submission
    document.getElementById("loginForm").addEventListener("submit", (e) => {
      e.preventDefault();
      this.handleLogin();
    });

    // Student form submission
    document.getElementById("studentForm").addEventListener("submit", (e) => {
      e.preventDefault();
      this.addStudent();
    });

    // File upload form submission
    document
      .getElementById("fileUploadForm")
      .addEventListener("submit", (e) => {
        e.preventDefault();
        this.uploadFiles();
      });

    // Class form submission
    document.getElementById("classForm").addEventListener("submit", (e) => {
      e.preventDefault();
      this.createClass();
    });

    // Search functionality
    document.getElementById("searchInput").addEventListener("input", (e) => {
      this.filterStudents();
    });

    // Class filter
    document.getElementById("classFilter").addEventListener("change", (e) => {
      this.filterStudents();
    });

    // Close modals when clicking outside
    window.addEventListener("click", (e) => {
      if (e.target.classList.contains("modal")) {
        this.closeModal();
        this.closeDocumentModal();
        this.closePreviewModal();
        this.closeClassModal();
      }
    });
  }

  async handleLogin() {
    const formData = new FormData(document.getElementById("loginForm"));
    const username = formData.get("username").trim();
    const password = formData.get("password").trim();

    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      if (!res.ok) {
        alert("Invalid username or password");
        this.showMessage("Invalid credentials. Please try again.", "error");
        return;
      }
      const data = await res.json();
      authToken = data.token;
      this.currentUser = data.user.username;
      this.currentUserType = data.user.role;
      this.showMainApp();
      this.showMessage(`Welcome, ${this.currentUser}!`, "success");
    } catch (e) {
      alert("Login failed. Please try again.");
      this.showMessage("Login failed. Please try again.", "error");
    }
  }

  logout() {
    localStorage.removeItem("currentUser");
    localStorage.removeItem("currentUserType");
    this.currentUser = null;
    this.currentUserType = null;
    this.showLoginPage();
    this.showMessage("Logged out successfully!", "info");
  }

  updateUserDisplay() {
    document.getElementById("currentUser").textContent = this.currentUser;
    document.getElementById("currentUserType").textContent =
      this.currentUserType;
  }

  openClassModal() {
    document.getElementById("classModal").style.display = "block";
  }

  createClass() {
    const formData = new FormData(document.getElementById("classForm"));
    const classData = {
      id: this.generateClassId(),
      name: formData.get("className").trim(),
      description: formData.get("classDescription").trim(),
      teacher: formData.get("classTeacher").trim(),
      createdAt: new Date().toISOString(),
      createdBy: this.currentUser,
    };

    if (!classData.name) {
      this.showMessage("Please enter a class name.", "error");
      return;
    }

    // Check for duplicate class name
    if (this.classes.some((cls) => cls.name === classData.name)) {
      this.showMessage("A class with this name already exists.", "error");
      return;
    }

    this.classes.push(classData);
    this.saveClasses();
    this.renderClasses();
    this.updateClassSelects();
    this.closeClassModal();
    this.showMessage(
      `Class "${classData.name}" created successfully!`,
      "success"
    );
  }

  generateClassId() {
    return (
      "CLASS_" + Date.now() + "_" + Math.random().toString(36).substr(2, 9)
    );
  }

  renderClasses() {
    const foldersList =
      document.querySelector(".folders-list") || this.createFoldersList();

    if (this.currentClassId) {
      // Show students in the selected class
      this.renderStudentsInClass(this.currentClassId);
      return;
    }

    if (this.classes.length === 0) {
      foldersList.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-chalkboard-teacher"></i>
                    <h3>No Classes</h3>
                    <p>Create your first class to get started!</p>
                </div>
            `;
      return;
    }

    foldersList.innerHTML = this.classes
      .map(
        (cls) => `
            <div class="folder-item" onclick="fileManager.navigateToClass('${
              cls.id
            }')">
                <i class="fas fa-chalkboard-teacher"></i>
                <h4>${cls.name}</h4>
                <p><strong>Teacher:</strong> ${
                  cls.teacher || "Not assigned"
                }</p>
                <p><strong>Students:</strong> ${
                  this.students.filter((s) => s.classId === cls.id).length
                }</p>
                <p><strong>Created:</strong> ${this.formatDate(
                  cls.createdAt
                )}</p>
                ${
                  cls.description
                    ? `<p><strong>Description:</strong> ${cls.description}</p>`
                    : ""
                }
                <div class="folder-actions" onclick="event.stopPropagation()">
                    <button class="btn btn-info" onclick="fileManager.viewClassStudents('${
                      cls.id
                    }')">
                        <i class="fas fa-users"></i> Students
                    </button>
                    <button class="btn btn-danger" onclick="fileManager.exportSingleClassToPDF('${
                      cls.id
                    }')">
                        <i class="fas fa-file-pdf"></i> Export PDF
                    </button>
                    <button class="btn btn-danger" onclick="fileManager.deleteClass('${
                      cls.id
                    }')">
                        <i class="fas fa-trash"></i> Delete
                    </button>
                </div>
            </div>
        `
      )
      .join("");
  }

  createFoldersList() {
    const folderSection = document.querySelector(".folder-section");
    const foldersList = document.createElement("div");
    foldersList.className = "folders-list";
    folderSection.appendChild(foldersList);
    return foldersList;
  }

  navigateToClass(classId) {
    this.currentClassId = classId;
    this.updatePathDisplay();
    this.renderClasses();
  }

  navigateToParent() {
    this.currentClassId = null;
    this.updatePathDisplay();
    this.renderClasses();
    this.renderStudents();
  }

  viewAllStudents() {
    this.currentClassId = null;
    this.updatePathDisplay();
    this.renderClasses();
    this.renderStudents();
  }

  updatePathDisplay() {
    if (this.currentClassId) {
      const cls = this.classes.find((c) => c.id === this.currentClassId);
      this.currentPath = cls ? cls.name : "Unknown Class";
    } else {
      this.currentPath = "All Classes";
    }
    document.getElementById("pathDisplay").textContent = this.currentPath;
    this.updateBreadcrumb();
  }

  updateBreadcrumb() {
    const breadcrumb = document.getElementById("breadcrumb");

    if (this.currentClassId) {
      const cls = this.classes.find((c) => c.id === this.currentClassId);
      breadcrumb.innerHTML = `
        <span class="breadcrumb-item" onclick="fileManager.navigateToParent()">All Classes</span>
        <span class="breadcrumb-item active">${
          cls ? cls.name : "Unknown Class"
        }</span>
      `;
    } else {
      breadcrumb.innerHTML =
        '<span class="breadcrumb-item active">All Classes</span>';
    }
  }

  viewClassStudents(classId) {
    const cls = this.classes.find((c) => c.id === classId);
    if (!cls) return;

    const classStudents = this.students.filter(
      (student) => student.classId === classId
    );

    if (classStudents.length === 0) {
      this.showMessage(`No students found in class "${cls.name}".`, "info");
      return;
    }

    this.showMessage(
      `Found ${classStudents.length} student(s) in class "${cls.name}".`,
      "info"
    );
    this.renderStudents(classStudents);
  }

  deleteClass(classId) {
    if (
      !confirm(
        "Are you sure you want to delete this class and all its students?"
      )
    )
      return;

    const cls = this.classes.find((c) => c.id === classId);
    if (!cls) return;

    // Delete students in this class
    const classStudents = this.students.filter(
      (student) => student.classId === classId
    );
    classStudents.forEach((student) => {
      this.deleteStudent(student.id);
    });

    // Remove class
    const classIndex = this.classes.findIndex((c) => c.id === classId);
    this.classes.splice(classIndex, 1);

    this.saveClasses();
    this.renderClasses();
    this.updateClassSelects();
    this.showMessage(
      `Class "${cls.name}" and all students deleted successfully!`,
      "success"
    );
  }

  updateClassSelects() {
    const studentClassSelect = document.getElementById("studentClass");

    // Update student class select
    studentClassSelect.innerHTML =
      '<option value="">Select class</option>' +
      this.classes
        .map((cls) => `<option value="${cls.id}">${cls.name}</option>`)
        .join("");
  }

  addStudent() {
    const formData = new FormData(document.getElementById("studentForm"));
    const studentData = {
      id: this.generateStudentId(),
      name: formData.get("studentName").trim(),
      studentId: formData.get("studentId").trim(),
      classId: formData.get("studentClass"),
      documents: [],
      createdAt: new Date().toISOString(),
      createdBy: this.currentUser,
    };

    // Get class name for display
    const selectedClass = this.classes.find(
      (c) => c.id === studentData.classId
    );

    // Validate input
    if (!studentData.name || !studentData.studentId || !studentData.classId) {
      this.showMessage("Please fill in all required fields.", "error");
      return;
    }

    // Check for duplicate student ID
    if (
      this.students.some(
        (student) => student.studentId === studentData.studentId
      )
    ) {
      this.showMessage("A student with this ID already exists.", "error");
      return;
    }

    this.students.push(studentData);
    this.saveStudents();
    this.renderStudents();
    this.updateClassFilter();
    this.clearForm();
    this.showMessage(
      `Student "${studentData.name}" added to ${selectedClass.name} successfully!`,
      "success"
    );
  }

  generateStudentId() {
    return "STU_" + Date.now() + "_" + Math.random().toString(36).substr(2, 9);
  }

  uploadFiles() {
    const fileInput = document.getElementById("fileInput");
    const documentType = document.getElementById("documentType").value;
    const description = document
      .getElementById("documentDescription")
      .value.trim();

    if (!fileInput.files.length) {
      this.showMessage("Please select at least one file to upload.", "error");
      return;
    }

    if (!documentType) {
      this.showMessage("Please select a document type.", "error");
      return;
    }

    const student = this.students.find((s) => s.id === this.currentStudentId);
    if (!student) {
      this.showMessage("Student not found.", "error");
      return;
    }

    // Process each file
    Array.from(fileInput.files).forEach((file) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const documentData = {
          id: this.generateDocumentId(),
          name: file.name,
          type: documentType,
          description: description,
          size: file.size,
          uploadDate: new Date().toISOString(),
          uploadedBy: this.currentUser,
          fileData: e.target.result, // Store as base64
          fileType: file.type,
        };

        student.documents.push(documentData);
        this.saveStudents();
        this.renderStudents();
        this.showMessage(`Successfully uploaded ${file.name}!`, "success");
      };
      reader.readAsDataURL(file);
    });
  }

  generateDocumentId() {
    return "DOC_" + Date.now() + "_" + Math.random().toString(36).substr(2, 9);
  }

  openFileUploadModal(studentId) {
    const student = this.students.find((s) => s.id === studentId);
    if (!student) return;

    this.currentStudentId = studentId;
    const studentClass = this.classes.find((c) => c.id === student.classId);

    document.getElementById("modalStudentName").textContent = student.name;
    document.getElementById("modalStudentDetails").innerHTML = `
            <strong>Student ID:</strong> ${student.studentId}<br>
            <strong>Class:</strong> ${
              studentClass ? studentClass.name : "Unknown"
            }<br>
            <strong>Documents:</strong> ${student.documents.length}
        `;

    // Reset form
    document.getElementById("fileUploadForm").reset();
    document.getElementById("fileModal").style.display = "block";
  }

  openDocumentModal(studentId) {
    const student = this.students.find((s) => s.id === studentId);
    if (!student) return;

    const studentClass = this.classes.find((c) => c.id === student.classId);

    document.getElementById("documentModalStudentName").textContent =
      student.name;
    document.getElementById("documentModalStudentDetails").innerHTML = `
            <strong>Student ID:</strong> ${student.studentId}<br>
            <strong>Class:</strong> ${
              studentClass ? studentClass.name : "Unknown"
            }<br>
            <strong>Total Documents:</strong> ${student.documents.length}
        `;

    this.renderDocuments(student.documents);
    document.getElementById("documentModal").style.display = "block";
  }

  renderDocuments(documents) {
    const documentsList = document.getElementById("documentsList");

    if (documents.length === 0) {
      documentsList.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-file"></i>
                    <h3>No Documents</h3>
                    <p>This student has no documents uploaded yet.</p>
                </div>
            `;
      return;
    }

    documentsList.innerHTML = documents
      .map(
        (doc) => `
            <div class="document-item">
                <div class="document-info">
                    <h5><i class="fas fa-file"></i> ${doc.name}</h5>
                    <p><strong>Type:</strong> ${this.formatDocumentType(
                      doc.type
                    )}</p>
                    <p><strong>Size:</strong> ${this.formatFileSize(
                      doc.size
                    )}</p>
                    <p><strong>Uploaded:</strong> ${this.formatDate(
                      doc.uploadDate
                    )}</p>
                    <p><strong>By:</strong> ${doc.uploadedBy || "Unknown"}</p>
                    ${
                      doc.description
                        ? `<p><strong>Description:</strong> ${doc.description}</p>`
                        : ""
                    }
                </div>
                <div class="document-actions">
                    <button class="btn btn-primary" onclick="fileManager.viewDocument('${
                      doc.id
                    }')">
                        <i class="fas fa-eye"></i> View
                    </button>
                    <button class="btn btn-info" onclick="fileManager.downloadDocument('${
                      doc.id
                    }')">
                        <i class="fas fa-download"></i> Download
                    </button>
                    <button class="btn btn-danger" onclick="fileManager.deleteDocument('${
                      doc.id
                    }')">
                        <i class="fas fa-trash"></i> Delete
                    </button>
                </div>
            </div>
        `
      )
      .join("");
  }

  viewDocument(documentId) {
    const student = this.students.find((s) =>
      s.documents.some((doc) => doc.id === documentId)
    );
    if (!student) return;

    const document = student.documents.find((doc) => doc.id === documentId);
    if (!document) return;

    this.currentPreviewDocument = document;
    this.currentPreviewStudent = student;

    const studentClass = this.classes.find((c) => c.id === student.classId);

    // Set preview modal content
    document.getElementById("previewFileName").textContent = document.name;
    document.getElementById("previewFileDetails").innerHTML = `
            <strong>Student:</strong> ${student.name}<br>
            <strong>Class:</strong> ${
              studentClass ? studentClass.name : "Unknown"
            }<br>
            <strong>Type:</strong> ${this.formatDocumentType(document.type)}<br>
            <strong>Size:</strong> ${this.formatFileSize(document.size)}<br>
            <strong>Uploaded:</strong> ${this.formatDate(
              document.uploadDate
            )}<br>
            <strong>By:</strong> ${document.uploadedBy || "Unknown"}<br>
            ${
              document.description
                ? `<strong>Description:</strong> ${document.description}`
                : ""
            }
        `;

    this.renderDocumentPreview(document);
    document.getElementById("previewModal").style.display = "block";
  }

  renderDocumentPreview(document) {
    const previewContent = document.getElementById("previewContent");
    const fileExtension = document.name.split(".").pop().toLowerCase();

    // Clear previous content
    previewContent.innerHTML = "";

    if (this.isImageFile(fileExtension)) {
      this.previewImageFromBase64(document.fileData, previewContent);
    } else if (this.isTextFile(fileExtension)) {
      this.previewTextFromBase64(document.fileData, previewContent);
    } else if (this.isPdfFile(fileExtension)) {
      this.previewPdfFromBase64(document.fileData, previewContent);
    } else {
      this.showUnsupportedFile(previewContent, fileExtension);
    }
  }

  isImageFile(extension) {
    return ["jpg", "jpeg", "png", "gif", "bmp", "webp"].includes(extension);
  }

  isTextFile(extension) {
    return ["txt", "csv", "json", "xml", "html", "css", "js"].includes(
      extension
    );
  }

  isPdfFile(extension) {
    return extension === "pdf";
  }

  previewImageFromBase64(fileData, container) {
    const img = document.createElement("img");
    img.src = fileData;
    img.alt = "Document Preview";
    img.style.maxWidth = "100%";
    img.style.maxHeight = "100%";
    img.style.objectFit = "contain";
    container.appendChild(img);
  }

  previewTextFromBase64(fileData, container) {
    // Extract base64 content (remove data:type;base64, prefix)
    const base64Content = fileData.split(",")[1];
    const textContent = atob(base64Content);

    const textDiv = document.createElement("div");
    textDiv.className = "text-preview";
    textDiv.textContent = textContent;
    container.appendChild(textDiv);
  }

  previewPdfFromBase64(fileData, container) {
    const iframe = document.createElement("iframe");
    iframe.src = fileData;
    iframe.title = "PDF Preview";
    iframe.style.width = "100%";
    iframe.style.height = "100%";
    container.appendChild(iframe);
  }

  showUnsupportedFile(container, extension) {
    container.innerHTML = `
            <div class="unsupported-file">
                <i class="fas fa-file"></i>
                <h3>Preview Not Available</h3>
                <p>Preview is not supported for .${extension} files.</p>
                <p>Please download the file to view it.</p>
            </div>
        `;
  }

  downloadCurrentPreview() {
    if (this.currentPreviewDocument) {
      this.downloadDocument(this.currentPreviewDocument.id);
    }
  }

  deleteCurrentPreview() {
    if (this.currentPreviewDocument) {
      this.deleteDocument(this.currentPreviewDocument.id);
      this.closePreviewModal();
    }
  }

  closePreviewModal() {
    document.getElementById("previewModal").style.display = "none";
    this.currentPreviewDocument = null;
    this.currentPreviewStudent = null;
  }

  downloadDocument(documentId) {
    const student = this.students.find((s) =>
      s.documents.some((doc) => doc.id === documentId)
    );
    if (!student) return;

    const document = student.documents.find((doc) => doc.id === documentId);
    if (!document) return;

    // Create a download link using base64 data
    const link = document.createElement("a");
    link.href = document.fileData;
    link.download = document.name;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    this.showMessage(`Downloaded "${document.name}" successfully!`, "success");
  }

  deleteDocument(documentId) {
    if (!confirm("Are you sure you want to delete this document?")) return;

    const student = this.students.find((s) =>
      s.documents.some((doc) => doc.id === documentId)
    );
    if (!student) return;

    const documentIndex = student.documents.findIndex(
      (doc) => doc.id === documentId
    );
    if (documentIndex === -1) return;

    const document = student.documents[documentIndex];
    student.documents.splice(documentIndex, 1);

    this.saveStudents();
    this.renderStudents();
    this.renderDocuments(student.documents);
    this.showMessage(
      `Document "${document.name}" deleted successfully!`,
      "success"
    );
  }

  deleteStudent(studentId) {
    if (
      !confirm(
        "Are you sure you want to delete this student and all their documents?"
      )
    )
      return;

    const studentIndex = this.students.findIndex((s) => s.id === studentId);
    if (studentIndex === -1) return;

    const student = this.students[studentIndex];
    this.students.splice(studentIndex, 1);

    this.saveStudents();
    this.renderStudents();
    this.updateClassFilter();
    this.showMessage(
      `Student "${student.name}" and all documents deleted successfully!`,
      "success"
    );
  }

  renderStudents(filteredStudents = null) {
    const studentsList = document.getElementById("studentsList");
    let studentsToRender = filteredStudents || this.students;

    // Filter by current class if not showing filtered results
    if (!filteredStudents && this.currentClassId) {
      studentsToRender = this.students.filter(
        (student) => student.classId === this.currentClassId
      );
    }

    if (studentsToRender.length === 0) {
      studentsList.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-users"></i>
                    <h3>No Students</h3>
                    <p>Add your first student to get started!</p>
                </div>
            `;
      return;
    }

    studentsList.innerHTML = studentsToRender
      .map((student) => {
        const studentClass = this.classes.find((c) => c.id === student.classId);
        return `
                <div class="student-card">
                    <div class="student-info">
                        <h3>${student.name}</h3>
                        <p><strong>Student ID:</strong> ${student.studentId}</p>
                        <p><strong>Class:</strong> ${
                          studentClass ? studentClass.name : "No class"
                        }</p>
                        <p><strong>Documents:</strong> ${
                          student.documents.length
                        }</p>
                        <p><strong>Added:</strong> ${this.formatDate(
                          student.createdAt
                        )}</p>
                        <p><strong>By:</strong> ${
                          student.createdBy || "Unknown"
                        }</p>
                    </div>
                    <div class="student-actions">
                        <button class="btn btn-primary" onclick="fileManager.openFileUploadModal('${
                          student.id
                        }')">
                            <i class="fas fa-upload"></i> Upload Files
                        </button>
                        <button class="btn btn-info" onclick="fileManager.openDocumentModal('${
                          student.id
                        }')">
                            <i class="fas fa-eye"></i> View Documents
                        </button>
                        <button class="btn btn-danger" onclick="fileManager.deleteStudent('${
                          student.id
                        }')">
                            <i class="fas fa-trash"></i> Delete
                        </button>
                    </div>
                </div>
            `;
      })
      .join("");
  }

  renderStudentsInClass(classId) {
    const foldersList = document.querySelector(".folders-list");
    const classStudents = this.students.filter(
      (student) => student.classId === classId
    );
    const cls = this.classes.find((c) => c.id === classId);

    if (classStudents.length === 0) {
      foldersList.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-users"></i>
                    <h3>No Students in ${cls.name}</h3>
                    <p>Add students to this class to get started!</p>
                </div>
            `;
      return;
    }

    foldersList.innerHTML = classStudents
      .map((student) => {
        return `
                <div class="folder-item" onclick="fileManager.openDocumentModal('${
                  student.id
                }')">
                    <i class="fas fa-user-graduate"></i>
                    <h4>${student.name}</h4>
                    <p><strong>Student ID:</strong> ${student.studentId}</p>
                    <p><strong>Documents:</strong> ${
                      student.documents.length
                    }</p>
                    <p><strong>Added:</strong> ${this.formatDate(
                      student.createdAt
                    )}</p>
                    <div class="folder-actions" onclick="event.stopPropagation()">
                        <button class="btn btn-primary" onclick="fileManager.openFileUploadModal('${
                          student.id
                        }')">
                            <i class="fas fa-upload"></i> Upload
                        </button>
                        <button class="btn btn-info" onclick="fileManager.openDocumentModal('${
                          student.id
                        }')">
                            <i class="fas fa-eye"></i> View
                        </button>
                        <button class="btn btn-danger" onclick="fileManager.deleteStudent('${
                          student.id
                        }')">
                            <i class="fas fa-trash"></i> Delete
                        </button>
                    </div>
                </div>
            `;
      })
      .join("");
  }

  filterStudents() {
    const searchTerm = document
      .getElementById("searchInput")
      .value.toLowerCase();
    const classFilter = document.getElementById("classFilter").value;

    let studentsToFilter = this.students;

    // Filter by current class
    if (this.currentClassId) {
      studentsToFilter = this.students.filter(
        (student) => student.classId === this.currentClassId
      );
    }

    const filteredStudents = studentsToFilter.filter((student) => {
      const studentClass = this.classes.find((c) => c.id === student.classId);
      const matchesSearch =
        !searchTerm ||
        student.name.toLowerCase().includes(searchTerm) ||
        student.studentId.toLowerCase().includes(searchTerm) ||
        (studentClass && studentClass.name.toLowerCase().includes(searchTerm));

      const matchesClass = !classFilter || student.classId === classFilter;

      return matchesSearch && matchesClass;
    });

    this.renderStudents(filteredStudents);
  }

  updateClassFilter() {
    const classFilter = document.getElementById("classFilter");
    let studentsToFilter = this.students;

    // Filter by current class
    if (this.currentClassId) {
      studentsToFilter = this.students.filter(
        (student) => student.classId === this.currentClassId
      );
    }

    const classes = [
      ...new Set(studentsToFilter.map((student) => student.classId)),
    ]
      .map((classId) => this.classes.find((c) => c.id === classId))
      .filter(Boolean);

    classFilter.innerHTML =
      '<option value="">All Classes</option>' +
      classes
        .map((cls) => `<option value="${cls.id}">${cls.name}</option>`)
        .join("");
  }

  clearForm() {
    document.getElementById("studentForm").reset();
  }

  closeModal() {
    document.getElementById("fileModal").style.display = "none";
    this.currentStudentId = null;
  }

  closeDocumentModal() {
    document.getElementById("documentModal").style.display = "none";
  }

  closeClassModal() {
    document.getElementById("classModal").style.display = "none";
    document.getElementById("classForm").reset();
  }

  showMessage(message, type = "info") {
    // Remove existing messages
    const existingMessages = document.querySelectorAll(".message");
    existingMessages.forEach((msg) => msg.remove());

    // Create new message
    const messageDiv = document.createElement("div");
    messageDiv.className = `message ${type}`;

    const icon =
      type === "success"
        ? "fas fa-check-circle"
        : type === "error"
        ? "fas fa-exclamation-circle"
        : "fas fa-info-circle";

    messageDiv.innerHTML = `<i class="${icon}"></i> ${message}`;

    // Insert at the top of main content
    const mainContent = document.querySelector(".main-content");
    if (mainContent) {
      mainContent.insertBefore(messageDiv, mainContent.firstChild);
    }

    // Auto remove after 5 seconds
    setTimeout(() => {
      if (messageDiv.parentNode) {
        messageDiv.remove();
      }
    }, 5000);
  }

  formatDate(dateString) {
    const date = new Date(dateString);
    return (
      date.toLocaleDateString() +
      " " +
      date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    );
  }

  formatFileSize(bytes) {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  }

  formatDocumentType(type) {
    const typeMap = {
      "report-card": "Report Card",
      certificate: "Certificate",
      assignment: "Assignment",
      project: "Project",
      photo: "Photo",
      other: "Other",
    };
    return typeMap[type] || type;
  }

  // ================= PDF EXPORT =================
  exportSingleClassToPDF(classId) {
    const cls = this.classes.find((c) => c.id === classId);
    if (!cls) {
      this.showMessage("Class not found.", "error");
      return;
    }

    const studentsInClass = this.students.filter((s) => s.classId === classId);
    if (studentsInClass.length === 0) {
      this.showMessage(`No students in class "${cls.name}" to export.`, "info");
      return;
    }

    const { jsPDF } = window.jspdf || {};
    if (!jsPDF) {
      this.showMessage("jsPDF failed to load.", "error");
      return;
    }

    const doc = new jsPDF({ unit: "pt", format: "a4" });
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 40;
    let y = margin;

    // Title
    doc.setFont("helvetica", "bold");
    doc.setFontSize(18);
    doc.text("Class Report", pageWidth / 2, y, { align: "center" });
    y += 30;

    // Class Heading
    y = this.#ensureSpace(doc, y, pageHeight, margin, 24);
    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.text(`Class: ${cls.name}`, margin, y);
    y += 18;

    // Students
    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);
    studentsInClass.forEach((student, index) => {
      const lines = this.#formatStudentLines(student);
      const needed = lines.length * 16 + 8; // line height ~16, spacing 8
      y = this.#ensureSpace(doc, y, pageHeight, margin, needed);

      lines.forEach((line) => {
        doc.text(line, margin, y);
        y += 16;
      });
      y += 8;
    });

    const safeClassName = cls.name.replace(/\s+/g, "_");
    doc.save(`${safeClassName}_students.pdf`);
  }

  exportAllClassesToPDF() {
    if (!this.classes.length) {
      this.showMessage("No classes to export.", "info");
      return;
    }

    const { jsPDF } = window.jspdf || {};
    if (!jsPDF) {
      this.showMessage("jsPDF failed to load.", "error");
      return;
    }

    const doc = new jsPDF({ unit: "pt", format: "a4" });
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 40;
    let y = margin;

    // Title
    doc.setFont("helvetica", "bold");
    doc.setFontSize(18);
    doc.text("All Classes Report", pageWidth / 2, y, { align: "center" });
    y += 30;

    // Each class section
    this.classes.forEach((cls, idx) => {
      const studentsInClass = this.students.filter((s) => s.classId === cls.id);

      // Class Heading
      const headingNeeded = 24;
      y = this.#ensureSpace(doc, y, pageHeight, margin, headingNeeded);
      doc.setFontSize(14);
      doc.setFont("helvetica", "bold");
      doc.text(`Class: ${cls.name}`, margin, y);
      y += 18;

      doc.setFont("helvetica", "normal");
      doc.setFontSize(11);

      if (studentsInClass.length === 0) {
        y = this.#ensureSpace(doc, y, pageHeight, margin, 20);
        doc.text("No students.", margin, y);
        y += 24;
        return;
      }

      studentsInClass.forEach((student) => {
        const lines = this.#formatStudentLines(student);
        const needed = lines.length * 16 + 8;
        y = this.#ensureSpace(doc, y, pageHeight, margin, needed);
        lines.forEach((line) => {
          doc.text(line, margin, y);
          y += 16;
        });
        y += 8;
      });

      // Extra spacing between classes
      y += 8;
    });

    doc.save("AllClasses_students.pdf");
  }

  #formatStudentLines(student) {
    const classObj = this.classes.find((c) => c.id === student.classId);
    const className = classObj ? classObj.name : "Unknown";
    return [
      `Student Name: ${student.name}`,
      `Student ID: ${student.studentId}`,
      `Class: ${className}`,
      `Number of Documents: ${student.documents.length}`,
      `Added By: ${student.createdBy || "Unknown"}`,
      `Added On: ${this.formatDate(student.createdAt)}`,
    ];
  }

  #ensureSpace(doc, currentY, pageHeight, margin, neededHeight) {
    if (currentY + neededHeight > pageHeight - margin) {
      doc.addPage();
      return margin;
    }
    return currentY;
  }

  saveStudents() {
    try {
      localStorage.setItem("schoolStudents", JSON.stringify(this.students));
    } catch (error) {
      console.error("Error saving students:", error);
      this.showMessage("Error saving data. Please try again.", "error");
    }
  }

  loadStudents() {
    try {
      const saved = localStorage.getItem("schoolStudents");
      return saved ? JSON.parse(saved) : [];
    } catch (error) {
      console.error("Error loading students:", error);
      return [];
    }
  }

  saveClasses() {
    try {
      localStorage.setItem("schoolClasses", JSON.stringify(this.classes));
    } catch (error) {
      console.error("Error saving classes:", error);
      this.showMessage("Error saving class data. Please try again.", "error");
    }
  }

  loadClasses() {
    try {
      const saved = localStorage.getItem("schoolClasses");
      return saved ? JSON.parse(saved) : [];
    } catch (error) {
      console.error("Error loading classes:", error);
      return [];
    }
  }
}

// Global functions for modal handling
function closeModal() {
  fileManager.closeModal();
}

function closeDocumentModal() {
  fileManager.closeDocumentModal();
}

function closePreviewModal() {
  fileManager.closePreviewModal();
}

function closeClassModal() {
  fileManager.closeClassModal();
}

// Initialize the application
let fileManager;
document.addEventListener("DOMContentLoaded", () => {
  fileManager = new SchoolFileManager();
});

// Add keyboard shortcuts
document.addEventListener("keydown", (e) => {
  // Escape key to close modals
  if (e.key === "Escape") {
    fileManager.closeModal();
    fileManager.closeDocumentModal();
    fileManager.closePreviewModal();
    fileManager.closeClassModal();
  }

  // Ctrl/Cmd + K to focus search
  if ((e.ctrlKey || e.metaKey) && e.key === "k") {
    e.preventDefault();
    document.getElementById("searchInput").focus();
  }
});

// Add drag and drop functionality for file uploads
document.addEventListener("DOMContentLoaded", () => {
  const fileInput = document.getElementById("fileInput");
  const fileUploadForm = document.getElementById("fileUploadForm");

  if (fileInput && fileUploadForm) {
    // Add drag and drop listeners
    fileUploadForm.addEventListener("dragover", (e) => {
      e.preventDefault();
      fileUploadForm.classList.add("drag-over");
    });

    fileUploadForm.addEventListener("dragleave", (e) => {
      e.preventDefault();
      fileUploadForm.classList.remove("drag-over");
    });

    fileUploadForm.addEventListener("drop", (e) => {
      e.preventDefault();
      fileUploadForm.classList.remove("drag-over");

      const files = e.dataTransfer.files;
      fileInput.files = files;

      // Trigger change event
      const event = new Event("change", { bubbles: true });
      fileInput.dispatchEvent(event);
    });
  }
});

// Add CSS for drag and drop
const style = document.createElement("style");
style.textContent = `
    .file-upload-form.drag-over {
        border: 2px dashed #667eea;
        background-color: rgba(102, 126, 234, 0.1);
    }
`;
document.head.appendChild(style);
