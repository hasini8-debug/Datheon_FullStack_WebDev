
/* =========================================
   TASKOPTIC SETTINGS
========================================= */

document.addEventListener("DOMContentLoaded", () => {

    const SETTINGS_KEY = "taskoptic-settings";
    const THEME_KEY = "taskoptic-theme";

    const defaultSettings = {
        defaultPriority: "medium",
        defaultCategory: "study",
        defaultSort: "due-date",
        tasksPerPage: "10",

        remindersEnabled: true,
        dueReminders: true,
        reminderTiming: "30min",

        weekStart: "monday",
        workingDays: "weekdays",
        dailyGoal: "5"
    };

    function getSettings() {
        try {
            const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY));
            return {
                ...defaultSettings,
                ...(saved && typeof saved === "object" ? saved : {})
            };
        } catch (error) {
            return { ...defaultSettings };
        }
    }

    let settings = getSettings();

    function saveSettings() {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    }

    function setValue(id, value) {
        const element = document.getElementById(id);
        if (element) element.value = value;
    }

    function setChecked(id, value) {
        const element = document.getElementById(id);
        if (element) element.checked = Boolean(value);
    }

    // =====================================
    // LOAD SAVED PREFERENCES
    // =====================================

    function loadSettings() {
        setValue("default-priority", settings.defaultPriority);
        setValue("default-category", settings.defaultCategory);
        setValue("default-sort", settings.defaultSort);
        setValue("tasks-per-page", settings.tasksPerPage);

        setChecked("reminders-enabled", settings.remindersEnabled);
        setChecked("due-reminders", settings.dueReminders);
        setValue("reminder-timing", settings.reminderTiming);

        setValue("week-start", settings.weekStart);
        setValue("working-days", settings.workingDays);
        setValue("daily-goal", settings.dailyGoal);

        updateReminderAvailability();
    }

    // =====================================
    // SAVE INDIVIDUAL PREFERENCES
    // =====================================

    const preferenceFields = {
        "default-priority": "defaultPriority",
        "default-category": "defaultCategory",
        "default-sort": "defaultSort",
        "tasks-per-page": "tasksPerPage",
        "reminder-timing": "reminderTiming",
        "week-start": "weekStart",
        "working-days": "workingDays",
        "daily-goal": "dailyGoal"
    };

    Object.entries(preferenceFields).forEach(([id, settingKey]) => {
        const element = document.getElementById(id);

        if (!element) return;

        element.addEventListener("change", () => {
            settings[settingKey] = element.value;
            saveSettings();
        });
    });

    // =====================================
    // REMINDER SWITCHES
    // =====================================

    const remindersEnabled = document.getElementById("reminders-enabled");
    const dueReminders = document.getElementById("due-reminders");

    function updateReminderAvailability() {
        const enabled = remindersEnabled.checked;

        dueReminders.disabled = !enabled;
        document.getElementById("reminder-timing").disabled =
            !enabled || !dueReminders.checked;

        dueReminders.closest(".setting-row").style.opacity =
            enabled ? "1" : "0.5";

        document.getElementById("reminder-timing")
            .closest(".setting-row").style.opacity =
            enabled && dueReminders.checked ? "1" : "0.5";
    }

    remindersEnabled.addEventListener("change", () => {
        settings.remindersEnabled = remindersEnabled.checked;
        saveSettings();
        updateReminderAvailability();
    });

    dueReminders.addEventListener("change", () => {
        settings.dueReminders = dueReminders.checked;
        saveSettings();
        updateReminderAvailability();
    });

    // =====================================
    // THEME MANAGEMENT
    // =====================================

    const themeOptions = document.querySelectorAll("[data-theme-option]");

    function getCurrentTheme() {
        return localStorage.getItem(THEME_KEY) || "light";
    }

    function applyTheme(theme) {
        const selectedTheme = theme === "dark" ? "dark" : "light";

        localStorage.setItem(THEME_KEY, selectedTheme);

        document.documentElement.setAttribute(
            "data-theme",
            selectedTheme
        );

        document.body.classList.toggle(
            "dark-theme",
            selectedTheme === "dark"
        );

        updateThemeButtons(selectedTheme);

        const themeIcon = document.querySelector("#theme-toggle i");

        if (themeIcon) {
            themeIcon.setAttribute(
                "data-lucide",
                selectedTheme === "dark" ? "sun" : "moon"
            );

            if (window.lucide) {
                lucide.createIcons();
            }
        }
    }

    function updateThemeButtons(theme) {
        themeOptions.forEach(button => {
            button.classList.toggle(
                "active",
                button.dataset.themeOption === theme
            );
        });
    }

    themeOptions.forEach(button => {
        button.addEventListener("click", () => {
            applyTheme(button.dataset.themeOption);
        });
    });

    // Keep the topbar theme button synchronized.
    const topbarThemeToggle = document.getElementById("theme-toggle");

    if (topbarThemeToggle) {
        topbarThemeToggle.addEventListener("click", () => {
            const nextTheme =
                getCurrentTheme() === "dark" ? "light" : "dark";

            applyTheme(nextTheme);
        });
    }

    applyTheme(getCurrentTheme());

    // =====================================
    // EXPORT BACKUP
    // =====================================

    const exportButton = document.getElementById("export-data-btn");

    exportButton.addEventListener("click", () => {
        const backup = {
            application: "TaskOptic",
            format: "taskoptic-backup",
            version: 1,
            exportedAt: new Date().toISOString(),
            data: {}
        };

        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            backup.data[key] = localStorage.getItem(key);
        }

        const blob = new Blob(
            [JSON.stringify(backup, null, 2)],
            { type: "application/json" }
        );

        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");

        link.href = url;
        link.download = "taskoptic-backup.json";

        document.body.appendChild(link);
        link.click();
        link.remove();

        URL.revokeObjectURL(url);
    });

    // =====================================
    // IMPORT BACKUP
    // =====================================

    const importButton = document.getElementById("import-data-btn");
    const importFile = document.getElementById("import-file");

    importButton.addEventListener("click", () => {
        importFile.click();
    });

    importFile.addEventListener("change", async () => {
        const file = importFile.files[0];

        if (!file) return;

        try {
            const content = await file.text();
            const backup = JSON.parse(content);

            if (
                backup.application !== "TaskOptic" ||
                backup.format !== "taskoptic-backup" ||
                !backup.data ||
                typeof backup.data !== "object" ||
                Array.isArray(backup.data)
            ) {
                throw new Error("Invalid backup file.");
            }

            const confirmed = confirm(
                "Import this TaskOptic backup? Existing matching stored data will be overwritten."
            );

            if (!confirmed) {
                importFile.value = "";
                return;
            }

            Object.entries(backup.data).forEach(([key, value]) => {
                if (typeof value === "string") {
                    localStorage.setItem(key, value);
                }
            });

            alert("Backup imported successfully. The page will now reload.");

            window.location.reload();

        } catch (error) {
            alert("Unable to import backup. Please select a valid TaskOptic backup file.");
            console.error(error);
        }

        importFile.value = "";
    });

    // =====================================
    // RESET PREFERENCES
    // =====================================

    const resetButton = document.getElementById("reset-settings-btn");

    resetButton.addEventListener("click", () => {
        const confirmed = confirm(
            "Reset all TaskOptic preferences to their default values? Your tasks and profile data will not be deleted."
        );

        if (!confirmed) return;

        settings = { ...defaultSettings };

        saveSettings();
        loadSettings();

        applyTheme("light");

        alert("Your preferences have been reset.");
    });

    // =====================================
    // MOBILE SIDEBAR
    // =====================================

    const menuToggle = document.getElementById("menu-toggle");
    const sidebar = document.getElementById("sidebar");

    if (menuToggle && sidebar) {
        menuToggle.addEventListener("click", () => {
            sidebar.classList.toggle("open");
        });
    }

    // INITIALIZE
    loadSettings();

});
