import axios from "axios";

// Using a relative baseURL is more robust.
// In development, it uses the Vite proxy configured in `vite.config.js`.
// In production, the production server (e.g., Nginx) should be configured
// to proxy requests from `/api` to the backend server.
const api = axios.create({
  baseURL: "/api",
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers["Authorization"] = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

const services = {
  auth: {
    login: (credentials) =>
      api.post("/auth/login", credentials).then((res) => res.data),
    getProfile: () => api.get("/auth/profile").then((res) => res.data),
    updatePassword: (passwords) =>
      api.put("/auth/update-password", passwords).then((res) => res.data),
    updateAvatar: (formData) =>
      api
        .post("/auth/profile/avatar", formData, {
          headers: { "Content-Type": "multipart/form-data" },
        })
        .then((res) => res.data),
  },
  admin: {
    getUsers: () => api.get("/admin/users").then((res) => res.data),
    deleteUser: (userId) =>
      api.delete(`/admin/users/${userId}`).then((res) => res.data),
    updateUser: (userId, userData) =>
      api.put(`/admin/users/${userId}`, userData).then((res) => res.data),
    createUser: (userData) =>
      api.post("/admin/users", userData).then((res) => res.data),
    resetUserPassword: (userId, password) =>
      api
        .put(`/admin/users/${userId}/reset-password`, { password })
        .then((res) => res.data),
    getTeacherAssignments: (teacherId) =>
      api
        .get(`/admin/teachers/${teacherId}/assignments`)
        .then((res) => res.data),
    getAllStudents: () => api.get("/admin/students").then((res) => res.data),
    getStudentsGroupedByClass: () =>
      api.get("/admin/students-by-class").then((res) => res.data),
    getAllClasses: () => api.get("/admin/classes").then((res) => res.data),
    getAllParents: () => api.get("/admin/parents").then((res) => res.data),
    createClass: (classData) =>
      api.post("/admin/classes", classData).then((res) => res.data),
    updateClass: (classId, classData) =>
      api.put(`/admin/classes/${classId}`, classData).then((res) => res.data),
    deleteClass: (classId) =>
      api.delete(`/admin/classes/${classId}`).then((res) => res.data),
    getAllTeachers: () => api.get("/admin/teachers").then((res) => res.data),
    getClassAssignments: (classId) =>
      api.get(`/admin/classes/${classId}/assignments`).then((res) => res.data),
    updateClassAssignments: (classId, teacherIds) =>
      api
        .put(`/admin/classes/${classId}/assignments`, { teacherIds })
        .then((res) => res.data),
    getStats: () => api.get("/admin/stats").then((res) => res.data),
    getJustifications: () =>
      api.get("/admin/justifications").then((res) => res.data),
    updateJustificationStatus: (justificationId, data) =>
      api
        .put(`/admin/justifications/${justificationId}`, data)
        .then((res) => res.data),
    getStudentsWithReceipts: () => api.get("/admin/students-receipts").then((res) => res.data),
    updateReceiptStatus: (receiptId, status) =>
      api
        .put(`/admin/receipts/${receiptId}/status`, { status })
        .then((res) => res.data),
  },
  teacher: {
    getDashboard: () => api.get("/teacher/dashboard").then((res) => res.data),
    getPresence: (classId, date) =>
      api
        .get(`/teacher/presence?classId=${classId}&date=${date}`)
        .then((res) => res.data),
    submitPresence: (classId, date, presences) =>
      api
        .post("/teacher/presence", { classId, date, presences })
        .then((res) => res.data),
    getStudentsForClass: (classId) =>
      api.get(`/teacher/classes/${classId}/students`).then((res) => res.data),
    getSubjectsForClass: (classId) =>
      api.get(`/teacher/classes/${classId}/subjects`).then((res) => res.data),
    getGradesForClass: (classId) =>
      api.get(`/teacher/classes/${classId}/grades`).then((res) => res.data),
    saveGradesForStudent: (classId, studentId, grades, comment) =>
      api
        .post(`/teacher/classes/${classId}/students/${studentId}/grades`, {
          grades,
          comment,
        })
        .then((res) => res.data),
  },
  parent: {
    getChildren: () => api.get("/parent/children").then((res) => res.data),
    getChildPresence: (studentId) =>
      api.get(`/parent/children/${studentId}/presence`).then((res) => res.data),
    submitJustification: (justificationData) =>
      api.post("/parent/justify", justificationData).then((res) => res.data),
  },
  notifications: {
    getNotifications: () => api.get("/notifications").then((res) => res.data),
    markAsRead: (ids = []) =>
      api.post("/notifications/mark-read", { ids }).then((res) => res.data),
  },
};

export default services;
