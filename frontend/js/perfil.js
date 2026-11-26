// ELEMENTOS DEL FORMULARIO
const formPerfil = document.getElementById("formPerfil");
const mensajePerfil = document.getElementById("mensajePerfil");

// CARGAR INFORMACION DEL PERFIL
async function cargarPerfil() {

    try {
        const result = await obtenerPerfil();
        const perfil = result.profile;

        document.getElementById("perfilNombre").value = perfil.username;
        document.getElementById("perfilCorreo").value = perfil.email;
        document.getElementById("perfilTelefono").value = perfil.phone || "";
        document.getElementById("perfilCurp").value = perfil.curp || "";

    } catch (error) {
        mensajePerfil.textContent = error.message;

        if (error.message.includes("sesión")) {
            cerrarSesion();
            window.location.href = "../index.html";
        }
    }
}

// GUARDAR CAMBIOS
formPerfil.addEventListener("submit", async (e) => {
    e.preventDefault();

    mensajePerfil.textContent = "Guardando cambios...";

    try {
        const result = await guardarPerfil(
            document.getElementById("perfilTelefono").value,
            document.getElementById("perfilCurp").value
        );

        mensajePerfil.textContent = result.message;

    } catch (error) {
        mensajePerfil.textContent = error.message;
    }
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

// COMPROBAR SESION
async function iniciarPerfil() {
    const usuario = await obtenerUsuario();

    if (!usuario) {
        window.location.href = "../index.html";
        return;
    }

    await cargarPerfil();
}

iniciarPerfil();