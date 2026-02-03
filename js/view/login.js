const API_URL = "http://localhost:3000/users"; //We created the constant to call the API or the database summarized with the JSON server

//We are manipulating the DOM and calling the IDs to use them for the registration and login logic.
document.addEventListener('DOMContentLoaded', () => {
    const views = {
        login: document.getElementById('view-login'),
        register: document.getElementById('view-register'),
        forgot: document.getElementById('view-forgot')
    };

    function switchView(viewName) {
        Object.values(views).forEach(v => v.classList.add('d-none'));
        views[viewName].classList.remove('d-none');
    }

    //View navigation
    document.getElementById('btn-to-register').onclick = () => switchView('register');
    document.getElementById('btn-to-forgot').onclick = () => switchView('forgot');
    document.getElementById('btn-to-login-1').onclick = () => switchView('login');
    document.getElementById('btn-to-login-2').onclick = () => switchView('login');

    //Logic the login
    document.getElementById('form-login').onsubmit = async (e) => {
        e.preventDefault();
        const email = document.getElementById('login-email').value.trim();
        const pass = document.getElementById('login-pass').value;

        try {
            // We search for the user by email and password in the json-server
            const res = await fetch(`${API_URL}?email=${email}&password=${pass}`);
            const users = await res.json();

            if (users.length > 0) {
                const currentUser = users[0];

                // We save the user in the session to use their data in the dashboards
                sessionStorage.setItem('currentUser', JSON.stringify(currentUser));

                Swal.fire({
                    icon: 'success',
                    title: `Welcome ${currentUser.fullName}`,
                    showConfirmButton: false,
                    timer: 1500
                }).then(() => {
                    // ROLE-BASED REDIRECTION 
                    // If the role is "admin" (burned into the JSON), it goes to the professional dashboard.
                    if (currentUser.role === "admin") {
                        window.location.href = "dashboard.html";
                    }
                    //For any other user (even if they do not have the role field explicitly defined)
                    else {
                        window.location.href = "user.html";
                    }
                });
            } else {
                Swal.fire({ icon: 'error', title: 'Invalid credentials', text: 'Please check your email and password.' });
            }
        } catch (err) {
            Swal.fire('Error', 'Server is not responding. Make sure json-server is running.', 'error');
        }
    };

    // logic the resgister
    document.getElementById('form-register').onsubmit = async (e) => {
        e.preventDefault();

        //We obtain the current date for registration
        const today = new Date();
        const formattedDate = `${today.getDate()}/${today.getMonth() + 1}/${today.getFullYear()}`;

        const newUser = {
            fullName: document.getElementById('reg-name').value.trim(),
            email: document.getElementById('reg-email').value.trim(),
            password: document.getElementById('reg-pass').value,
            role: "user", // We ensure that new users are always users
            tasks: [],
            date: formattedDate
        };

        //error handling
        try {
            const check = await fetch(`${API_URL}?email=${newUser.email}`);
            const existing = await check.json();

            if (existing.length > 0) {
                return Swal.fire('Error', 'This email is already registered', 'warning');
            }

            //In this part we handle the message to the user that everything went well and take them to the login page to log in.
            await Swal.fire('Success',
                'Account created successfully!',
                'success'
            ).then(() => switchView('login'));

            //http request method
            await fetch(API_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(newUser)
            });

            //Error message for user registration failed
        } catch (err) {
            Swal.fire(
                'Error',
                'Registration failed',
                'error'
            );
        }
    };

    // Logic for password
    document.getElementById('form-forgot').onsubmit = async (e) => {
        e.preventDefault();
        const email = document.getElementById('forgot-email').value.trim();
        const newPass = document.getElementById('forgot-new-pass').value;

        //error handling
        try {
            const res = await fetch(`${API_URL}?email=${email}`);
            const users = await res.json();

            if (users.length > 0) {
                const user = users[0];

                //We use SweetAlert2 to call and notify the user about their status, whether the password has been updated or not.
                await Swal.fire({
                    position: "top-end",
                    icon: "success",
                    title: "Your work has been saved",
                    showConfirmButton: false,
                    timer: 1500
                }).then(() => switchView('login'));

                // We updated the password using the found user ID.
                await fetch(`${API_URL}/${user.id}`, {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ password: newPass })
                });

            } else {
                Swal.fire('Error', 'User not found', 'error');
            }

        } catch (err) {
            Swal.fire('Error', 'Could not update password', 'error');
        }

    };

});