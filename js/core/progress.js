// Progreso del estudiante (localStorage): escenas visitadas y lecciones completadas
const KEY = 'vibrolab.progress.v1';

function load() {
  try { return JSON.parse(localStorage.getItem(KEY)) || { scenes: {} }; } catch { return { scenes: {} }; }
}
function save(p) { localStorage.setItem(KEY, JSON.stringify(p)); }
function scene(p, id) { return (p.scenes[id] ||= { visited: false, lessons: {} }); }

export function markVisited(id) { const p = load(); scene(p, id).visited = true; save(p); }
export function markLesson(id, lessonId) { const p = load(); scene(p, id).lessons[lessonId] = true; save(p); }
export function lessonsDone(id) { return { ...(load().scenes[id]?.lessons || {}) }; }
export function resetLessons(id) { const p = load(); scene(p, id).lessons = {}; save(p); }
export function sceneProgress(id) { const s = load().scenes[id]; return { visited: !!s?.visited, done: Object.keys(s?.lessons || {}).length }; }
