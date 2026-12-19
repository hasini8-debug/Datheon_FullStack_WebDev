
document.addEventListener("DOMContentLoaded", () => {

    const profileForm = document.getElementById("profile-form");
    const editButton = document.getElementById("edit-profile-btn");
    const editInfoButton = document.getElementById("edit-info-btn");
    const cancelButton = document.getElementById("cancel-edit-btn");
    const formActions = document.getElementById("profile-form-actions");

    const nameInput = document.getElementById("full-name");
    const emailInput = document.getElementById("email-address");
    const bioInput = document.getElementById("profile-bio");

    const displayName = document.getElementById("profile-display-name");
    const displayEmail = document.getElementById("profile-display-email");
    const avatar = document.getElementById("profile-avatar");
    const sidebarName = document.getElementById("sidebar-name");

    const appearanceSelect = document.getElementById("appearance-select");
    const notificationToggle = document.getElementById("notification-toggle");

    let originalValues = {};

    // LOAD PROFILE DATA
    let savedProfile = {};

    try {
        savedProfile = JSON.parse(
            localStorage.getItem("taskoptic-profile") || "{}"
        ) || {};
    } catch (error) {
        console.error("Could not load profile:", error);
    }

    if (nameInput) nameInput.value = savedProfile.name || "Hasini";
    if (emailInput) emailInput.value = savedProfile.email || "hasini@example.com";
    if (bioInput) bioInput.value = savedProfile.bio || "";

    function updateProfileDisplay() {
        const name = nameInput?.value.trim() || "Hasini";

        if (displayName) displayName.textContent = name;
        if (displayEmail) displayEmail.textContent = emailInput?.value || "";
        if (avatar) avatar.textContent = name.charAt(0).toUpperCase();
        if (sidebarName) sidebarName.textContent = name;
    }

    updateProfileDisplay();

    // EDIT PROFILE
    function enableEditing() {
        originalValues = {
            name: nameInput.value,
            email: emailInput.value,
            bio: bioInput.value
        };

        nameInput.disabled = false;
        emailInput.disabled = false;
        bioInput.disabled = false;

        if (formActions) formActions.hidden = false;
        if (editButton) editButton.style.display = "none";

        nameInput.focus();
    }

    function disableEditing() {
        nameInput.disabled = true;
        emailInput.disabled = true;
        bioInput.disabled = true;

        if (formActions) formActions.hidden = true;
        if (editButton) editButton.style.display = "inline-flex";
    }

    editButton?.addEventListener("click", enableEditing);
    editInfoButton?.addEventListener("click", enableEditing);

    cancelButton?.addEventListener("click", () => {
        nameInput.value = originalValues.name;
        emailInput.value = originalValues.email;
        bioInput.value = originalValues.bio;

        updateProfileDisplay();
        disableEditing();
    });

    // SAVE PROFILE
    profileForm?.addEventListener("submit", (event) => {
        event.preventDefault();

        const name = nameInput.value.trim();
        const email = emailInput.value.trim();

        if (!name || !email) {
            alert("Please enter your name and email address.");
            return;
        }

        const profile = {
            name,
            email,
            bio: bioInput.value.trim()
        };

        localStorage.setItem("taskoptic-profile", JSON.stringify(profile));

        updateProfileDisplay();
        disableEditing();

        alert("Profile updated successfully!");
    });

    // =========================================
    // PRODUCTIVITY STATISTICS
    // =========================================

    function getTasks() {
        try {
            const tasks = JSON.parse(
                localStorage.getItem("taskoptic-tasks") || "[]"
            );

            return Array.isArray(tasks) ? tasks : [];
        } catch (error) {
            console.error("Could not load tasks:", error);
            return [];
        }
    }

    function updateProductivityStats() {
        const tasks = getTasks();

        // Exclude deleted tasks
        const activeTasks = tasks.filter(task =>
            task.isDeleted !== true &&
            task.deleted !== true
        );

        const completedTasks = activeTasks.filter(task =>
            task.isCompleted === true ||
            task.completed === true ||
            String(task.status || "").toLowerCase() === "completed"
        );

        const total = activeTasks.length;
        const completed = completedTasks.length;
        const pending = total - completed;
        const rate = total > 0
            ? Math.round((completed / total) * 100)
            : 0;

        const totalElement = document.getElementById("profile-total-tasks");
        const completedElement = document.getElementById("profile-completed-tasks");
        const pendingElement = document.getElementById("profile-pending-tasks");
        const rateElement = document.getElementById("profile-completion-rate");

        if (totalElement) totalElement.textContent = total;
        if (completedElement) completedElement.textContent = completed;
        if (pendingElement) pendingElement.textContent = pending;
        if (rateElement) rateElement.textContent = `${rate}%`;
    }

    // Initial load
    updateProductivityStats();

    // Refresh when tasks change elsewhere in the app
    window.addEventListener("storage", updateProductivityStats);
    window.addEventListener("taskoptic:tasks-updated", updateProductivityStats);
    window.addEventListener("focus", updateProductivityStats);

    document.addEventListener("visibilitychange", () => {
        if (!document.hidden) updateProductivityStats();
    });

    // APPEARANCE
    if (appearanceSelect) {
        const savedTheme = localStorage.getItem("taskoptic-theme") || "light";
        appearanceSelect.value = savedTheme;

        appearanceSelect.addEventListener("change", () => {
            const theme = appearanceSelect.value;

            localStorage.setItem("taskoptic-theme", theme);
            document.documentElement.setAttribute("data-theme", theme);
            document.body.classList.toggle("dark-theme", theme === "dark");
        });
    }

    // NOTIFICATIONS
    if (notificationToggle) {
        notificationToggle.checked =
            localStorage.getItem("taskoptic-notifications") !== "false";

        notificationToggle.addEventListener("change", () => {
            localStorage.setItem(
                "taskoptic-notifications",
                notificationToggle.checked
            );
        });
    }

    // SIGN OUT - FRONTEND PLACEHOLDER
    document.getElementById("signout-btn")?.addEventListener("click", () => {
        const confirmSignout = confirm("Are you sure you want to sign out?");

        if (confirmSignout) {
            alert("Sign-out will be connected when authentication is implemented.");
        }
    });

    // DELETE ACCOUNT - FRONTEND PLACEHOLDER
    document.getElementById("delete-account-btn")?.addEventListener("click", () => {
        const confirmDelete = confirm(
            "Are you sure? This action cannot be undone."
        );

        if (confirmDelete) {
            alert("Account deletion requires an authentication backend.");
        }
    });

    // MOBILE SIDEBAR
    const menuToggle = document.getElementById("menu-toggle");
    const sidebar = document.getElementById("sidebar");

    if (menuToggle && sidebar) {
        menuToggle.addEventListener("click", () => {
            sidebar.classList.toggle("active");
        });
    }

    if (window.lucide) {
        lucide.createIcons();
    }
});
