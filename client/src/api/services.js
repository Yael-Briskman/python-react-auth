// כל הקריאות לשרת במקום אחד. כל פונקציה מחזירה את ה-data של התשובה.
import api, { API_URL } from "./axiosClient";
import axios from "axios";

// ---------- Auth ----------
export async function loginRequest(username, password) {
  // FastAPI OAuth2PasswordRequestForm מצפה ל-form-urlencoded ולא ל-JSON
  const body = new URLSearchParams({ username, password });
  const res = await axios.post(`${API_URL}/login`, body);
  return res.data; // { access_token, refresh_token, token_type }
}

export async function registerRequest(data) {
  const res = await axios.post(`${API_URL}/register`, data);
  return res.data;
}

export const getMe = () => api.get("/me").then((r) => r.data);

// ---------- Users ----------
export const getUsers = () => api.get("/users").then((r) => r.data);
export const deleteUser = (id) => api.delete(`/users/${id}`).then((r) => r.data);

// ---------- Projects ----------
export const getProjects = () => api.get("/projects").then((r) => r.data);
export const getProject = (id) => api.get(`/projects/${id}`).then((r) => r.data);
export const createProject = (data) => api.post("/projects", data).then((r) => r.data);

// ---------- Tasks ----------
export const getTasks = () => api.get("/tasks").then((r) => r.data);
export const getTask = (id) => api.get(`/tasks/${id}`).then((r) => r.data);
export const createTask = (data) => api.post("/tasks", data).then((r) => r.data);
export const updateTask = (id, data) => api.put(`/tasks/${id}`, data).then((r) => r.data);
export const deleteTask = (id) => api.delete(`/tasks/${id}`).then((r) => r.data);

// ---------- Comments ----------
export const getComments = () => api.get("/comments").then((r) => r.data);
export const createComment = (data) => api.post("/comments", data).then((r) => r.data);
export const deleteComment = (id) => api.delete(`/comments/${id}`).then((r) => r.data);
