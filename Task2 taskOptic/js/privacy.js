
document.addEventListener("DOMContentLoaded", () => {

    const visibilityOptions = document.querySelectorAll(
        'input[name="visibility"]'
    );

    const visibilityStatus = document.getElementById("visibility-status");
    const twoFactorToggle = document.getElementById("two-factor-toggle");
    const twoFactorStatus = document.getElementById("two-factor-status");

    // LOAD ACCOUNT VISIBILITY
    const savedVisibility =
        localStorage.getItem("taskoptic-visibility") || "private";

    visibilityOptions.forEach(option => {
        option.checked = option.value === savedVisibility;
    });

    updateVisibilityMessage(savedVisibility);

    // SAVE ACCOUNT VISIBILITY
    visibilityOptions.forEach(option => {
        option.addEventListener("change", () => {
            if (!option.checked) return;

            localStorage.setItem("taskoptic-visibility", option.value);
            updateVisibilityMessage(option.value);
        });
    });

    function updateVisibilityMessage(value) {
        if (value === "public") {
            visibilityStatus.textContent =
                "Your profile visibility preference is set to public.";
        } else {
            visibilityStatus.textContent =
                "Your profile visibility preference is set to private.";
        }
    }

    // TWO-FACTOR AUTHENTICATION
    // This is only a frontend preview, not real authentication.
    twoFactorToggle.checked = false;

    updateTwoFactorMessage();

    twoFactorToggle.addEventListener("change", () => {
        if (twoFactorToggle.checked) {
            alert(
                "Two-factor authentication requires a backend or authentication provider. It cannot be activated in this frontend-only version."
            );

            twoFactorToggle.checked = false;
        }

        updateTwoFactorMessage();
    });

    function updateTwoFactorMessage() {
        const indicator = twoFactorStatus.querySelector(".status-indicator");

        if (twoFactorToggle.checked) {
            indicator.className = "status-indicator on";
            twoFactorStatus.lastElementChild.textContent =
                "Two-factor authentication is enabled.";
        } else {
            indicator.className = "status-indicator off";
            twoFactorStatus.lastElementChild.textContent =
                "Two-factor authentication is currently disabled.";
        }
    }

    // CHANGE PASSWORD
    document.getElementById("change-password-btn")
        .addEventListener("click", () => {
            alert(
                "Password changes will be available after secure authentication is implemented."
            );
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
