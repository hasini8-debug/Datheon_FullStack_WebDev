
/* =========================================
   TASKOPTIC - TODAY PAGE
========================================= */

document.addEventListener("DOMContentLoaded", () => {

    const TASK_KEY = "taskoptic-tasks";
    const SETTINGS_KEY = "taskoptic-settings";

    const $ = selector => document.querySelector(selector);

    let tasks = [];
    let settings = {};

    const today = getLocalDateString();


    /* =====================================
       DATE HELPERS
    ===================================== */

    function getLocalDateString(date = new Date()) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");

        return `${year}-${month}-${day}`;
    }

    function parseDate(value) {
        if (!value) return null;

        const date = new Date(`${value}T00:00:00`);

        return Number.isNaN(date.getTime()) ? null : date;
    }

    function formatDate(value) {
        const date = parseDate(value);

        if (!date) return "No date";

        return date.toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short"
        });
    }

    function getGreeting() {
        const hour = new Date().getHours();

        if (hour < 12) return "Good morning!";
        if (hour < 17) return "Good afternoon!";
        return "Good evening!";
    }


    /* =====================================
       STORAGE
    ===================================== */

    function loadData() {
        try {
            const stored = JSON.parse(
                localStorage.getItem(TASK_KEY) || "[]"
            );

            tasks = Array.isArray(stored) ? stored : [];

            settings = JSON.parse(
                localStorage.getItem(SETTINGS_KEY) || "{}"
            );

        } catch (error) {
            console.error("TaskOptic storage error:", error);
            tasks = [];
            settings = {};
        }
    }

    function saveTasks() {
        localStorage.setItem(TASK_KEY, JSON.stringify(tasks));
    }


    /* =====================================
       TASK HELPERS
    ===================================== */

    function getTitle(task) {
        return task.title || task.name || "Untitled Task";
    }

    function getDescription(task) {
        return task.description || "";
    }

    function getCategory(task) {
        const value = String(task.category || "Personal").toLowerCase();

        if (value === "work") return "Work";
        if (value === "study") return "Study";

        return "Personal";
    }

    function getPriority(task) {
        const value = String(task.priority || "Medium").toLowerCase();

        if (value === "high") return "High";
        if (value === "low") return "Low";

        return "Medium";
    }

    function getStatus(task) {
        const status = String(task.status || "")
            .toLowerCase()
            .replace(/[\s_-]/g, "");

        if (
            status === "completed" ||
            status === "complete" ||
            task.completed === true ||
            task.isCompleted === true
        ) {
            return "completed";
        }

        if (status === "inprogress") return "inprogress";
        if (status === "review") return "review";

        return "todo";
    }

    function isCompleted(task) {
        return getStatus(task) === "completed";
    }

    function isDeleted(task) {
        return task.isDeleted === true || Boolean(task.deletedAt);
    }

    function isCompletedToday(task) {
        if (!isCompleted(task)) return false;

        const completedDate =
            task.completedAt ||
            task.completionDate ||
            "";

        if (!completedDate) return false;

        return String(completedDate).slice(0, 10) === today;
    }

    function getActiveTasks() {
        return tasks.filter(task => !isDeleted(task));
    }

    function getDueDate(task) {
        return task.dueDate || "";
    }

    function isDueToday(task) {
        return getDueDate(task) === today;
    }

    function isOverdue(task) {
        const dueDate = getDueDate(task);

        return (
            Boolean(dueDate) &&
            dueDate < today &&
            !isCompleted(task)
        );
    }

    function isUpcoming(task) {
        const dueDate = getDueDate(task);

        if (!dueDate || dueDate <= today || isCompleted(task)) {
            return false;
        }

        const due = parseDate(dueDate);
        const limit = new Date();
        limit.setDate(limit.getDate() + 8);

        return due && due <= limit;
    }

    function escapeHTML(value) {
        return String(value).replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[char]);
    }


    /* =====================================
       HERO
    ===================================== */

    function renderHero() {
        $("#greeting").textContent = getGreeting();

        $("#currentDate").textContent =
            new Date().toLocaleDateString("en-IN", {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric"
            });

        $("#heroMessage").textContent =
            "Make today count. One task at a time.";
    }


    /* =====================================
       NUMBER ANIMATION
    ===================================== */

    function animateNumber(element, target) {
        if (!element) return;

        const duration = 750;
        const startTime = performance.now();

        function update(now) {
            const progress = Math.min(
                (now - startTime) / duration,
                1
            );

            const eased = 1 - Math.pow(1 - progress, 3);

            element.textContent = Math.round(target * eased);

            if (progress < 1) {
                requestAnimationFrame(update);
            }
        }

        requestAnimationFrame(update);
    }


    /* =====================================
       STATISTICS
    ===================================== */

    function renderStats() {
        const active = getActiveTasks();

        const todayTasks = active.filter(isDueToday);
        const completedTodayTasks = active.filter(isCompletedToday);
        const overdueTasks = active.filter(isOverdue);

        const completedTodayDue = todayTasks.filter(isCompleted).length;
        const pendingToday = todayTasks.filter(task => !isCompleted(task)).length;

        animateNumber($("#todayTotal"), todayTasks.length);
        animateNumber($("#todayCompleted"), completedTodayTasks.length);
        animateNumber($("#todayPending"), pendingToday);
        animateNumber($("#todayOverdue"), overdueTasks.length);

        return {
            todayTasks,
            completedTodayTasks,
            overdueTasks,
            completedTodayDue,
            pendingToday
        };
    }


    /* =====================================
       PROGRESS RING
    ===================================== */

    function renderProgress(todayTasks, completedCount, pendingCount) {
        const total = todayTasks.length;

        const percentage = total === 0
            ? 0
            : Math.round((completedCount / total) * 100);

        const circumference = 2 * Math.PI * 76;

        const offset = circumference -
            (percentage / 100) * circumference;

        const circle = $("#progressCircle");

        circle.style.strokeDasharray = circumference;
        circle.style.strokeDashoffset = circumference;

        requestAnimationFrame(() => {
            circle.style.strokeDashoffset = offset;
        });

        animateNumber($("#progressPercent"), percentage);

        $("#progressPercent").dataset.percent = percentage;

        $("#progressDone").textContent = completedCount;
        $("#progressLeft").textContent = pendingCount;

        if (total === 0) {
            $("#progressTitle").textContent = "A fresh start!";
            $("#progressDescription").textContent =
                "Add a task with today's due date to begin tracking your progress.";
        } else if (percentage === 100) {
            $("#progressTitle").textContent = "You did it!";
            $("#progressDescription").textContent =
                "Every task is complete. What a productive day!";
        } else if (percentage >= 70) {
            $("#progressTitle").textContent = "Almost there!";
            $("#progressDescription").textContent =
                "You're making excellent progress. Finish strong!";
        } else if (percentage >= 35) {
            $("#progressTitle").textContent = "Keep it going!";
            $("#progressDescription").textContent =
                "You're building momentum. Keep moving forward.";
        } else {
            $("#progressTitle").textContent = "Let's get started!";
            $("#progressDescription").textContent =
                "Every completed task brings you one step closer.";
        }
    }


    /* =====================================
       DAILY GOAL
    ===================================== */

    function getDailyGoal() {
        const value = Number(settings.dailyGoal);

        return Number.isFinite(value) && value > 0
            ? Math.floor(value)
            : 5;
    }

    function renderGoal(completedCount) {
        const goal = getDailyGoal();

        const percentage = Math.min(
            Math.round((completedCount / goal) * 100),
            100
        );

        $("#goalCompleted").textContent = completedCount;
        $("#goalTarget").textContent = goal;
        $("#goalPercentage").textContent = `${percentage}%`;

        $("#goalFill").style.width = `${percentage}%`;

        const celebration = $("#goalCelebration");

        celebration.classList.toggle(
            "show",
            completedCount >= goal
        );

        if (completedCount >= goal) {
            $("#goalMessage").textContent = "You've reached your goal!";
        } else {
            $("#goalMessage").textContent =
                `${goal - completedCount} more to reach your goal`;
        }
    }


    /* =====================================
       EMPTY STATE
    ===================================== */

    function emptyState(message, icon = "inbox") {
        return `
            <div class="today-empty">
                <span>
                    <i data-lucide="${icon}"></i>
                </span>
                <p>${escapeHTML(message)}</p>
            </div>
        `;
    }


    /* =====================================
       TODAY TASKS
    ===================================== */

    function renderTodayTasks(todayTasks) {
        const container = $("#todayTaskList");

        $("#todayTaskBadge").textContent =
            `${todayTasks.length} ${todayTasks.length === 1 ? "task" : "tasks"}`;

        if (todayTasks.length === 0) {
            container.innerHTML = emptyState(
                "Nothing scheduled for today. Add a task and make it count!",
                "sun"
            );

            return;
        }

        const sorted = [...todayTasks].sort((a, b) => {
            const order = { High: 0, Medium: 1, Low: 2 };

            return order[getPriority(a)] - order[getPriority(b)];
        });

        container.innerHTML = sorted.map((task, index) => {
            const done = isCompleted(task);
            const priority = getPriority(task);

            return `
                <div class="today-task-row ${done ? "task-done" : ""}"
                     style="animation-delay:${index * 45}ms">

                    <button
                        type="button"
                        class="today-check ${done ? "checked" : ""}"
                        data-complete-id="${escapeHTML(task.id)}"
                        aria-label="${done ? "Mark incomplete" : "Mark complete"}"
                    >
                        <i data-lucide="check"></i>
                    </button>

                    <div class="today-task-info">
                        <h3>${escapeHTML(getTitle(task))}</h3>
                        <p>
                            ${escapeHTML(getCategory(task))}
                            ${getDescription(task)
                                ? " · " + escapeHTML(getDescription(task))
                                : ""}
                        </p>
                    </div>

                    <span class="task-priority-label ${priority.toLowerCase()}">
                        ${priority}
                    </span>

                </div>
            `;
        }).join("");
    }


    /* =====================================
       PRIORITY FOCUS
    ===================================== */

    function renderPriority(todayTasks) {
        const container = $("#priorityList");

        const important = todayTasks
            .filter(task => !isCompleted(task))
            .filter(task => getPriority(task) === "High" ||
                            getPriority(task) === "Medium")
            .sort((a, b) => {
                const order = { High: 0, Medium: 1, Low: 2 };
                return order[getPriority(a)] - order[getPriority(b)];
            })
            .slice(0, 5);

        if (important.length === 0) {
            container.innerHTML = emptyState(
                "No pending priority tasks. Enjoy the breathing room!",
                "sparkles"
            );

            return;
        }

        container.innerHTML = important.map(task => {
            const priority = getPriority(task);

            return `
                <div class="priority-row ${priority === "High" ? "high-priority" : ""}">
                    <div>
                        <h3>${escapeHTML(getTitle(task))}</h3>
                        <p>${escapeHTML(getCategory(task))} · Due today</p>
                    </div>

                    <span class="priority-badge">${priority}</span>
                </div>
            `;
        }).join("");
    }


    /* =====================================
       OVERDUE TASKS
    ===================================== */

    function renderOverdue(overdueTasks) {
        const container = $("#overdueList");

        const sorted = [...overdueTasks].sort((a, b) =>
            getDueDate(a).localeCompare(getDueDate(b))
        );

        if (sorted.length === 0) {
            container.innerHTML = emptyState(
                "You're all caught up. No overdue tasks!",
                "check-circle-2"
            );

            return;
        }

        container.innerHTML = sorted.slice(0, 6).map(task => `
            <div class="secondary-task-row">
                <div>
                    <h3>${escapeHTML(getTitle(task))}</h3>
                    <p>${escapeHTML(getCategory(task))}</p>
                </div>

                <span class="secondary-date">
                    ${formatDate(getDueDate(task))}
                </span>
            </div>
        `).join("");
    }


    /* =====================================
       UPCOMING TASKS
    ===================================== */

    function renderUpcoming() {
        const container = $("#upcomingList");

        const upcoming = getActiveTasks()
            .filter(isUpcoming)
            .sort((a, b) =>
                getDueDate(a).localeCompare(getDueDate(b))
            )
            .slice(0, 6);

        if (upcoming.length === 0) {
            container.innerHTML = emptyState(
                "No upcoming deadlines in the next seven days.",
                "calendar-check"
            );

            return;
        }

        container.innerHTML = upcoming.map(task => `
            <div class="secondary-task-row">
                <div>
                    <h3>${escapeHTML(getTitle(task))}</h3>
                    <p>${escapeHTML(getCategory(task))}</p>
                </div>

                <span class="secondary-date">
                    ${formatDate(getDueDate(task))}
                </span>
            </div>
        `).join("");
    }


    /* =====================================
       COMPLETED TODAY
    ===================================== */

    function renderCompletedToday(completedTasks) {
        const container = $("#completedTodayList");

        if (completedTasks.length === 0) {
            container.innerHTML = emptyState(
                "Your completed tasks will appear here. Your wins deserve to be seen!",
                "trophy"
            );

            return;
        }

        container.innerHTML = completedTasks.map(task => `
            <div class="completed-task-row">
                <span class="completed-task-check">
                    <i data-lucide="check"></i>
                </span>

                <h3>${escapeHTML(getTitle(task))}</h3>
            </div>
        `).join("");
    }


    /* =====================================
       REFRESH ALL SECTIONS
    ===================================== */

    function renderPage() {
        loadData();

        renderHero();

        const stats = renderStats();

        renderProgress(
            stats.todayTasks,
            stats.completedTodayDue,
            stats.pendingToday
        );

        renderGoal(stats.completedTodayTasks.length);

        renderTodayTasks(stats.todayTasks);
        renderPriority(stats.todayTasks);
        renderOverdue(stats.overdueTasks);
        renderUpcoming();
        renderCompletedToday(stats.completedTodayTasks);

        if (window.lucide) {
            lucide.createIcons();
        }
    }


    /* =====================================
       COMPLETE / UNCOMPLETE TASK
    ===================================== */

    $("#todayTaskList").addEventListener("click", event => {
        const button = event.target.closest("[data-complete-id]");

        if (!button) return;

        const taskId = button.dataset.completeId;

        const task = tasks.find(
            item => String(item.id) === String(taskId)
        );

        if (!task || isDeleted(task)) return;

        const wasCompleted = isCompleted(task);
        const now = new Date().toISOString();

        task.completed = !wasCompleted;
        task.isCompleted = !wasCompleted;
        task.status = wasCompleted ? "todo" : "completed";
        task.updatedAt = now;

        if (!wasCompleted) {
            task.completedAt = now;
        } else {
            delete task.completedAt;
        }

        saveTasks();

        renderPage();
    });


    /* =====================================
       QUICK ADD MODAL
    ===================================== */

    const modal = $("#todayModal");
    const form = $("#todayTaskForm");

    function openModal() {
        form.reset();
        modal.classList.add("active");

        setTimeout(() => {
            $("#newTaskTitle").focus();
        }, 150);
    }

    function closeModal() {
        modal.classList.remove("active");
    }

    $("#quickAddButton").addEventListener("click", openModal);
    $("#closeTodayModal").addEventListener("click", closeModal);
    $("#cancelTodayModal").addEventListener("click", closeModal);

    modal.addEventListener("click", event => {
        if (event.target === modal) closeModal();
    });

    document.addEventListener("keydown", event => {
        if (event.key === "Escape") closeModal();
    });


    /* =====================================
       CREATE TODAY TASK
    ===================================== */

    form.addEventListener("submit", event => {
        event.preventDefault();

        const title = $("#newTaskTitle").value.trim();

        if (!title) return;

        const now = new Date().toISOString();

        const newTask = {
            id: crypto.randomUUID
                ? crypto.randomUUID()
                : Date.now().toString(),

            title,
            description: $("#newTaskDescription").value.trim(),
            category: $("#newTaskCategory").value,
            priority: $("#newTaskPriority").value,

            dueDate: today,
            status: "todo",

            completed: false,
            isCompleted: false,
            isDeleted: false,

            createdAt: now,
            updatedAt: now
        };

        loadData();
        tasks.push(newTask);

        saveTasks();

        closeModal();
        renderPage();
    });


    /* =====================================
       3D STAT CARD EFFECT
    ===================================== */

    function setup3DTilt() {
        const cards = document.querySelectorAll(".today-stat-card");

        cards.forEach(card => {
            if (card.dataset.tiltReady) return;

            card.dataset.tiltReady = "true";

            card.addEventListener("pointermove", event => {
                if (event.pointerType === "touch") return;

                const rect = card.getBoundingClientRect();

                const x = event.clientX - rect.left;
                const y = event.clientY - rect.top;

                const rotateY = ((x / rect.width) - 0.5) * 7;
                const rotateX = ((y / rect.height) - 0.5) * -7;

                card.style.transform = `
                    perspective(900px)
                    rotateX(${rotateX}deg)
                    rotateY(${rotateY}deg)
                    translateY(-5px)
                `;
            });

            card.addEventListener("pointerleave", () => {
                card.style.transform = "";
            });
        });
    }
    // Refresh Today when another tab changes tasks or settings
    window.addEventListener("storage", event => {
    if (
        event.key === TASK_KEY ||
        event.key === SETTINGS_KEY
    ) {
        renderPage();
    }
    });

    /* =====================================
       INITIALIZE
    ===================================== */

    renderPage();
    setup3DTilt();

});
