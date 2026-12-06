
const USERS_API = "http://127.0.0.1:5000/api/users";
const USERS_AUTH_API = "http://127.0.0.1:5000/api/auth";

const usersTableBody = document.getElementById("usersTableBody");
const userCount = document.getElementById("userCount");
const usersMessage = document.getElementById("usersMessage");

let currentUserId = null;


// Check whether the logged-in user is Admin
async function checkAdminAccess() {
    try {
        const response = await fetch(`${USERS_AUTH_API}/me`, {
            credentials: "include"
        });

        if (!response.ok) {
            window.location.href = "login.html";
            return false;
        }

        const data = await response.json();

        if (data.user.role !== "admin") {
            alert("Access denied! Admin privileges required.");
            window.location.href = "index.html";
            return false;
        }

        currentUserId = data.user.id;
        return true;

    } catch (error) {
        console.error("Access check error:", error);
        usersMessage.textContent = "Unable to verify your account.";
        return false;
    }
}


// Load registered users
async function loadUsers() {
    try {
        const response = await fetch(USERS_API, {
            credentials: "include"
        });

        const users = await response.json();

        if (!response.ok) {
            throw new Error(users.message || "Unable to load users");
        }

        usersTableBody.innerHTML = "";
        userCount.textContent = `${users.length} registered users`;

        if (users.length === 0) {
            usersTableBody.innerHTML = `
                <tr>
                    <td colspan="5">No registered users found.</td>
                </tr>
            `;
            return;
        }

        users.forEach(user => {
            const row = document.createElement("tr");

            const idCell = document.createElement("td");
            idCell.textContent = user.id;

            const nameCell = document.createElement("td");
            nameCell.textContent = user.name;

            const emailCell = document.createElement("td");
            emailCell.textContent = user.email;

            const roleCell = document.createElement("td");
            const roleBadge = document.createElement("span");

            roleBadge.className = `role-badge role-${user.role}`;
            roleBadge.textContent = user.role;

            roleCell.appendChild(roleBadge);

            const actionCell = document.createElement("td");

            // Role dropdown
            const roleSelect = document.createElement("select");
            roleSelect.className = "role-select";

            const adminOption = document.createElement("option");
            adminOption.value = "admin";
            adminOption.textContent = "Admin";

            const staffOption = document.createElement("option");
            staffOption.value = "staff";
            staffOption.textContent = "Staff";

            roleSelect.append(adminOption, staffOption);
            roleSelect.value = user.role;

            if (Number(user.id) === Number(currentUserId)) {
                roleSelect.disabled = true;
                roleSelect.title = "You cannot change your own role";
            } else {
                roleSelect.addEventListener("change", () => {
                    changeUserRole(user.id, roleSelect, user.role);
                });
            }

            actionCell.appendChild(roleSelect);

            // Show Remove button only for Staff accounts
            if (user.role === "staff") {
                const removeButton = document.createElement("button");

                removeButton.textContent = "Remove";
                removeButton.className = "remove-user-btn";

                removeButton.style.marginLeft = "8px";
                removeButton.style.padding = "7px 12px";
                removeButton.style.border = "none";
                removeButton.style.borderRadius = "6px";
                removeButton.style.backgroundColor = "#dc3545";
                removeButton.style.color = "white";
                removeButton.style.cursor = "pointer";

                removeButton.addEventListener("click", () => {
                    removeStaff(user.id, user.name);
                });

                actionCell.appendChild(removeButton);
            }

            row.append(
                idCell,
                nameCell,
                emailCell,
                roleCell,
                actionCell
            );

            usersTableBody.appendChild(row);
        });

    } catch (error) {
        console.error("Load users error:", error);
        usersMessage.textContent = error.message;
        usersMessage.style.color = "red";
    }
}


// Change a user's role
async function changeUserRole(userId, roleSelect, oldRole) {
    const newRole = roleSelect.value;

    const confirmed = confirm(
        `Are you sure you want to change this user's role to ${newRole.toUpperCase()}?`
    );

    if (!confirmed) {
        roleSelect.value = oldRole;
        return;
    }

    try {
        const response = await fetch(`${USERS_API}/${userId}/role`, {
            method: "PATCH",
            headers: {
                "Content-Type": "application/json"
            },
            credentials: "include",
            body: JSON.stringify({ role: newRole })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Role update failed");
        }

        usersMessage.textContent = "User role updated successfully!";
        usersMessage.style.color = "green";

        await loadUsers();

    } catch (error) {
        console.error("Role update error:", error);

        usersMessage.textContent = error.message;
        usersMessage.style.color = "red";

        roleSelect.value = oldRole;
    }
}


// Remove a Staff account
async function removeStaff(userId, userName) {
    const confirmed = confirm(
        `Are you sure you want to permanently remove ${userName}'s Staff account? This action cannot be undone.`
    );

    if (!confirmed) {
        return;
    }

    try {
        const response = await fetch(`${USERS_API}/${userId}`, {
            method: "DELETE",
            credentials: "include"
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Unable to remove Staff account");
        }

        usersMessage.textContent = `${userName}'s Staff account removed successfully!`;
        usersMessage.style.color = "green";

        await loadUsers();

    } catch (error) {
        console.error("Remove Staff error:", error);

        usersMessage.textContent = error.message;
        usersMessage.style.color = "red";
    }
}


// Start page
async function initializeUsersPage() {
    const isAdmin = await checkAdminAccess();

    if (isAdmin) {
        await loadUsers();
    }
}

initializeUsersPage();
