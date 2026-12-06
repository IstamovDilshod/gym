// Server bilan aloqa. Telegram ichida initData yuboriladi; oddiy brauzerda (DEV_USER_ID bilan) bo'sh ketadi.
export const tg = window.Telegram && window.Telegram.WebApp ? window.Telegram.WebApp : null;

export class ApiError extends Error {
  constructor(status) {
    super(`http ${status}`);
    this.status = status;
  }
}

/** UTC'dan daqiqalarda farq (Toshkent = 300): server kunlarni shu bo'yicha hisoblaydi. */
export const tzOffset = () => -new Date().getTimezoneOffset();

async function request(path, { method = "GET", body } = {}) {
  const headers = { "Content-Type": "application/json" };
  if (tg && tg.initData) headers.Authorization = `tma ${tg.initData}`;
  const response = await fetch(path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  if (!response.ok) throw new ApiError(response.status);
  return response.json();
}

export const api = {
  bootstrap: () => request("/api/bootstrap"),
  overview: () => request(`/api/overview?tz=${tzOffset()}`),
  analytics: () => request(`/api/analytics?tz=${tzOffset()}`),
  history: () => request("/api/history"),
  historyDetail: (id) => request(`/api/history/${id}`),
  records: () => request("/api/records"),
  progressExercises: () => request("/api/progress/exercises"),
  progress: (exerciseId) => request(`/api/progress?exercise_id=${exerciseId}`),
  last: (exerciseId) => request(`/api/last?exercise_id=${exerciseId}`),
  startWorkout: () => request("/api/workout/start", { method: "POST" }),
  finishWorkout: () => request("/api/workout/finish", { method: "POST" }),
  addSet: (body) => request("/api/sets", { method: "POST", body }),
  undoSet: () => request("/api/sets/last", { method: "DELETE" }),
  createExercise: (body) => request("/api/exercises", { method: "POST", body }),
  saveSettings: (body) => request("/api/settings", { method: "POST", body }),
};