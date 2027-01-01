const RAW_API_BASE = (import.meta.env.VITE_API_BASE_URL || '').trim();
// Strip trailing slashes and an accidental trailing "/api" segment so paths never double up.
const API_BASE = RAW_API_BASE.replace(/\/+$/, '').replace(/\/api$/i, '');

async function requestJson(path, options) {
  const url = `${API_BASE}${path}`;
  let response;
  try {
    response = await fetch(url, options);
  } catch {
    const isMixedContent =
      typeof window !== 'undefined' &&
      window.location.protocol === 'https:' &&
      url.startsWith('http://');
    if (isMixedContent) {
      throw new Error(
        `Blocked insecure HTTP request (${url}) from an HTTPS page. Use an https:// backend URL in VITE_API_BASE_URL and redeploy.`
      );
    }
    throw new Error(
      `Could not reach ${url}. Check that: (1) VITE_API_BASE_URL is the exact https:// backend URL, (2) the backend is running and awake (open ${API_BASE || window.location.origin}/api/health), and (3) the backend allows CORS from ${typeof window !== 'undefined' ? window.location.origin : 'this domain'}.`
    );
  }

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
      if (response.status === 404) {
        message = API_BASE
          ? `Endpoint not found (404) at ${url}. Verify VITE_API_BASE_URL points to your deployed FastAPI backend.`
          : `Endpoint not found (404) at ${url}. Set VITE_API_BASE_URL to your deployed FastAPI backend URL in Vercel and redeploy.`;
      } else if (response.status >= 500) {
        message = `Backend error (${response.status}) at ${url}. Make sure the FastAPI server is running.`;
      } else {
        message = `Request failed (${response.status})`;
      }
    }
    throw new Error(message);
  }

  return response.json();
}

export async function validateIdentifiers(inputs) {
  return requestJson('/api/validate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ inputs }),
  });
}

export async function fetchReferenceData() {
  return requestJson('/api/reference');
}
