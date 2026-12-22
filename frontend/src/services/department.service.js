import { apiFetch } from "@/lib/api-client";

async function handleResponse(response) {
  const text = await response.text();
  const result = text ? JSON.parse(text) : {};

  if (!response.ok || result.success === false) {
    const message =
      result.message ||
      (response.status === 403
        ? "You don't have permission to perform this action."
        : response.status === 401
        ? "Please sign in again."
        : `Request failed (${response.status})`);

    const err = new Error(message);
    err.status = response.status;
    throw err;
  }

  return result;
}

/**
 * Normalize department list response shapes:
 *   - { success: true, data: { content: [...] } }   ← Spring Page
 *   - { success: true, data: { items: [...] } }     ← custom wrapper
 *   - { success: true, data: [...] }                ← raw array
 *   - { content: [...] }                            ← bare Spring Page
 *   - [...]                                         ← bare array
 */
export function extractDepartmentItems(result) {
  if (!result) return [];
  if (Array.isArray(result)) return result;

  if (Array.isArray(result.content)) return result.content;
  if (Array.isArray(result.items)) return result.items;

  const data = result.data;
  if (!data) return [];
  if (Array.isArray(data)) return data;
  if (Array.isArray(data.items)) return data.items;
  if (Array.isArray(data.content)) return data.content;

  return [];
}

export async function getDepartments({
  page = 0,
  size = 50,
  sortBy = "name",
  sortDir = "asc",
} = {}) {
  const params = new URLSearchParams({
    page: String(page),
    size: String(size),
    sortBy,
    sortDir,
  });
  const response = await apiFetch(`/departments?${params.toString()}`);
  return handleResponse(response);
}

export async function getDepartmentById(departmentId) {
  const response = await apiFetch(`/departments/${departmentId}`);
  return handleResponse(response);
}

export async function searchDepartments(keyword, { page = 0, size = 50 } = {}) {
  const params = new URLSearchParams({
    keyword,
    page: String(page),
    size: String(size),
  });
  const response = await apiFetch(`/departments/search?${params.toString()}`);
  return handleResponse(response);
}

export async function createDepartment(data) {
  const response = await apiFetch("/departments", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  return handleResponse(response);
}

export async function updateDepartment(id, data) {
  const response = await apiFetch(`/departments/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  return handleResponse(response);
}

export async function updateDepartmentStatus(id, status) {
  const response = await apiFetch(`/departments/${id}/status`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status }),
  });
  return handleResponse(response);
}

export async function deleteDepartment(id) {
  const response = await apiFetch(`/departments/${id}`, {
    method: "DELETE",
  });
  return handleResponse(response);
}

export async function restoreDepartment(id) {
  const response = await apiFetch(`/departments/${id}/restore`, {
    method: "PATCH",
  });
  return handleResponse(response);
}

export async function uploadDepartmentImage(departmentId, file) {
  const formData = new FormData();
  formData.append("file", file);
  const response = await apiFetch(`/departments/${departmentId}/image`, {
    method: "POST",
    body: formData,
  });
  return handleResponse(response);
}