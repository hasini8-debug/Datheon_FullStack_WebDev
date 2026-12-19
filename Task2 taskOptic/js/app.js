
document.addEventListener("DOMContentLoaded", () => {

    // INITIALIZE LUCIDE
    if (window.lucide) lucide.createIcons();

    // =====================================
    // MOBILE SIDEBAR (SAFE IF ELEMENTS EXIST)
    // =====================================

    const sidebar = document.getElementById("sidebar");
    const menuToggle = document.getElementById("menu-toggle");
    const overlay = document.getElementById("sidebar-overlay");

    function closeSidebar() {
        sidebar?.classList.remove("open");
        overlay?.classList.remove("show");
    }

    function openSidebar() {
        sidebar?.classList.add("open");
        overlay?.classList.add("show");
    }

    if (menuToggle) {
        menuToggle.addEventListener("click", () => {
            sidebar?.classList.contains("open")
                ? closeSidebar()
                : openSidebar();
        });
    }

    overlay?.addEventListener("click", closeSidebar);

    window.addEventListener("resize", () => {
        if (window.innerWidth > 900) closeSidebar();
    });

    // =====================================
    // SIDEBAR ACTIVE STATE
    // =====================================

    const navLinks = document.querySelectorAll(".nav-link");

    navLinks.forEach(link => {
        link.addEventListener("click", () => {
            navLinks.forEach(item => item.classList.remove("active"));
            link.classList.add("active");

            if (window.innerWidth <= 900) closeSidebar();
        });
    });

    
// =====================================
// TASKOPTIC NOTIFICATION SYSTEM
// =====================================

const notificationButton = document.getElementById("notification-button");
const notificationDot = document.getElementById("notification-dot");

if (notificationButton) {
    const panel = document.createElement("div");
    panel.id = "notification-panel";
    panel.className = "notification-panel";
    panel.hidden = true;

    panel.innerHTML = `
        <div class="notification-header">
            <div>
                <h3>Notifications</h3>
                <p id="notification-summary">Your task updates</p>
            </div>
            <button class="notification-close" id="close-notifications"
                aria-label="Close notifications">&times;</button>
        </div>

        <div class="notification-actions">
            <button id="mark-all-read">Mark all as read</button>
        </div>

        <div class="notification-content" id="notification-content"></div>
    `;

    document.body.appendChild(panel);

    const content = panel.querySelector("#notification-content");
    const summary = panel.querySelector("#notification-summary");
    const STORAGE_KEY = "taskoptic-tasks";
    const READ_KEY = "taskoptic-read-notifications";

    function getTasks() {
        try {
            const data = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
            return Array.isArray(data) ? data : [];
        } catch {
            return [];
        }
    }

    function getReadNotifications() {
        try {
            return JSON.parse(localStorage.getItem(READ_KEY) || "[]");
        } catch {
            return [];
        }
    }

    function saveReadNotifications(read) {
        localStorage.setItem(READ_KEY, JSON.stringify(read));
    }

    function localDate(date = new Date()) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");
        return `${year}-${month}-${day}`;
    }

    function escapeHTML(value) {
        return String(value).replace(/[&<>"']/g, char => ({
            "&": "&amp;", "<": "&lt;", ">": "&gt;",
            '"': "&quot;", "'": "&#39;"
        })[char]);
    }

    function getNotifications() {
        const tasks = getTasks().filter(task =>
            !task.isDeleted && !task.deleted && !task.deletedAt
        );

        const today = localDate();
        const limitDate = new Date();
        limitDate.setDate(limitDate.getDate() + 3);
        const upcomingLimit = localDate(limitDate);

        const notifications = [];

        tasks.forEach(task => {
            const title = task.title || task.name || "Untitled task";
            const dueDate = task.dueDate || task.deadline || task.date;
            const completed =
                task.completed === true ||
                task.isCompleted === true ||
                String(task.status || "").toLowerCase() === "completed";

            const taskId = task.id || title;

            if (!completed && dueDate) {
                if (dueDate < today) {
                    notifications.push({
                        id: `overdue-${taskId}-${dueDate}`,
                        type: "overdue",
                        icon: "alert-circle",
                        title: "Overdue task",
                        message: `${title} was due on ${dueDate}.`
                    });
                } else if (dueDate <= upcomingLimit && dueDate >= today) {
                    notifications.push({
                        id: `upcoming-${taskId}-${dueDate}`,
                        type: "upcoming",
                        icon: "calendar-clock",
                        title: dueDate === today ? "Due today" : "Upcoming deadline",
                        message: `${title} · ${dueDate}`
                    });
                }
            }

            if (completed && task.completedAt) {
                const completedDate = new Date(task.completedAt);
                const daysAgo =
                    (Date.now() - completedDate.getTime()) / 86400000;

                if (!Number.isNaN(completedDate.getTime()) &&
                    daysAgo >= 0 && daysAgo <= 7) {
                    notifications.push({
                        id: `completed-${taskId}-${task.completedAt}`,
                        type: "completed",
                        icon: "check-circle",
                        title: "Task completed",
                        message: `${title} was completed recently.`
                    });
                }
            }
        });

        return notifications;
    }

    function renderNotifications() {
        const notifications = getNotifications();
        const read = getReadNotifications();

        const unreadCount = notifications.filter(item =>
            !read.includes(item.id)
        ).length;

        summary.textContent = `${unreadCount} unread · ${notifications.length} total`;

        if (notificationDot) {
            notificationDot.style.display = unreadCount ? "block" : "none";
        }

        if (!notifications.length) {
            content.innerHTML = `
                <div class="notification-empty">
                    <i data-lucide="bell-ring"></i>
                    <h4>All caught up!</h4>
                    <p>No upcoming or overdue tasks.</p>
                </div>`;
        } else {
            content.innerHTML = notifications.map(item => `
                <div class="notification-item ${item.type} ${read.includes(item.id) ? "read" : "unread"}"
                     data-notification-id="${escapeHTML(item.id)}">
                    <div class="notification-icon">
                        <i data-lucide="${item.icon}"></i>
                    </div>
                    <div class="notification-details">
                        <strong>${escapeHTML(item.title)}</strong>
                        <p>${escapeHTML(item.message)}</p>
                    </div>
                    ${!read.includes(item.id) ? '<span class="notification-unread-dot"></span>' : ""}
                </div>
            `).join("");
        }

        if (window.lucide) lucide.createIcons();
    }

    function openNotifications() {
        renderNotifications();
        panel.hidden = false;

        requestAnimationFrame(() => panel.classList.add("show"));
        notificationButton.setAttribute("aria-expanded", "true");
    }

    function closeNotifications() {
        panel.classList.remove("show");
        panel.hidden = true;
        notificationButton.setAttribute("aria-expanded", "false");
    }

    notificationButton.addEventListener("click", event => {
        event.stopPropagation();
        panel.hidden ? openNotifications() : closeNotifications();
    });

    panel.addEventListener("click", event => {
        event.stopPropagation();

        if (event.target.closest("#close-notifications")) {
            closeNotifications();
            return;
        }

        const markButton = event.target.closest("#mark-all-read");

        if (markButton) {
            saveReadNotifications(getNotifications().map(item => item.id));
            renderNotifications();
            return;
        }

        const item = event.target.closest(".notification-item");

        if (item) {
            const read = getReadNotifications();
            const id = item.dataset.notificationId;

            if (!read.includes(id)) {
                read.push(id);
                saveReadNotifications(read);
            }

            renderNotifications();
        }
    });

    document.addEventListener("click", event => {
        if (!panel.contains(event.target) &&
            !notificationButton.contains(event.target)) {
            closeNotifications();
        }
    });

    document.addEventListener("keydown", event => {
        if (event.key === "Escape") closeNotifications();
    });

    window.addEventListener("storage", event => {
        if (event.key === STORAGE_KEY || event.key === READ_KEY) {
            renderNotifications();
        }
    });

    window.addEventListener("focus", renderNotifications);

    // Same-tab task updates
    window.addEventListener("taskoptic:tasks-updated", renderNotifications);

    renderNotifications();
}


// =====================================
// DASHBOARD ADD TASK MODAL
// =====================================

const addTaskButton = document.getElementById("add-task-button");
const taskModal = document.getElementById("task-modal");
const taskForm = document.getElementById("task-form");

if (addTaskButton && taskModal && taskForm) {

    const closeButton = document.getElementById("close-modal");
    const cancelButton = document.getElementById("cancel-modal");
    const modalTitle = document.getElementById("modal-title");

    function openTaskModal() {
        taskForm.reset();

        document.getElementById("edit-task-id").value = "";
        modalTitle.textContent = "Create a task";

        taskModal.classList.add("open");
        document.body.style.overflow = "hidden";

        if (window.lucide) lucide.createIcons();

        document.getElementById("task-title-input").focus();
    }

    function closeTaskModal() {
        taskModal.classList.remove("open");
        document.body.style.overflow = "";
    }

    addTaskButton.addEventListener("click", openTaskModal);
    closeButton?.addEventListener("click", closeTaskModal);
    cancelButton?.addEventListener("click", closeTaskModal);

    taskModal.addEventListener("click", event => {
        if (event.target === taskModal) closeTaskModal();
    });

    document.addEventListener("keydown", event => {
        if (event.key === "Escape" && taskModal.classList.contains("open")) {
            closeTaskModal();
        }
    });
}

    // =====================================
    // SAMPLE TASK CHECKBOX INTERACTION
    // =====================================

    document.querySelectorAll(".task-item").forEach(task => {

        const checkbox = task.querySelector(".task-checkbox");

        if (!checkbox) return;

        checkbox.addEventListener("click", () => {

            const isCompleted = task.classList.toggle("completed");

            checkbox.classList.toggle("checked", isCompleted);

            checkbox.innerHTML = isCompleted
                ? '<i data-lucide="check"></i>'
                : "";

            if (window.lucide) lucide.createIcons();
        });
    });

});
