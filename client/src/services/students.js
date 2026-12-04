export const STUDENT_STORAGE_KEY = 'springSpreeStudent';

export async function registerStudent(formData) {
  let response;
  try {
    response = await fetch('/api/students/register', {
      method: 'POST', body: formData, credentials: 'same-origin', signal: AbortSignal.timeout(15000),
    });
  } catch {
    throw new Error('Unable to connect to the server. Please try again.');
  }
  const result = await response.json().catch(() => null);
  if (!response.ok) throw new Error(result?.message || 'Registration failed. Please try again.');
  const student = result?.student;
  if (!student || !['id', 'name', 'rollNumber', 'email'].every(key => typeof student[key] === 'string' && student[key])) {
    throw new Error('The server returned incomplete registration details. Please try again.');
  }
  return { id: student.id, name: student.name, roll: student.rollNumber, email: student.email, hasPhoto: student.hasPhoto };
}

export function readStudent() {
  try {
    const student = JSON.parse(sessionStorage.getItem(STUDENT_STORAGE_KEY));
    return student && ['id', 'name', 'roll', 'email'].every(key => typeof student[key] === 'string' && student[key]) ? student : null;
  } catch { return null; }
}

export function studentPhotoUrl(student) {
  return student.hasPhoto === false ? null : `/api/students/${encodeURIComponent(student.id)}/photo`;
}
