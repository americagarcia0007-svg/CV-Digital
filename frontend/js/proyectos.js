
const formProyecto = document.getElementById("formProyecto");
const listaProyectos = document.getElementById("listaProyectos");
const mensajeProyecto = document.getElementById("mensajeProyecto");
const btnGuardar = document.getElementById("btnGuardar");

let proyectoEditando = null;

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

// CONSULTAR PROYECTOS
async function cargarProyectos() {
    try {
        const token = localStorage.getItem("token");

        const result = await apiRequest(
            "/api/projects",
            "GET",
            null,
            token
        );

        mostrarProyectos(result.records || []);

    } catch (error) {
        listaProyectos.textContent = error.message;
    }
}

// MOSTRAR PROYECTOS
function mostrarProyectos(registros) {
    listaProyectos.innerHTML = "";

    if (registros.length === 0) {
        listaProyectos.innerHTML =
            "<p>Aún no tienes proyectos registrados.</p>";
        return;
    }

    registros.forEach(registro => {
        const tarjeta = document.createElement("article");

        tarjeta.innerHTML = `
            <h3>${escaparHTML(registro.title)}</h3>

            <p><strong>Materia o área:</strong>
                ${escaparHTML(registro.subject || "No especificada")}
            </p>

            <p><strong>Fecha:</strong>
                ${escaparHTML(registro.date || "No especificada")}
            </p>

            <p><strong>Descripción:</strong>
                ${escaparHTML(registro.description || "Sin descripción")}
            </p>

            <button type="button" class="btnEditar" data-id="${escaparHTML(registro.id)}">
                Editar
            </button>

            <button type="button" class="btnEliminar" data-id="${escaparHTML(registro.id)}">
                Eliminar
            </button>
        `;

        listaProyectos.appendChild(tarjeta);
    });
}

// GUARDAR O ACTUALIZAR PROYECTO
formProyecto.addEventListener("submit", async (e) => {
    e.preventDefault();

    const datos = {
        title: document.getElementById("titulo").value.trim(),
        subject: document.getElementById("materia").value.trim(),
        date: document.getElementById("fecha").value,
        description: document.getElementById("descripcion").value.trim()
    };

    try {
        const token = localStorage.getItem("token");

        let result;

        if (proyectoEditando) {
            result = await apiRequest(
                `/api/projects/${proyectoEditando}`,
                "PUT",
                datos,
                token
            );
        } else {
            result = await apiRequest(
                "/api/projects",
                "POST",
                datos,
                token
            );
        }

        mensajeProyecto.textContent =
            result.message || "Proyecto guardado correctamente.";

        formProyecto.reset();
        proyectoEditando = null;
        btnGuardar.textContent = "Guardar proyecto";

        await cargarProyectos();

    } catch (error) {
        mensajeProyecto.textContent = error.message;
    }
});

// EDITAR Y ELIMINAR PROYECTOS
listaProyectos.addEventListener("click", async (e) => {
    const id = e.target.dataset.id;

    if (!id) return;

    const token = localStorage.getItem("token");

    // EDITAR
    if (e.target.classList.contains("btnEditar")) {
        try {
            const result = await apiRequest(
                "/api/projects",
                "GET",
                null,
                token
            );

            const registro = (result.records || []).find(item => item.id === id);

            if (!registro) return;

            document.getElementById("titulo").value = registro.title;
            document.getElementById("materia").value = registro.subject || "";
            document.getElementById("fecha").value = registro.date || "";
            document.getElementById("descripcion").value = registro.description || "";

            proyectoEditando = id;
            btnGuardar.textContent = "Actualizar proyecto";
            mensajeProyecto.textContent = "Editando proyecto.";

            window.scrollTo({ top: 0, behavior: "smooth" });

        } catch (error) {
            mensajeProyecto.textContent = error.message;
        }
    }

    // ELIMINAR
    if (e.target.classList.contains("btnEliminar")) {
        if (!confirm("¿Estás seguro de eliminar este proyecto?")) {
            return;
        }

        try {
            const result = await apiRequest(
                `/api/projects/${id}`,
                "DELETE",
                null,
                token
            );

            mensajeProyecto.textContent =
                result.message || "Proyecto eliminado correctamente.";

            if (proyectoEditando === id) {
                formProyecto.reset();
                proyectoEditando = null;
                btnGuardar.textContent = "Guardar proyecto";
            }

            await cargarProyectos();

        } catch (error) {
            mensajeProyecto.textContent = error.message;
        }
    }
});

// CANCELAR EDICIÓN AL LIMPIAR EL FORMULARIO
formProyecto.addEventListener("reset", () => {
    proyectoEditando = null;
    btnGuardar.textContent = "Guardar proyecto";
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
async function iniciarProyectos() {
    const usuario = await obtenerUsuario();

    if (!usuario) {
        window.location.href = "../index.html";
        return;
    }

    await cargarProyectos();
}

iniciarProyectos();
