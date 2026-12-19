
document.addEventListener("DOMContentLoaded", () => {
    "use strict";

    const STORAGE_KEY = "taskoptic-tasks";

    // =========================================
    // LOAD TASKS
    // =========================================

    function getTasks() {
        try {
            const tasks = JSON.parse(
                localStorage.getItem(STORAGE_KEY) || "[]"
            );

            return Array.isArray(tasks) ? tasks : [];
        } catch (error) {
            console.error("Dashboard: Unable to load tasks", error);
            return [];
        }
    }

    function isDeleted(task) {
        return task.isDeleted === true ||
            Boolean(task.deletedAt) ||
            task.deleted === true;
    }

    function isCompleted(task) {
        return task.completed === true ||
            task.isCompleted === true ||
            ["completed", "complete", "done"].includes(
                String(task.status || "").toLowerCase().trim()
            );
    }

    function getStatus(task) {
        if (isCompleted(task)) return "completed";

        const status = String(task.status || "")
            .toLowerCase()
            .trim()
            .replace(/[\s_-]/g, "");

        if (["inprogress", "progress"].includes(status)) {
            return "inprogress";
        }

        return "todo";
    }

    function getDueDate(task) {
        return task.dueDate || task.deadline || task.date || "";
    }

    function getDate(value) {
        if (!value) return null;

        const date = new Date(value + "T00:00:00");

        return Number.isNaN(date.getTime()) ? null : date;
    }

    function formatDate(dateString) {
        const date = getDate(dateString);

        if (!date) return "No due date";

        return date.toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric"
        });
    }

    function getLocalDateString(date) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");

        return `${year}-${month}-${day}`;
    }

    function getActiveTasks() {
        return getTasks().filter(task => !isDeleted(task));
    }

    // =========================================
    // DASHBOARD STATISTICS
    // =========================================

    function renderStats(tasks) {
        const completed = tasks.filter(isCompleted).length;

        const inprogress = tasks.filter(task =>
            getStatus(task) === "inprogress"
        ).length;

        const pending = tasks.length - completed - inprogress;

        const stats = {
            "total-tasks": tasks.length,
            "completed-tasks": completed,
            "inprogress-tasks": inprogress,
            "pending-tasks": pending
        };

        Object.entries(stats).forEach(([id, value]) => {
            const element = document.getElementById(id);

            if (element) {
                element.textContent = value;
            }
        });
    }

    // =========================================
    // WEEKLY TASK ANALYTICS
    // =========================================

    function renderWeeklyChart(tasks) {
        const chart = document.getElementById("weekly-chart");

        if (!chart) return;

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const monday = new Date(today);
        const day = monday.getDay();

        monday.setDate(
            monday.getDate() - (day === 0 ? 6 : day - 1)
        );

        const days = [];

        for (let i = 0; i < 7; i++) {
            const date = new Date(monday);
            date.setDate(monday.getDate() + i);

            days.push({
                date,
                label: date.toLocaleDateString("en-IN", {
                    weekday: "short"
                }),
                count: 0
            });
        }

        tasks.filter(isCompleted).forEach(task => {
            const completionValue =
                task.completedAt || task.updatedAt;

            if (!completionValue) return;

            const completedDate = new Date(completionValue);

            if (Number.isNaN(completedDate.getTime())) return;

            completedDate.setHours(0, 0, 0, 0);

            const matchingDay = days.find(item =>
                item.date.getTime() === completedDate.getTime()
            );

            if (matchingDay) matchingDay.count++;
        });

        chart.innerHTML = "";

        const maxCount = Math.max(
            5,
            ...days.map(day => day.count)
        );

        days.forEach((day, index) => {
            const height = day.count === 0
                ? 0
                : Math.max(5, (day.count / maxCount) * 100);

            const group = document.createElement("div");
            group.className = "bar-group";

            const bar = document.createElement("div");
            bar.className = "bar";

            if (
                index === today.getDay() - 1 ||
                (today.getDay() === 0 && index === 6)
            ) {
                bar.classList.add("highlight");
            }

            bar.style.setProperty("--bar-height", `${height}%`);
            bar.style.height = `${height}%`;
            bar.title = `${day.count} completed`;

            const label = document.createElement("span");
            label.textContent = day.label;

            group.appendChild(bar);
            group.appendChild(label);

            chart.appendChild(group);
        });
    }

    // =========================================
    // UPCOMING REMINDERS
    // =========================================

    function renderReminders(tasks) {
        const container = document.getElementById("reminder-list");

        if (!container) return;

        const today = getLocalDateString(new Date());

        const reminders = tasks
            .filter(task => !isCompleted(task))
            .filter(task => getDueDate(task))
            .sort((a, b) =>
                getDueDate(a).localeCompare(getDueDate(b))
            )
            .slice(0, 5);

        container.innerHTML = "";

        if (reminders.length === 0) {
            container.innerHTML = `
                <div class="dashboard-empty">
                    <i data-lucide="calendar-check"></i>
                    <strong>All caught up!</strong>
                    <span>No upcoming deadlines.</span>
                </div>
            `;
            return;
        }

        reminders.forEach(task => {
            const dueDate = getDueDate(task);
            const overdue = dueDate < today;
            const dueToday = dueDate === today;

            const item = document.createElement("div");
            item.className = "reminder-item";

            const iconClass = overdue
                ? "reminder-red"
                : dueToday
                    ? "reminder-blue"
                    : "reminder-green";

            const iconName = overdue
                ? "alert-circle"
                : dueToday
                    ? "clock"
                    : "calendar-days";

            const dateLabel = overdue
                ? `Overdue · ${formatDate(dueDate)}`
                : dueToday
                    ? "Due today"
                    : `Due ${formatDate(dueDate)}`;

            const icon = document.createElement("div");
            icon.className = `reminder-icon ${iconClass}`;
            icon.innerHTML = `<i data-lucide="${iconName}"></i>`;

            const details = document.createElement("div");
            details.className = "reminder-details";

            const title = document.createElement("strong");
            title.textContent = task.title || "Untitled task";

            const date = document.createElement("span");
            date.textContent = dateLabel;

            details.appendChild(title);
            details.appendChild(date);

            item.appendChild(icon);
            item.appendChild(details);

            item.addEventListener("click", () => {
                window.location.href = "my-tasks.html";
            });

            container.appendChild(item);
        });
    }

    // =========================================
    // DASHBOARD TASK LIST
    // =========================================

    function renderTodayTasks(tasks) {
        const container = document.getElementById("today-task-list");
        const progressText = document.getElementById("daily-progress-text");
        const progressFill = document.getElementById("daily-progress-fill");

        if (!container) return;

        const dashboardTasks = tasks;

        const completedCount = dashboardTasks.filter(isCompleted).length;
        const totalCount = dashboardTasks.length;

        const percentage = totalCount === 0
            ? 0
            : Math.round((completedCount / totalCount) * 100);

        if (progressText) {
            progressText.textContent =
                `${completedCount} of ${totalCount} completed`;
        }

        if (progressFill) {
            progressFill.style.width = `${percentage}%`;
        }

        container.innerHTML = "";

        if (dashboardTasks.length === 0) {
            container.innerHTML = `
                <div class="dashboard-empty">
                    <i data-lucide="sun"></i>
                    <strong>No tasks yet</strong>
                    <span>Add a task to get started.</span>
                </div>
            `;
            return;
        }

        dashboardTasks.forEach(task => {
            const item = document.createElement("div");
            item.className = "task-item";

            if (isCompleted(task)) {
                item.classList.add("completed");
            }

            const checkbox = document.createElement("button");
            checkbox.type = "button";
            checkbox.className = "task-checkbox";

            if (isCompleted(task)) {
                checkbox.classList.add("checked");
                checkbox.innerHTML = '<i data-lucide="check"></i>';
            }

            checkbox.setAttribute(
                "aria-label",
                isCompleted(task) ? "Mark incomplete" : "Mark complete"
            );

            const information = document.createElement("div");
            information.className = "task-information";

            const title = document.createElement("strong");
            title.textContent = task.title || "Untitled task";

            const meta = document.createElement("span");

            const category = String(task.category || "Personal")
                .replace(/^./, char => char.toUpperCase());

            const priority = String(task.priority || "Medium")
                .replace(/^./, char => char.toUpperCase());

            meta.textContent = `${category} · ${priority} priority`;

            const dueDate = document.createElement("small");
            dueDate.textContent = formatDate(getDueDate(task));

            information.appendChild(title);
            information.appendChild(meta);
            information.appendChild(dueDate);

            item.appendChild(checkbox);
            item.appendChild(information);

            checkbox.addEventListener("click", () => {
                toggleTaskCompletion(task.id);
            });

            container.appendChild(item);
        });
    }

    // =========================================
    // TASK COMPLETION
    // =========================================

    function toggleTaskCompletion(taskId) {
        const allTasks = getTasks();

        const task = allTasks.find(item =>
            String(item.id) === String(taskId)
        );

        if (!task || isDeleted(task)) return;

        const nowCompleted = !isCompleted(task);
        const now = new Date().toISOString();

        task.completed = nowCompleted;
        task.isCompleted = nowCompleted;
        task.status = nowCompleted ? "completed" : "todo";
        task.updatedAt = now;

        if (nowCompleted) {
            task.completedAt = now;
        } else {
            delete task.completedAt;
        }

        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(allTasks)
        );

        renderDashboard();

        window.dispatchEvent(
            new Event("taskoptic:tasks-updated")
        );
    }

    // =========================================
    // PRODUCTIVITY OVERVIEW
    // =========================================

    function renderProductivity(tasks) {
        const percentageElement = document.getElementById(
            "productivity-percentage"
        );

        const circle = document.getElementById("productivity-circle");
        const legend = document.getElementById("productivity-legend");

        if (!percentageElement || !circle || !legend) return;

        const total = tasks.length;
        const completed = tasks.filter(isCompleted).length;

        const inProgress = tasks.filter(task =>
            getStatus(task) === "inprogress"
        ).length;

        const pending = total - completed - inProgress;

        const percentage = total === 0
            ? 0
            : Math.round((completed / total) * 100);

        percentageElement.innerHTML = `${percentage}<span>%</span>`;

        const degrees = percentage * 3.6;

        circle.style.background = `
            conic-gradient(
                var(--primary) 0deg ${degrees}deg,
                var(--border) ${degrees}deg 360deg
            )
        `;

        legend.innerHTML = `
            <div>
                <span class="legend-square completed-square"></span>
                Completed
                <strong>${completed}</strong>
            </div>

            <div>
                <span class="legend-square progress-square"></span>
                In Progress
                <strong>${inProgress}</strong>
            </div>

            <div>
                <span class="legend-square pending-square"></span>
                To Do
                <strong>${pending}</strong>
            </div>
        `;
    }

    // =========================================
    // REFRESH DASHBOARD
    // =========================================

    function renderDashboard() {
        const tasks = getActiveTasks();

        renderStats(tasks);
        renderWeeklyChart(tasks);
        renderReminders(tasks);
        renderTodayTasks(tasks);
        renderProductivity(tasks);

        if (window.lucide) {
            window.lucide.createIcons();
        }
    }

    renderDashboard();

    window.addEventListener("taskoptic:tasks-updated", () => {
        renderDashboard();
    });

    window.addEventListener("storage", event => {
        if (event.key === STORAGE_KEY) {
            renderDashboard();
        }
    });

    window.addEventListener("focus", renderDashboard);

    document.addEventListener("visibilitychange", () => {
        if (!document.hidden) {
            renderDashboard();
        }
    });

    // =========================================
    // DASHBOARD ADD TASK MODAL
    // =========================================

    const addTaskButton = document.getElementById("add-task-button");
    const taskModal = document.getElementById("task-modal");
    const taskForm = document.getElementById("task-form");

    if (addTaskButton && taskModal && taskForm) {
        const closeButton = document.getElementById("close-modal");
        const cancelButton = document.getElementById("cancel-modal");

        function openTaskModal() {
            taskForm.reset();

            const editId = document.getElementById("edit-task-id");

            if (editId) {
                editId.value = "";
            }

            const modalTitle = document.getElementById("modal-title");

            if (modalTitle) {
                modalTitle.textContent = "Create a task";
            }

            taskModal.classList.add("open");
            document.body.style.overflow = "hidden";

            if (window.lucide) {
                window.lucide.createIcons();
            }

            document.getElementById("task-title-input")?.focus();
        }

        function closeTaskModal() {
            taskModal.classList.remove("open");
            document.body.style.overflow = "";
        }

        // Open modal
        addTaskButton.addEventListener("click", openTaskModal);

        // Close modal
        closeButton?.addEventListener("click", closeTaskModal);
        cancelButton?.addEventListener("click", closeTaskModal);

        taskModal.addEventListener("click", event => {
            if (event.target === taskModal) {
                closeTaskModal();
            }
        });

        document.addEventListener("keydown", event => {
            if (
                event.key === "Escape" &&
                taskModal.classList.contains("open")
            ) {
                closeTaskModal();
            }
        });

        // =====================================
        // SAVE TASK FROM DASHBOARD
        // =====================================

        taskForm.addEventListener("submit", event => {
            event.preventDefault();

            const titleInput = document.getElementById("task-title-input");
            const descriptionInput = document.getElementById("task-description-input");
            const categoryInput = document.getElementById("task-category-input");
            const priorityInput = document.getElementById("task-priority-input");
            const dateInput = document.getElementById("task-date-input");
            const statusInput = document.getElementById("task-status-input");
            const editIdInput = document.getElementById("edit-task-id");

            // Verify required form fields
            if (
                !titleInput ||
                !descriptionInput ||
                !categoryInput ||
                !priorityInput ||
                !dateInput ||
                !statusInput
            ) {
                console.error("Dashboard: One or more task form fields are missing.");
                return;
            }

            const title = titleInput.value.trim();

            if (!title) {
                titleInput.focus();
                return;
            }

            // Always read the latest stored tasks
            const allTasks = getTasks();

            const editId = editIdInput?.value || "";

            const existingIndex = editId
                ? allTasks.findIndex(
                    task => String(task.id) === String(editId)
                )
                : -1;

            const existing = existingIndex !== -1
                ? allTasks[existingIndex]
                : null;

            const status = statusInput.value;
            const now = new Date().toISOString();

            const updatedTask = {
                ...(existing || {}),
                id: existing?.id ||
                    window.crypto?.randomUUID?.() ||
                    `task-${Date.now()}`,
                title,
                description: descriptionInput.value.trim(),
                category: categoryInput.value,
                priority: priorityInput.value,
                dueDate: dateInput.value,
                status,
                completed: status === "completed",
                isCompleted: status === "completed",
                isDeleted: false,
                createdAt: existing?.createdAt || now,
                updatedAt: now
            };

            if (status === "completed") {
                updatedTask.completedAt =
                    existing?.completedAt || now;
            } else {
                delete updatedTask.completedAt;
            }

            if (existingIndex !== -1) {
                allTasks[existingIndex] = updatedTask;
            } else {
                allTasks.unshift(updatedTask);
            }

            // Save without deleting existing records
            try {
                localStorage.setItem(
                    STORAGE_KEY,
                    JSON.stringify(allTasks)
                );
            } catch (error) {
                console.error("Dashboard: Could not save task", error);
                alert("Unable to save this task. Please try again.");
                return;
            }

            closeTaskModal();
            taskForm.reset();

            // Immediately refresh dashboard
            renderDashboard();

            // Notify other TaskOptic components
            window.dispatchEvent(
                new Event("taskoptic:tasks-updated")
            );
        });
    }
});
