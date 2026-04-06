import api from "./client";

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
