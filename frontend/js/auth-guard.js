
const AUTH_GUARD_API = "http://127.0.0.1:5000/api/auth";

async function checkAuthentication() {
    try {
        const response = await fetch(`${AUTH_GUARD_API}/me`, {
            credentials: "include"
        });

        if (!response.ok) {
            window.location.href = "login.html";
            return;
        }

        const data = await response.json();
        const user = data.user;

        // Admin-only page protection
        const isUsersPage = window.location.pathname.endsWith("users.html");

        if (isUsersPage && user.role !== "admin") {
            alert("Access denied! Admin privileges required.");
            window.location.href = "index.html";
            return;
        }

        // Show Staff Management link only to Admin
        const staffLinks = document.querySelectorAll(
            'a[href="users.html"]'
        );

        staffLinks.forEach(link => {
            link.style.display =
                user.role === "admin" ? "flex" : "none";
        });

        // Update profile details
        const profileName = document.getElementById("profileName");
        const profileRole = document.getElementById("profileRole");
        const profileInitial = document.getElementById("profileInitial");

        if (profileName) {
            profileName.textContent = user.name;
        }

        if (profileRole) {
            profileRole.textContent =
                user.role === "admin" ? "Administrator" : "Staff";
        }

        if (profileInitial) {
            profileInitial.textContent =
                user.name.charAt(0).toUpperCase();
        }

        // Hide Login/Register and show Logout
        const authLinks = document.getElementById("sidebarAuthLinks");
        const logoutButton = document.getElementById("logoutButton");

        if (authLinks) {
            authLinks.style.display = "none";
        }

        if (logoutButton) {
            logoutButton.style.display = "block";
        }

    } catch (error) {
        console.error("Authentication check failed:", error);
        window.location.href = "login.html";
    }
}

async function logoutUser() {
    try {
        const response = await fetch(`${AUTH_GUARD_API}/logout`, {
            method: "POST",
            credentials: "include"
        });

        if (response.ok) {
            window.location.href = "login.html";
        } else {
            alert("Logout failed. Please try again.");
        }

    } catch (error) {
        console.error("Logout error:", error);
        alert("Unable to connect to server.");
    }
}

checkAuthentication();
