
// REGISTRAR USUARIO
async function registrarUsuario(username, email, phone, password) {
    const result = await apiRequest("/api/register", "POST", {
        username,
        email,
        phone,
        password
    });

    localStorage.setItem("token", result.token);
    localStorage.setItem("usuario", JSON.stringify(result.user));

    return result;
}

// INICIAR SESION
async function iniciarSesion(email, password) {
    const result = await apiRequest("/api/login", "POST", {
        email,
        password
    });

    localStorage.setItem("token", result.token);
    localStorage.setItem("usuario", JSON.stringify(result.user));

    return result;
}

// OBTENER USUARIO ACTUAL
async function obtenerUsuario() {
    const token = localStorage.getItem("token");

    if (!token) {
        return null;
    }

    try {
        const result = await apiRequest("/api/me", "GET", null, token);
        return result.user;
    } catch (error) {
        localStorage.removeItem("token");
        localStorage.removeItem("usuario");
        return null;
    }
}

// CERRAR SESION
async function cerrarSesion() {
    const token = localStorage.getItem("token");

    try {
        if (token) {
            await apiRequest("/api/logout", "POST", null, token);
        }
    } finally {
        localStorage.removeItem("token");
        localStorage.removeItem("usuario");
    }
}

// OBTENER PERFIL
async function obtenerPerfil() {
    const token = localStorage.getItem("token");

    return await apiRequest("/api/profile", "GET", null, token);
}

// GUARDAR PERFIL
async function guardarPerfil(phone, curp) {
    const token = localStorage.getItem("token");

    return await apiRequest("/api/profile", "POST", {
        phone,
        curp
    }, token);
}