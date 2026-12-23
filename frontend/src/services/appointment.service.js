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
        : response.status === 404
        ? "Resource not found."
        : `Request failed (${response.status})`);

    const err = new Error(message);
    err.status = response.status;
    throw err;
  }

  return result;
}

/**
 * Normalize appointment list responses:
 *   - { data: { items: [...] } }   ← PageResponse (current backend)
 *   - { data: { content: [...] } } ← Spring Page / RestPage
 *   - { data: [...] }              ← raw array
 *   - [...]
 */
export function extractAppointmentItems(result) {
  if (!result) return [];
  if (Array.isArray(result)) return result;
  if (Array.isArray(result.items)) return result.items;
  if (Array.isArray(result.content)) return result.content;

  const data = result.data;
  if (!data) return [];
  if (Array.isArray(data)) return data;
  if (Array.isArray(data.items)) return data.items;
  if (Array.isArray(data.content)) return data.content;

  return [];
}

export async function createAppointment(data) {
  const response = await apiFetch("/appointments", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  return handleResponse(response);
}

export async function getMyAppointments({
  page = 0,
  size = 20,
  sortBy = "appointmentDate",
  sortDir = "desc",
} = {}) {
  const params = new URLSearchParams({
    page: String(page),
    size: String(size),
    sortBy,
    sortDir,
  });
  const response = await apiFetch(`/appointments/me?${params.toString()}`);
  return handleResponse(response);
}

export async function getAppointments({
  page = 0,
  size = 10,
  sortBy = "appointmentDate",
  sortDir = "asc",
} = {}) {
  const params = new URLSearchParams({
    page: String(page),
    size: String(size),
    sortBy,
    sortDir,
  });
  const response = await apiFetch(`/appointments?${params.toString()}`);
  return handleResponse(response);
}

export async function getTodayAppointments({
  page = 0,
  size = 10,
  sortBy = "startTime",
  sortDir = "asc",
} = {}) {
  const params = new URLSearchParams({
    page: String(page),
    size: String(size),
    sortBy,
    sortDir,
  });
  const response = await apiFetch(`/appointments/today?${params.toString()}`);
  return handleResponse(response);
}

export async function getDoctorAppointments(
  doctorId,
  { page = 0, size = 10 } = {}
) {
  const params = new URLSearchParams({
    page: String(page),
    size: String(size),
  });
  const response = await apiFetch(
    `/appointments/doctor/${doctorId}?${params.toString()}`
  );
  return handleResponse(response);
}

export async function getPatientAppointments(
  patientId,
  { page = 0, size = 10 } = {}
) {
  const params = new URLSearchParams({
    page: String(page),
    size: String(size),
  });
  const response = await apiFetch(
    `/appointments/patient/${patientId}?${params.toString()}`
  );
  return handleResponse(response);
}

export async function getAppointmentById(appointmentId) {
  const response = await apiFetch(`/appointments/${appointmentId}`);
  return handleResponse(response);
}

export async function updateAppointmentStatus(appointmentId, status) {
  const response = await apiFetch(`/appointments/${appointmentId}/status`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status }),
  });
  return handleResponse(response);
}

export async function checkInAppointment(appointmentId) {
  const response = await apiFetch(`/appointments/${appointmentId}/check-in`, {
    method: "PATCH",
  });
  return handleResponse(response);
}

export async function cancelAppointment(appointmentId) {
  const response = await apiFetch(`/appointments/${appointmentId}/cancel`, {
    method: "PATCH",
  });
  return handleResponse(response);
}

export async function deleteAppointment(appointmentId) {
  const response = await apiFetch(`/appointments/${appointmentId}`, {
    method: "DELETE",
  });
  return handleResponse(response);
}

export async function restoreAppointment(appointmentId) {
  const response = await apiFetch(`/appointments/${appointmentId}/restore`, {
    method: "PATCH",
  });
  return handleResponse(response);
}

export async function getAvailableSlots(doctorId, appointmentDate) {
  const params = new URLSearchParams({
    doctorId: String(doctorId),
    appointmentDate,
  });
  const response = await apiFetch(
    `/appointments/available-slots?${params.toString()}`
  );
  return handleResponse(response);
}

export async function getAppointmentActivities(appointmentId) {
  const response = await apiFetch(
    `/appointments/${appointmentId}/activities`
  );
  return handleResponse(response);
}