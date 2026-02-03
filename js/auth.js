// auth.js
(function () {
    const currentUser = JSON.parse(sessionStorage.getItem('currentUser'));
    const path = window.location.pathname;
    const page = path.split("/").pop();

    // If there is NO logged in: 
    //It can only be in index.html. If you try to go somewhere else, log in.
    if (!currentUser) {
        if (page !== "index.html" && page !== "") {
            window.location.href = "index.html";
        }
    } 
    
    //Yes YES there is a logged in:
    else {
        // If you are already logged in, you cannot return to the index (Login)
        if (page === "index.html" || page === "") {
            redireccionarSegunRol(currentUser.role);
        }

        // Rules for ADMIN
        if (currentUser.role === 'admin') {
            // The admin CANNOT enter user.html
            if (page === "user.html") {
                window.location.href = "dashboard.html";
            }
        } 

        // Rules for the USER (employee/student)
        else {
            // The normal user CANNOT enter dashboard.html (which is for the admin)
            if (page === "dashboard.html") {
                window.location.href = "user.html";
            }
        }
    }

    // Función auxiliar para mover al usuario a su página principal
    function redireccionarSegunRol(role) {
        if (role === 'admin') {
            window.location.href = "dashboard.html";
        } else {
            window.location.href = "user.html";
        }
    }
})();

// Global Logout function to use on all logout buttons
window.logout = () => {
    sessionStorage.removeItem('currentUser');
    window.location.href = "index.html";
};