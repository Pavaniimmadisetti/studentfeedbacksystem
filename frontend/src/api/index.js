import api from "./client";

export { authApi } from "./client";

export const dashboardApi = {
  getStats: () => api.get("/dashboard/stats"),
  getStudentsBySemester: () => api.get("/dashboard/students-by-semester"),
  getStudentsBySection: () => api.get("/dashboard/students-by-section"),
  getCoursesByType: () => api.get("/dashboard/courses-by-type"),
  getFormsByPeriod: () => api.get("/dashboard/forms-by-period"),
  getFacultyByDepartment: () => api.get("/dashboard/faculty-by-department"),
  getRecentStudents: () => api.get("/dashboard/recent-students"),
  getSemesterSectionMatrix: () => api.get("/dashboard/semester-section-matrix"),
};

export const studentsApi = {
  list: (params) => api.get("/students", { params }),
  get: (id) => api.get(`/students/${id}`),
  create: (data) => api.post("/students", data),
  update: (id, data) => api.put(`/students/${id}`, data),
  delete: (id) => api.delete(`/students/${id}`),
  bulkUpload: (file, academic_year) => {
    const fd = new FormData(); fd.append("file", file);
    return api.post(`/students/bulk-upload?academic_year=${academic_year}`, fd, { headers: { "Content-Type": "multipart/form-data" } });
  },
  getFilters: () => api.get("/students/filters"),
};

export const facultyApi = {
  list: (params) => api.get("/faculty", { params }),
  get: (id) => api.get(`/faculty/${id}`),
  create: (data) => api.post("/faculty", data),
  update: (id, data) => api.put(`/faculty/${id}`, data),
  delete: (id) => api.delete(`/faculty/${id}`),
};

export const coursesApi = {
  list: (params) => api.get("/courses", { params }),
  get: (id) => api.get(`/courses/${id}`),
  create: (data) => api.post("/courses", data),
  update: (id, data) => api.put(`/courses/${id}`, data),
  delete: (id) => api.delete(`/courses/${id}`),
};

export const assignApi = {
  list: (params) => api.get("/assign-faculty", { params }),
  create: (data) => api.post("/assign-faculty", data),
  update: (id, data) => api.put(`/assign-faculty/${id}`, data),
  delete: (id) => api.delete(`/assign-faculty/${id}`),
  uploadElective: (id, file) => {
    const fd = new FormData(); fd.append("file", file);
    return api.post(`/assign-faculty/${id}/elective-upload`, fd, { headers: { "Content-Type": "multipart/form-data" } });
  },
};

export const coursesTakenApi = {
  list: (params) => api.get("/courses-taken", { params }),
  getByStudent: (id) => api.get(`/courses-taken/student/${id}`),
  add: (params) => api.post("/courses-taken", null, { params }),
  delete: (id) => api.delete(`/courses-taken/${id}`),
};

export const formsApi = {
  list: (params) => api.get("/forms", { params }),
  getActive: (student_id) => api.get(`/forms/active/${student_id}`),
  create: (data) => api.post("/forms", data),
  bulkCreate: (params) => api.post("/forms/bulk-create", null, { params }),
  update: (id, data) => api.put(`/forms/${id}`, data),
  delete: (id) => api.delete(`/forms/${id}`),
};

export const feedbackApi = {
  submit: (data) => api.post("/feedback/submit", data),
  getAnalytics: (form_id) => api.get(`/feedback/analytics/${form_id}`),
  summarizeAll: (payload) => api.post("/feedback/summarize", payload),
};

export const promoteApi = {
  getStudents: (params) => api.get("/promote/students", { params }),
  execute: (reg_nos, params) => api.post("/promote/execute", reg_nos, { params }),
};

export const passedOutApi = {
  list: (params) => api.get("/passed-out", { params }),
};

export const incompleteCoursesApi = {
  list: (params) => api.get("/incomplete-courses", { params }),
};