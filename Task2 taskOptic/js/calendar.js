
/* =========================================
   TASKOPTIC CALENDAR ENGINE
========================================= */

document.addEventListener("DOMContentLoaded", () => {
    const STORAGE_KEY = "taskoptic-tasks";

    const $ = (selector) => document.querySelector(selector);

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let currentDate = new Date(today);
    let selectedDate = new Date(today);
    let currentView = "month";
    let draggedTaskId = null;

    let tasks = loadTasks();

    const renderArea = $("#calendar-render-area");
    const modal = $("#task-modal");
    const form = $("#calendar-task-form");

    /* -------------------------------------
       STORAGE
    ------------------------------------- */

    function loadTasks() {
        try {
            const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
            return Array.isArray(stored) ? stored : [];
        } catch {
            return [];
        }
    }

    function saveTasks() {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    }

    function isDeleted(task) {
        return task.isDeleted === true ||
            task.deleted === true ||
            Boolean(task.deletedAt);
    }

    function isCompleted(task) {
        const status = String(task.status || "").toLowerCase();

        return task.completed === true ||
            task.isCompleted === true ||
            ["completed", "complete", "done"].includes(status);
    }

    function getTitle(task) {
        return task.title || task.name || task.taskName || "Untitled task";
    }

    function getCategory(task) {
        return String(task.category || task.type || "Other").toLowerCase();
    }

    function getPriority(task) {
        return String(task.priority || "Medium").toLowerCase();
    }

    function getTaskDate(task) {
        const value = task.dueDate || task.date || task.deadline;

        if (!value) return null;

        const match = String(value).match(/^(\d{4})-(\d{2})-(\d{2})/);

        if (match) {
            return new Date(
                Number(match[1]),
                Number(match[2]) - 1,
                Number(match[3])
            );
        }

        const parsed = new Date(value);
        if (Number.isNaN(parsed.getTime())) return null;

        parsed.setHours(0, 0, 0, 0);
        return parsed;
    }

    function dateKey(date) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");

        return `${year}-${month}-${day}`;
    }

    function sameDate(a, b) {
        return dateKey(a) === dateKey(b);
    }

    function addDays(date, amount) {
        const result = new Date(date);
        result.setDate(result.getDate() + amount);
        return result;
    }

    function activeTasks() {
        return tasks.filter(task => !isDeleted(task) && getTaskDate(task));
    }

    function tasksForDate(date) {
        return activeTasks().filter(task => {
            const taskDate = getTaskDate(task);
            return taskDate && sameDate(taskDate, date);
        });
    }

    function formatDate(date, options = {}) {
        return date.toLocaleDateString("en-US", options);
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

    function getFilteredTasks() {
        const search = ($("#calendar-search")?.value || "").trim().toLowerCase();
        const category = ($("#category-filter")?.value || "all").toLowerCase();
        const priority = ($("#priority-filter")?.value || "all").toLowerCase();

        return activeTasks().filter(task => {
            const title = getTitle(task).toLowerCase();
            const description = String(task.description || "").toLowerCase();

            const matchesSearch =
                !search ||
                title.includes(search) ||
                description.includes(search);

            const matchesCategory =
                category === "all" || getCategory(task) === category;

            const matchesPriority =
                priority === "all" || getPriority(task) === priority;

            return matchesSearch && matchesCategory && matchesPriority;
        });
    }

    function getTaskClass(task) {
        const category = getCategory(task);

        if (category === "work") return "category-work";
        if (category === "study") return "category-study";
        if (category === "personal") return "category-personal";

        return "category-other";
    }

    function getPriorityLabel(task) {
        const priority = getPriority(task);
        return ["high", "medium", "low"].includes(priority)
            ? priority
            : "medium";
    }

    /* -------------------------------------
       TASK STATISTICS
    ------------------------------------- */

    function updateStats() {
        const all = activeTasks();
        const completed = all.filter(isCompleted);

        const upcoming = all.filter(task => {
            const date = getTaskDate(task);
            return date && date >= today && !isCompleted(task);
        });

        const overdue = all.filter(task => {
            const date = getTaskDate(task);
            return date && date < today && !isCompleted(task);
        });

        animateNumber($("#stat-total"), all.length);
        animateNumber($("#stat-completed"), completed.length);
        animateNumber($("#stat-upcoming"), upcoming.length);
        animateNumber($("#stat-overdue"), overdue.length);

        const rate = all.length
            ? Math.round(completed.length / all.length * 100)
            : 0;

        $("#insight-rate").textContent = `${rate}%`;

        updateInsights(all);
        updateUpcoming(all);
    }

    function animateNumber(element, target) {
        if (!element) return;

        const start = Number(element.dataset.value || 0);
        const duration = 450;
        const startTime = performance.now();

        function update(now) {
            const progress = Math.min((now - startTime) / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3);

            element.textContent = Math.round(
                start + (target - start) * eased
            );

            if (progress < 1) requestAnimationFrame(update);
        }

        element.dataset.value = target;
        requestAnimationFrame(update);
    }

    function updateInsights(all) {
        const monthCounts = Array(12).fill(0);
        const weekdayCounts = Array(7).fill(0);

        all.forEach(task => {
            const date = getTaskDate(task);
            if (!date) return;

            monthCounts[date.getMonth()]++;
            weekdayCounts[date.getDay()]++;
        });

        const bestMonth = Math.max(...monthCounts);
        const bestDay = Math.max(...weekdayCounts);

        $("#insight-month").textContent = bestMonth
            ? new Date(today.getFullYear(), monthCounts.indexOf(bestMonth), 1)
                .toLocaleDateString("en-US", { month: "long" })
            : "Not enough data";

        $("#insight-day").textContent = bestDay
            ? ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][weekdayCounts.indexOf(bestDay)]
            : "Not enough data";
    }

    function updateUpcoming(all) {
        const upcoming = all
            .filter(task => {
                const date = getTaskDate(task);
                return date && date >= today && !isCompleted(task);
            })
            .sort((a, b) => getTaskDate(a) - getTaskDate(b))
            .slice(0, 6);

        $("#upcoming-count").textContent = `${upcoming.length} tasks`;

        if (!upcoming.length) {
            $("#upcoming-list").innerHTML = `
                <div class="empty-calendar-state">
                    <i data-lucide="calendar-check"></i>
                    <p>No upcoming deadlines. You're all caught up!</p>
                </div>`;
            refreshIcons();
            return;
        }

        $("#upcoming-list").innerHTML = upcoming.map(task => {
            const date = getTaskDate(task);

            return `
                <div class="upcoming-task">
                    <div class="upcoming-date">
                        <strong>${date.getDate()}</strong>
                        <span>${formatDate(date, { month: "short" })}</span>
                    </div>
                    <div class="upcoming-info">
                        <strong>${escapeHTML(getTitle(task))}</strong>
                        <span>${escapeHTML(task.category || "Other")} · ${escapeHTML(getPriority(task))} priority</span>
                    </div>
                </div>`;
        }).join("");
    }

    /* -------------------------------------
       CALENDAR NAVIGATION
    ------------------------------------- */

    function updatePeriodTitle() {
        let title = "";

        if (currentView === "day") {
            title = formatDate(currentDate, {
                weekday: "long",
                month: "long",
                day: "numeric",
                year: "numeric"
            });
        } else if (currentView === "week") {
            const start = getWeekStart(currentDate);
            const end = addDays(start, 6);

            title = `${formatDate(start, { month: "short", day: "numeric" })} – ${formatDate(end, {
                month: "short",
                day: "numeric",
                year: "numeric"
            })}`;
        } else if (currentView === "year") {
            title = String(currentDate.getFullYear());
        } else {
            title = formatDate(currentDate, {
                month: "long",
                year: "numeric"
            });
        }

        $("#period-title").textContent = title;
    }

    function getWeekStart(date) {
        const result = new Date(date);
        result.setDate(result.getDate() - result.getDay());
        result.setHours(0, 0, 0, 0);
        return result;
    }

    function navigatePeriod(direction) {
        if (currentView === "day") {
            currentDate = addDays(currentDate, direction);
        } else if (currentView === "week") {
            currentDate = addDays(currentDate, direction * 7);
        } else if (currentView === "month") {
            currentDate = new Date(
                currentDate.getFullYear(),
                currentDate.getMonth() + direction,
                1
            );
        } else {
            currentDate = new Date(
                currentDate.getFullYear() + direction,
                currentDate.getMonth(),
                1
            );
        }

        selectedDate = new Date(currentDate);
        renderCalendar();
    }

    function switchView(view) {
        currentView = view;

        document.querySelectorAll(".view-btn").forEach(button => {
            button.classList.toggle(
                "active",
                button.dataset.view === view
            );
        });

        const descriptions = {
            day: "Your daily agenda",
            week: "Your weekly schedule",
            month: "Monthly overview",
            year: "Your yearly activity"
        };

        $("#view-description").textContent = descriptions[view];

        renderCalendar();
    }

    /* -------------------------------------
       MONTH VIEW
    ------------------------------------- */

    function renderMonthView() {
        const year = currentDate.getFullYear();
        const month = currentDate.getMonth();

        const firstDay = new Date(year, month, 1);
        const start = new Date(year, month, 1 - firstDay.getDay());

        const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

        let html = `<div class="month-grid">`;

        weekdays.forEach(day => {
            html += `<div class="weekday-label">${day}</div>`;
        });

        for (let i = 0; i < 42; i++) {
            const date = addDays(start, i);
            const dayTasks = getFilteredTasks().filter(task => {
                const taskDate = getTaskDate(task);
                return taskDate && sameDate(taskDate, date);
            });

            const classes = [
                "month-day",
                date.getMonth() !== month ? "other-month" : "",
                sameDate(date, today) ? "today" : "",
                sameDate(date, selectedDate) ? "selected" : ""
            ].filter(Boolean).join(" ");

            const chips = dayTasks.slice(0, 3).map(task => `
                <div class="calendar-task-chip ${getTaskClass(task)} ${isCompleted(task) ? "chip-completed" : ""}"
                     draggable="true"
                     data-task-id="${escapeHTML(task.id ?? "")}"
                     title="${escapeHTML(getTitle(task))}">
                    <span class="chip-dot"></span>
                    <span>${escapeHTML(getTitle(task))}</span>
                </div>
            `).join("");

            const remaining = dayTasks.length - 3;

            html += `
                <div class="${classes}" data-date="${dateKey(date)}">
                    <div class="day-number">${date.getDate()}</div>
                    <div class="day-task-list">
                        ${chips}
                        ${remaining > 0 ? `<div class="more-tasks">+${remaining} more</div>` : ""}
                    </div>
                </div>`;
        }

        html += `</div>`;
        return html;
    }

    /* -------------------------------------
       WEEK VIEW
    ------------------------------------- */

    function renderWeekView() {
        const start = getWeekStart(currentDate);
        let html = `<div class="week-grid">`;

        for (let i = 0; i < 7; i++) {
            const date = addDays(start, i);

            const dayTasks = getFilteredTasks().filter(task => {
                const taskDate = getTaskDate(task);
                return taskDate && sameDate(taskDate, date);
            });

            html += `
                <div class="week-day
                    ${sameDate(date, today) ? "today" : ""}
                    ${sameDate(date, selectedDate) ? "selected" : ""}"
                    data-date="${dateKey(date)}">

                    <div class="week-day-header">
                        <span>${formatDate(date, { weekday: "short" })}</span>
                        <strong>${date.getDate()}</strong>
                    </div>

                    ${dayTasks.length ? dayTasks.map(task => `
                        <div class="week-task ${getTaskClass(task)} ${isCompleted(task) ? "chip-completed" : ""}"
                             draggable="true"
                             data-task-id="${escapeHTML(task.id ?? "")}">
                            ${escapeHTML(getTitle(task))}
                            <small>${isCompleted(task) ? "Completed" : escapeHTML(getPriority(task) + " priority")}</small>
                        </div>
                    `).join("") : `
                        <div class="empty-calendar-state">
                            <p>No tasks</p>
                        </div>
                    `}
                </div>`;
        }

        html += `</div>`;
        return html;
    }

    /* -------------------------------------
       DAY VIEW
    ------------------------------------- */

    function renderDayView() {
        const dayTasks = getFilteredTasks()
            .filter(task => {
                const date = getTaskDate(task);
                return date && sameDate(date, selectedDate);
            })
            .sort((a, b) => getPriorityRank(a) - getPriorityRank(b));

        const completed = dayTasks.filter(isCompleted).length;

        return `
            <div class="day-view">
                <div class="day-agenda">
                    <div class="day-agenda-heading">
                        <strong>${formatDate(selectedDate, {
                            weekday: "long",
                            month: "long",
                            day: "numeric"
                        })}</strong>
                        <p>${dayTasks.length} scheduled tasks · ${completed} completed</p>
                    </div>

                    <div class="day-agenda-list">
                        ${dayTasks.length ? dayTasks.map((task, index) => `
                            <div class="agenda-row">
                                <div class="agenda-time">${isCompleted(task) ? "Done" : `Task ${index + 1}`}</div>
                                <div class="agenda-marker"></div>
                                <div class="agenda-task" data-task-id="${escapeHTML(task.id ?? "")}">
                                    <strong>${escapeHTML(getTitle(task))}</strong>
                                    <p>${escapeHTML(task.category || "Other")} · ${escapeHTML(getPriority(task))} priority</p>
                                </div>
                            </div>
                        `).join("") : `
                            <div class="empty-calendar-state">
                                <i data-lucide="calendar-clock"></i>
                                <p>No tasks scheduled for this day.</p>
                            </div>
                        `}
                    </div>
                </div>

                <aside class="agenda-side-card">
                    <span>DAILY PROGRESS</span>
                    <strong>${dayTasks.length ? Math.round(completed / dayTasks.length * 100) : 0}%</strong>
                    <p>${completed} of ${dayTasks.length} tasks completed. Keep your momentum going!</p>
                </aside>
            </div>`;
    }

    function getPriorityRank(task) {
        const priority = getPriority(task);
        return priority === "high" ? 1 : priority === "medium" ? 2 : 3;
    }

    /* -------------------------------------
       YEAR VIEW
    ------------------------------------- */

    function renderYearView() {
        const year = currentDate.getFullYear();
        let html = `<div class="year-grid">`;

        for (let month = 0; month < 12; month++) {
            const first = new Date(year, month, 1);
            const offset = first.getDay();
            const days = new Date(year, month + 1, 0).getDate();

            const monthTasks = getFilteredTasks().filter(task => {
                const date = getTaskDate(task);
                return date &&
                    date.getFullYear() === year &&
                    date.getMonth() === month;
            });

            html += `
                <div class="year-month" data-month="${month}">
                    <div class="year-month-title">
                        <strong>${formatDate(first, { month: "long" })}</strong>
                        <span>${monthTasks.length} tasks</span>
                    </div>
                    <div class="year-mini-grid">
                        ${Array.from({ length: offset }, () => `<span></span>`).join("")}
                        ${Array.from({ length: days }, (_, index) => {
                            const date = new Date(year, month, index + 1);
                            const dateTasks = monthTasks.filter(task => sameDate(getTaskDate(task), date));
                            const completed = dateTasks.some(isCompleted);

                            const classes = [
                                "year-mini-day",
                                dateTasks.length ? "has-tasks" : "",
                                completed ? "has-completed" : "",
                                sameDate(date, today) ? "is-today" : ""
                            ].filter(Boolean).join(" ");

                            return `<span class="${classes}" title="${dateTasks.length} tasks">${index + 1}</span>`;
                        }).join("")}
                    </div>
                </div>`;
        }

        html += `</div>`;
        html += renderHeatmap(year);

        return html;
    }

    function renderHeatmap(year) {
        const start = new Date(year, 0, 1);
        const end = new Date(year, 11, 31);
        const totalDays = Math.round((end - start) / 86400000) + 1;

        const weeks = Math.ceil(totalDays / 7);
        let cells = "";

        for (let i = 0; i < weeks * 7; i++) {
            const date = addDays(start, i);

            if (date > end || date.getFullYear() !== year) {
                cells += `<span class="heat-cell"></span>`;
                continue;
            }

            const count = tasksForDate(date).length;
            const level = count === 0 ? 0 : count === 1 ? 1 : count <= 3 ? 2 : count <= 5 ? 3 : 4;

            cells += `
                <span class="heat-cell level-${level}"
                      title="${formatDate(date)}: ${count} tasks"></span>`;
        }

        return `
            <div class="year-heatmap">
                <div class="heatmap-heading">
                    <strong>Activity throughout ${year}</strong>
                    <span>More tasks · darker cells</span>
                </div>
                <div class="heatmap-grid">${cells}</div>
            </div>`;
    }

    /* -------------------------------------
       SELECTED DATE PANEL
    ------------------------------------- */

    function renderSelectedDate() {
        $("#selected-date-title").textContent = formatDate(selectedDate, {
            weekday: "long",
            month: "long",
            day: "numeric",
            year: "numeric"
        });

        const dayTasks = tasksForDate(selectedDate);

        if (!dayTasks.length) {
            $("#selected-date-tasks").innerHTML = `
                <div class="empty-calendar-state">
                    <i data-lucide="calendar-clock"></i>
                    <p>No tasks assigned to this date yet.</p>
                </div>`;
            refreshIcons();
            return;
        }

        $("#selected-date-tasks").innerHTML = dayTasks.map(task => `
            <div class="selected-task ${isCompleted(task) ? "task-done" : ""}">
                <button class="task-check ${isCompleted(task) ? "done" : ""}"
                        data-toggle-task="${escapeHTML(task.id ?? "")}"
                        aria-label="Toggle task completion">
                    ${isCompleted(task) ? '<i data-lucide="check"></i>' : ""}
                </button>

                <div class="selected-task-info">
                    <strong>${escapeHTML(getTitle(task))}</strong>
                    <p>${escapeHTML(task.category || "Other")} · ${isCompleted(task) ? "Completed" : "Pending"}</p>
                </div>

                <span class="task-priority priority-${getPriorityLabel(task)}">
                    ${escapeHTML(getPriority(task))}
                </span>
            </div>
        `).join("");

        refreshIcons();
    }

    /* -------------------------------------
       MAIN RENDER
    ------------------------------------- */

    function renderCalendar() {
        updatePeriodTitle();

        if (currentView === "day") {
            renderArea.innerHTML = renderDayView();
        } else if (currentView === "week") {
            renderArea.innerHTML = renderWeekView();
        } else if (currentView === "year") {
            renderArea.innerHTML = renderYearView();
        } else {
            renderArea.innerHTML = renderMonthView();
        }

        renderSelectedDate();
        updateStats();
        refreshIcons();
    }

    function refreshIcons() {
        if (window.lucide) lucide.createIcons();
    }

    /* -------------------------------------
       COMPLETE / UNCOMPLETE TASK
    ------------------------------------- */

    function toggleTask(id) {
    const task = tasks.find(item => String(item.id) === String(id));

    if (!task || isDeleted(task)) return;

    const completed = isCompleted(task);
    const now = new Date().toISOString();

    if (completed) {
        task.status = task.previousStatus || "todo";
        delete task.completedAt;
        delete task.previousStatus;
    } else {
        task.previousStatus = task.status || "todo";
        task.status = "completed";
        task.completedAt = now;
    }

    task.completed = !completed;
    task.isCompleted = !completed;
    task.updatedAt = now;

    saveTasks();
    renderCalendar();
}

    /* -------------------------------------
       DRAG AND DROP RESCHEDULING
    ------------------------------------- */

    renderArea.addEventListener("dragstart", event => {
        const chip = event.target.closest("[data-task-id]");
        if (!chip) return;

        draggedTaskId = chip.dataset.taskId;
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("text/plain", draggedTaskId);
        chip.style.opacity = ".45";
    });

    renderArea.addEventListener("dragend", event => {
        const chip = event.target.closest("[data-task-id]");
        if (chip) chip.style.opacity = "";
        document.querySelectorAll(".drag-over").forEach(el => el.classList.remove("drag-over"));
    });

    renderArea.addEventListener("dragover", event => {
        const target = event.target.closest("[data-date]");
        if (!target) return;

        event.preventDefault();
        target.classList.add("drag-over");
    });

    renderArea.addEventListener("dragleave", event => {
        const target = event.target.closest("[data-date]");
        if (target && !target.contains(event.relatedTarget)) {
            target.classList.remove("drag-over");
        }
    });

    renderArea.addEventListener("drop", event => {
        const target = event.target.closest("[data-date]");
        if (!target) return;

        event.preventDefault();
        target.classList.remove("drag-over");

        const taskId = event.dataTransfer.getData("text/plain") || draggedTaskId;
        const task = tasks.find(item => String(item.id) === String(taskId));

        if (!task) return;

        const newDate = target.dataset.date;

        task.dueDate = newDate;
        task.updatedAt = new Date().toISOString();

        saveTasks();

        selectedDate = new Date(`${newDate}T00:00:00`);
        currentDate = new Date(selectedDate);

        renderCalendar();
    });

    /* -------------------------------------
       DATE SELECTION
    ------------------------------------- */

    renderArea.addEventListener("click", event => {
        if (event.target.closest("[data-task-id]")) return;

        const day = event.target.closest("[data-date]");

        if (day) {
            const [year, month, date] = day.dataset.date.split("-").map(Number);

            selectedDate = new Date(year, month - 1, date);

            if (currentView === "day") {
                currentDate = new Date(selectedDate);
            }

            renderCalendar();
            return;
        }

        const monthCard = event.target.closest("[data-month]");

        if (monthCard && currentView === "year") {
            const month = Number(monthCard.dataset.month);

            currentDate = new Date(currentDate.getFullYear(), month, 1);
            selectedDate = new Date(currentDate);

            switchView("month");
        }
    });

    /* -------------------------------------
       BUTTON EVENTS
    ------------------------------------- */

    $("#prev-period").addEventListener("click", () => navigatePeriod(-1));
    $("#next-period").addEventListener("click", () => navigatePeriod(1));

    $("#go-today").addEventListener("click", () => {
        currentDate = new Date(today);
        selectedDate = new Date(today);
        renderCalendar();
    });

    document.querySelectorAll(".view-btn").forEach(button => {
        button.addEventListener("click", () => {
            switchView(button.dataset.view);
        });
    });

    $("#calendar-search").addEventListener("input", renderCalendar);
    $("#category-filter").addEventListener("change", renderCalendar);
    $("#priority-filter").addEventListener("change", renderCalendar);

    $("#selected-date-tasks").addEventListener("click", event => {
        const button = event.target.closest("[data-toggle-task]");
        if (button) toggleTask(button.dataset.toggleTask);
    });

    /* -------------------------------------
       ADD TASK MODAL
    ------------------------------------- */

    function openModal() {
        modal.classList.add("show");
        $("#new-task-date").value = dateKey(selectedDate);
        $("#new-task-title").focus();
    }

    function closeModal() {
        modal.classList.remove("show");
        form.reset();
    }

    $("#open-add-task").addEventListener("click", openModal);
    $("#add-selected-task").addEventListener("click", openModal);
    $("#close-task-modal").addEventListener("click", closeModal);
    $("#cancel-task").addEventListener("click", closeModal);

    modal.addEventListener("click", event => {
        if (event.target === modal) closeModal();
    });

    document.addEventListener("keydown", event => {
        if (event.key === "Escape") closeModal();
    });

    form.addEventListener("submit", event => {
        event.preventDefault();

        const title = $("#new-task-title").value.trim();
        const dueDate = $("#new-task-date").value;

        if (!title || !dueDate) return;

        const id = window.crypto?.randomUUID
            ? crypto.randomUUID()
            : `task-${Date.now()}-${Math.random().toString(16).slice(2)}`;

        const newTask = {
            id,
            title,
            name: title,
            description: $("#new-task-description").value.trim(),
            dueDate,
            category: $("#new-task-category").value,
            priority: $("#new-task-priority").value,
            status: "todo",
            completed: false,
            isCompleted: false,
            isDeleted: false,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };

        tasks.push(newTask);
        saveTasks();

        selectedDate = new Date(`${dueDate}T00:00:00`);
        currentDate = new Date(selectedDate);

        closeModal();
        renderCalendar();
    });

    /* -------------------------------------
       STORAGE SYNC
    ------------------------------------- */

    window.addEventListener("storage", event => {
        if (event.key === STORAGE_KEY) {
            tasks = loadTasks();
            renderCalendar();
        }
    });

    /* -------------------------------------
       INITIALIZE
    ------------------------------------- */

    renderCalendar();
});
