const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

export async function validateIdentifiers(inputs) {
  const response = await fetch(`${API_BASE}/api/validate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ inputs }),
  });

  if (!response.ok) {
    let message = '';
    try {
      const data = await response.json();
      if (typeof data.detail === 'string') {
        message = data.detail;
      } else if (Array.isArray(data.detail) && data.detail[0]?.msg) {
        message = data.detail[0].msg;
      }
    } catch {
      // ignore non-JSON error body
    }

    if (!message) {
      if (response.status >= 500) {
        message = `Backend error (${response.status}). Make sure the FastAPI server is running on http://127.0.0.1:8000.`;
      } else {
        message = `Request failed (${response.status})`;
      }
    }
    throw new Error(message);
  }

  return response.json();
}

export async function fetchReferenceData() {
  const response = await fetch(`${API_BASE}/api/reference`);
  if (!response.ok) {
    throw new Error(`Failed to load reference mappings (${response.status})`);
  }
  return response.json();
}
