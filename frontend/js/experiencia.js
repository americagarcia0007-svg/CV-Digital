
const formExperiencia = document.getElementById("formExperiencia");
const listaExperiencia = document.getElementById("listaExperiencia");
const mensajeExperiencia = document.getElementById("mensajeExperiencia");
const btnGuardar = document.getElementById("btnGuardar");
const trabajoActual = document.getElementById("trabajoActual");
const fechaFin = document.getElementById("fechaFin");

let experienciaEditando = null;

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

// CONTROLAR FECHA DE FINALIZACION
trabajoActual.addEventListener("change", () => {
    fechaFin.disabled = trabajoActual.checked;

    if (trabajoActual.checked) {
        fechaFin.value = "";
    }
});

// CONSULTAR EXPERIENCIAS
async function cargarExperiencias() {
    try {
        const token = localStorage.getItem("token");

        const result = await apiRequest(
            "/api/experience",
            "GET",
            null,
            token
        );

        mostrarExperiencias(result.records || []);

    } catch (error) {
        listaExperiencia.textContent = error.message;
    }
}

// MOSTRAR EXPERIENCIAS
function mostrarExperiencias(registros) {
    listaExperiencia.innerHTML = "";

    if (registros.length === 0) {
        listaExperiencia.innerHTML =
            "<p>Aún no tienes experiencias registradas.</p>";
        return;
    }

    registros.forEach(registro => {
        const tarjeta = document.createElement("article");

        tarjeta.innerHTML = `
            <h3>${escaparHTML(registro.position)}</h3>

            <p><strong>Empresa:</strong>
                ${escaparHTML(registro.company)}
            </p>

            <p><strong>Inicio:</strong>
                ${escaparHTML(registro.start_date || "No especificado")}
            </p>

            <p><strong>Finalización:</strong>
                ${escaparHTML(registro.end_date || "Actualmente")}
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

        listaExperiencia.appendChild(tarjeta);
    });
}

// GUARDAR O ACTUALIZAR EXPERIENCIA
formExperiencia.addEventListener("submit", async (e) => {
    e.preventDefault();

    const datos = {
        company: document.getElementById("empresa").value.trim(),
        position: document.getElementById("puesto").value.trim(),
        start_date: document.getElementById("fechaInicio").value,
        end_date: trabajoActual.checked ? "" : fechaFin.value,
        description: document.getElementById("descripcion").value.trim()
    };

    try {
        const token = localStorage.getItem("token");

        let result;

        if (experienciaEditando) {
            result = await apiRequest(
                `/api/experience/${experienciaEditando}`,
                "PUT",
                datos,
                token
            );
        } else {
            result = await apiRequest(
                "/api/experience",
                "POST",
                datos,
                token
            );
        }

        mensajeExperiencia.textContent =
            result.message || "Experiencia guardada correctamente.";

        formExperiencia.reset();
        fechaFin.disabled = false;
        experienciaEditando = null;
        btnGuardar.textContent = "Guardar experiencia";

        await cargarExperiencias();

    } catch (error) {
        mensajeExperiencia.textContent = error.message;
    }
});

// EDITAR Y ELIMINAR EXPERIENCIAS
listaExperiencia.addEventListener("click", async (e) => {
    const id = e.target.dataset.id;

    if (!id) return;

    const token = localStorage.getItem("token");

    // EDITAR
    if (e.target.classList.contains("btnEditar")) {
        try {
            const result = await apiRequest(
                "/api/experience",
                "GET",
                null,
                token
            );

            const registro = (result.records || []).find(item => item.id === id);

            if (!registro) return;

            document.getElementById("empresa").value = registro.company;
            document.getElementById("puesto").value = registro.position;
            document.getElementById("fechaInicio").value = registro.start_date || "";
            fechaFin.value = registro.end_date || "";
            document.getElementById("descripcion").value = registro.description || "";

            trabajoActual.checked = !registro.end_date;
            fechaFin.disabled = trabajoActual.checked;

            experienciaEditando = id;
            btnGuardar.textContent = "Actualizar experiencia";
            mensajeExperiencia.textContent = "Editando experiencia.";

            window.scrollTo({ top: 0, behavior: "smooth" });

        } catch (error) {
            mensajeExperiencia.textContent = error.message;
        }
    }

    // ELIMINAR
    if (e.target.classList.contains("btnEliminar")) {
        if (!confirm("¿Estás seguro de eliminar esta experiencia?")) {
            return;
        }

        try {
            const result = await apiRequest(
                `/api/experience/${id}`,
                "DELETE",
                null,
                token
            );

            mensajeExperiencia.textContent =
                result.message || "Experiencia eliminada correctamente.";

            if (experienciaEditando === id) {
                formExperiencia.reset();
                fechaFin.disabled = false;
                experienciaEditando = null;
                btnGuardar.textContent = "Guardar experiencia";
            }

            await cargarExperiencias();

        } catch (error) {
            mensajeExperiencia.textContent = error.message;
        }
    }
});

// CANCELAR EDICION AL LIMPIAR EL FORMULARIO
formExperiencia.addEventListener("reset", () => {
    experienciaEditando = null;
    btnGuardar.textContent = "Guardar experiencia";
});

// VOLVER AL PANEL
document.getElementById("btnVolver").addEventListener("click", () => {
    window.location.href = "../index.html";
});

// CERRAR SESION
document.getElementById("btnCerrarSesion").addEventListener("click", async () => {
    await cerrarSesion();
    window.location.href = "../index.html";
});

// INICIAR MODULO
async function iniciarExperiencia() {
    const usuario = await obtenerUsuario();

    if (!usuario) {
        window.location.href = "../index.html";
        return;
    }

    await cargarExperiencias();
}

iniciarExperiencia();
