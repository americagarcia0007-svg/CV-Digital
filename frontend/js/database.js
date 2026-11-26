
const API_URL = "https://cv-digital-api.cv-digital-api.workers.dev";

// REALIZAR PETICIONES AL BACKEND
async function apiRequest(endpoint, method = "GET", data = null, token = null) {
    const options = {
        method,
        headers: {
            "Content-Type": "application/json"
        }
    };

    if (data) {
        options.body = JSON.stringify(data);
    }

    if (token) {
        options.headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(`${API_URL}${endpoint}`, options);
    const result = await response.json();

    if (!response.ok) {
        throw new Error(result.error || "Ocurrió un error");
    }

    return result;
}
