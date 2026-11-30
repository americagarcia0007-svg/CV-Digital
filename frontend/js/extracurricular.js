
const formExtracurricular = document.getElementById("formExtracurricular");
const listaExtracurricular = document.getElementById("listaExtracurricular");
const mensajeExtracurricular = document.getElementById("mensajeExtracurricular");
const btnGuardar = document.getElementById("btnGuardar");

let actividadEditando = null;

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

// CONSULTAR ACTIVIDADES
async function cargarActividades() {
    try {
        const token = localStorage.getItem("token");

        const result = await apiRequest(
            "/api/extracurricular",
            "GET",
            null,
            token
        );

        mostrarActividades(result.records || []);

    } catch (error) {
        listaExtracurricular.textContent = error.message;
    }
}

// MOSTRAR ACTIVIDADES
function mostrarActividades(registros) {
    listaExtracurricular.innerHTML = "";

    if (registros.length === 0) {
        listaExtracurricular.innerHTML =
            "<p>Aún no tienes actividades registradas.</p>";
        return;
    }

    registros.forEach(registro => {
        const tarjeta = document.createElement("article");

        tarjeta.innerHTML = `
            <h3>${escaparHTML(registro.title)}</h3>

            <p><strong>Tipo:</strong> ${escaparHTML(registro.type)}</p>

            <p><strong>Institución:</strong>
                ${escaparHTML(registro.institution || "No especificada")}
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

        listaExtracurricular.appendChild(tarjeta);
    });
}

// GUARDAR O ACTUALIZAR ACTIVIDAD
formExtracurricular.addEventListener("submit", async (e) => {
    e.preventDefault();

    const datos = {
        type: document.getElementById("tipoActividad").value,
        title: document.getElementById("tituloActividad").value.trim(),
        institution: document.getElementById("institucion").value.trim(),
        date: document.getElementById("fechaActividad").value,
        description: document.getElementById("descripcion").value.trim()
    };

    try {
        const token = localStorage.getItem("token");

        let result;

        if (actividadEditando) {
            result = await apiRequest(
                `/api/extracurricular/${actividadEditando}`,
                "PUT",
                datos,
                token
            );
        } else {
            result = await apiRequest(
                "/api/extracurricular",
                "POST",
                datos,
                token
            );
        }

        mensajeExtracurricular.textContent =
            result.message || "Actividad guardada correctamente.";

        formExtracurricular.reset();
        actividadEditando = null;
        btnGuardar.textContent = "Guardar actividad";

        await cargarActividades();

    } catch (error) {
        mensajeExtracurricular.textContent = error.message;
    }
});

// EDITAR Y ELIMINAR ACTIVIDADES
listaExtracurricular.addEventListener("click", async (e) => {
    const id = e.target.dataset.id;

    if (!id) return;

    const token = localStorage.getItem("token");

    // EDITAR
    if (e.target.classList.contains("btnEditar")) {
        try {
            const result = await apiRequest(
                "/api/extracurricular",
                "GET",
                null,
                token
            );

            const registro = (result.records || []).find(item => item.id === id);

            if (!registro) return;

            document.getElementById("tipoActividad").value = registro.type;
            document.getElementById("tituloActividad").value = registro.title;
            document.getElementById("institucion").value = registro.institution || "";
            document.getElementById("fechaActividad").value = registro.date || "";
            document.getElementById("descripcion").value = registro.description || "";

            actividadEditando = id;
            btnGuardar.textContent = "Actualizar actividad";
            mensajeExtracurricular.textContent = "Editando actividad.";

            window.scrollTo({ top: 0, behavior: "smooth" });

        } catch (error) {
            mensajeExtracurricular.textContent = error.message;
        }
    }

    // ELIMINAR
    if (e.target.classList.contains("btnEliminar")) {
        if (!confirm("¿Estás seguro de eliminar esta actividad?")) {
            return;
        }

        try {
            const result = await apiRequest(
                `/api/extracurricular/${id}`,
                "DELETE",
                null,
                token
            );

            mensajeExtracurricular.textContent =
                result.message || "Actividad eliminada correctamente.";

            if (actividadEditando === id) {
                formExtracurricular.reset();
                actividadEditando = null;
                btnGuardar.textContent = "Guardar actividad";
            }

            await cargarActividades();

        } catch (error) {
            mensajeExtracurricular.textContent = error.message;
        }
    }
});

// CANCELAR EDICIÓN AL LIMPIAR EL FORMULARIO
formExtracurricular.addEventListener("reset", () => {
    actividadEditando = null;
    btnGuardar.textContent = "Guardar actividad";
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
async function iniciarExtracurricular() {
    const usuario = await obtenerUsuario();

    if (!usuario) {
        window.location.href = "../index.html";
        return;
    }

    await cargarActividades();
}

iniciarExtracurricular();
