
const AUTH_API = "http://127.0.0.1:5000/api/auth";

// LOGIN
const loginForm = document.getElementById("loginForm");

if (loginForm) {
    loginForm.addEventListener("submit", async function(event) {
        event.preventDefault();

        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;
        const message = document.getElementById("loginMessage");

        try {
            const response = await fetch(`${AUTH_API}/login`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "include",
                body: JSON.stringify({ email, password })
            });

            const data = await response.json();

            if (!response.ok) {
                message.textContent = data.message;
                message.style.color = "red";
                return;
            }

            message.textContent = "Login successful!";
            message.style.color = "green";

            window.location.href = "index.html";

        } catch (error) {
            console.error(error);
            message.textContent = "Unable to connect to server";
            message.style.color = "red";
        }
    });
}


// REGISTER
const registerForm = document.getElementById("registerForm");

if (registerForm) {
    registerForm.addEventListener("submit", async function(event) {
        event.preventDefault();

        const name = document.getElementById("name").value.trim();
        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;
        const role = document.getElementById("role").value;
        const message = document.getElementById("registerMessage");

        if (!role) {
            message.textContent = "Please select Admin or Staff.";
            message.style.color = "red";
            return;
        }

        try {
            const response = await fetch(`${AUTH_API}/register`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "include",
                body: JSON.stringify({
                    name,
                    email,
                    password,
                    role
                })
            });

            const data = await response.json();

            if (!response.ok) {
                message.textContent = data.message;
                message.style.color = "red";
                return;
            }

            message.textContent =
                `Registration successful as ${role.toUpperCase()}! Please login.`;

            message.style.color = "green";

            registerForm.reset();

        } catch (error) {
            console.error(error);
            message.textContent = "Unable to connect to server";
            message.style.color = "red";
        }
    });
}
