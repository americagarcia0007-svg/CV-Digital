
const mensajeCV = document.getElementById("mensajeCV");

// ESCAPAR TEXTO PARA MOSTRARLO EN HTML
function escaparHTML(texto) {
    return String(texto || "").replace(/[&<>"']/g, caracter => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[caracter]);
}

// MOSTRAR REGISTROS EN UNA SECCIÓN
function mostrarRegistros(contenedor, registros, construirHTML) {
    if (!registros || registros.length === 0) {
        contenedor.innerHTML = "<p>No hay información registrada.</p>";
        return;
    }

    contenedor.innerHTML = registros.map(construirHTML).join("");
}

// CARGAR DATOS DEL PERFIL
async function cargarPerfilCV(token) {
    const result = await apiRequest(
        "/api/profile",
        "GET",
        null,
        token
    );

    const perfil = result.profile || {};

    document.getElementById("cvNombre").textContent =
        perfil.username || "Nombre no registrado";

    document.getElementById("cvCorreo").textContent =
        perfil.email || "";

    document.getElementById("cvTelefono").textContent =
        perfil.phone ? "Teléfono: " + perfil.phone : "";

    document.getElementById("cvPerfil").innerHTML = `
        <p><strong>CURP:</strong> ${escaparHTML(perfil.curp || "No registrada")}</p>
    `;
}

// CARGAR FORMACIÓN ACADÉMICA
async function cargarFormacionCV(token) {
    const result = await apiRequest(
        "/api/academic",
        "GET",
        null,
        token
    );

    mostrarRegistros(
        document.getElementById("cvFormacion"),
        result.records,
        registro => `
            <article>
                <h3>${escaparHTML(registro.level)}</h3>
                <p><strong>Institución:</strong> ${escaparHTML(registro.institution)}</p>
                <p><strong>Periodo:</strong>
                    ${escaparHTML(registro.start_date || "")}
                    - ${escaparHTML(registro.end_date || "Actualidad")}
                </p>
                <p>${escaparHTML(registro.description)}</p>
            </article>
        `
    );
}

// CARGAR FORMACIÓN EXTRACURRICULAR
async function cargarExtracurricularCV(token) {
    const result = await apiRequest(
        "/api/extracurricular",
        "GET",
        null,
        token
    );

    mostrarRegistros(
        document.getElementById("cvExtracurricular"),
        result.records,
        registro => `
            <article>
                <h3>${escaparHTML(registro.title)}</h3>
                <p><strong>Tipo:</strong> ${escaparHTML(registro.type || "")}</p>
                <p><strong>Institución:</strong> ${escaparHTML(registro.institution)}</p>
                <p><strong>Fecha:</strong> ${escaparHTML(registro.date)}</p>
                <p>${escaparHTML(registro.description)}</p>
            </article>
        `
    );
}

// CARGAR EXPERIENCIA LABORAL
async function cargarExperienciaCV(token) {
    const result = await apiRequest(
        "/api/experience",
        "GET",
        null,
        token
    );

    mostrarRegistros(
        document.getElementById("cvExperiencia"),
        result.records,
        registro => `
            <article>
                <h3>${escaparHTML(registro.position)}</h3>
                <p><strong>Empresa:</strong> ${escaparHTML(registro.company)}</p>
                <p><strong>Periodo:</strong>
                    ${escaparHTML(registro.start_date || "")}
                    - ${escaparHTML(registro.end_date || "Actualidad")}
                </p>
                <p>${escaparHTML(registro.description)}</p>
            </article>
        `
    );
}

// CARGAR PROYECTOS
async function cargarProyectosCV(token) {
    const result = await apiRequest(
        "/api/projects",
        "GET",
        null,
        token
    );

    mostrarRegistros(
        document.getElementById("cvProyectos"),
        result.records,
        registro => `
            <article>
                <h3>${escaparHTML(registro.title)}</h3>
                <p><strong>Materia o área:</strong> ${escaparHTML(registro.subject)}</p>
                <p><strong>Fecha:</strong> ${escaparHTML(registro.date || "")}</p>
                <p>${escaparHTML(registro.description)}</p>
            </article>
        `
    );
}

// CARGAR HABILIDADES
async function cargarHabilidadesCV(token) {
    const result = await apiRequest(
        "/api/skills",
        "GET",
        null,
        token
    );

    mostrarRegistros(
        document.getElementById("cvHabilidades"),
        result.records,
        registro => `
            <article>
                <h3>${escaparHTML(registro.name)}</h3>
                <p><strong>Categoría:</strong> ${escaparHTML(registro.category)}</p>
                <p>${escaparHTML(registro.description)}</p>
            </article>
        `
    );
}

// CARGAR INTERESES
async function cargarInteresesCV(token) {
    const result = await apiRequest(
        "/api/interests",
        "GET",
        null,
        token
    );

    mostrarRegistros(
        document.getElementById("cvIntereses"),
        result.records,
        registro => `
            <article>
                <h3>${escaparHTML(registro.name)}</h3>
                <p><strong>Categoría:</strong> ${escaparHTML(registro.category)}</p>
            </article>
        `
    );
}

// CARGAR TODO EL CV
async function cargarCV() {
    const token = localStorage.getItem("token");

    try {
        await Promise.all([
            cargarPerfilCV(token),
            cargarFormacionCV(token),
            cargarExtracurricularCV(token),
            cargarExperienciaCV(token),
            cargarProyectosCV(token),
            cargarHabilidadesCV(token),
            cargarInteresesCV(token)
        ]);

        mensajeCV.textContent = "Currículum actualizado.";

    } catch (error) {
        mensajeCV.textContent =
            "No fue posible cargar toda la información: " + error.message;
    }
}

// IMPRIMIR O GUARDAR COMO PDF
document.getElementById("btnImprimir").addEventListener("click", () => {
    window.print();
});

// VOLVER AL PANEL
document.getElementById("btnVolver").addEventListener("click", () => {
    window.location.href = "../index.html";
});

// CERRAR SESIÓN
document.getElementById("btnCerrarSesion").addEventListener("click", async () => {
    await cerrarSesion();
    window.location.href = "../index.html";
});

// INICIAR MÓDULO
async function iniciarCV() {
    const usuario = await obtenerUsuario();

    if (!usuario) {
        window.location.href = "../index.html";
        return;
    }

    await cargarCV();
}

iniciarCV();
