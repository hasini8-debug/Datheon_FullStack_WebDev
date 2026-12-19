
document.addEventListener("DOMContentLoaded", () => {
    const root = document.documentElement;
    const themeToggle = document.getElementById("theme-toggle");

    const THEME_KEY = "taskoptic-theme";

    // Load saved theme
    let currentTheme = localStorage.getItem(THEME_KEY) || "light";
    root.setAttribute("data-theme", currentTheme);

    function updateThemeIcon() {
        if (!themeToggle) return;

        const icon = currentTheme === "dark" ? "sun" : "moon";

        themeToggle.innerHTML = `<i data-lucide="${icon}" class="theme-icon"></i>`;

        themeToggle.setAttribute(
            "aria-label",
            currentTheme === "dark" ? "Switch to light mode" : "Switch to dark mode"
        );

        themeToggle.setAttribute("title", themeToggle.getAttribute("aria-label"));

        if (window.lucide) lucide.createIcons();
    }

    // Apply initial icon
    updateThemeIcon();

    if (!themeToggle) return;

    themeToggle.addEventListener("click", () => {
        const nextTheme = currentTheme === "light" ? "dark" : "light";

        // Respect reduced-motion preference
        const reduceMotion = window.matchMedia(
            "(prefers-reduced-motion: reduce)"
        ).matches;

        if (!reduceMotion) {
            const rect = themeToggle.getBoundingClientRect();

            const bubble = document.createElement("div");
            bubble.className = "theme-transition-bubble";

            bubble.style.left = `${rect.left + rect.width / 2 - 15}px`;
            bubble.style.top = `${rect.top + rect.height / 2 - 15}px`;

            bubble.style.background =
                nextTheme === "dark" ? "#151d2d" : "#ffffff";

            document.body.appendChild(bubble);

            setTimeout(() => bubble.remove(), 1050);
        }

        // Switch theme
        currentTheme = nextTheme;
        root.setAttribute("data-theme", currentTheme);

        // Save preference
        localStorage.setItem(THEME_KEY, currentTheme);

        // Update toggle icon
        updateThemeIcon();
    });
});
