
/* =========================================
   TASKOPTIC - MY TASKS
========================================= */
console.log("MY-TASKS.JS FILE EXECUTED");
(() => {
    "use strict";

    const STORAGE_KEY = "taskoptic-tasks";

    const $ = (selector, parent = document) => parent.querySelector(selector);
    const $$ = (selector, parent = document) => [...parent.querySelectorAll(selector)];

    const elements = {
        list: $("#task-list"),
        grid: $("#task-grid-view"),
        kanban: $("#task-kanban-view"),
        listView: $("#task-list-view"),
        modal: $("#task-modal"),
        form: $("#task-form"),
        drawer: $("#task-detail-drawer"),
        drawerOverlay: $("#detail-overlay"),
        drawerContent: $("#drawer-content"),
        toast: $("#task-toast")
    };

    let tasks = [];
    let currentView = "list";
    let currentQuickFilter = "all";
    let draggedTaskId = null;
    let toastTimer = null;

    const today = () => {
        const d = new Date();
        return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
    };

    const makeId = () =>
        window.crypto?.randomUUID?.() || `task-${Date.now()}-${Math.random().toString(36).slice(2,8)}`;

    const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, char => ({
        "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
    })[char]);

    const normalizeStatus = task => {
        const status = String(task.status || "").toLowerCase().replace(/[\s_-]/g, "");
        if (task.completed || task.isCompleted || status === "completed" || status === "done") return "completed";
        if (status === "inprogress" || status === "progress") return "inprogress";
        return "todo";
    };

    const normalizeCategory = task => {
        const value = String(task.category || "work").toLowerCase();
        return ["work","personal","study"].includes(value) ? value : "work";
    };

    const normalizePriority = task => {
        const value = String(task.priority || "medium").toLowerCase();
        return ["high","medium","low"].includes(value) ? value : "medium";
    };

    const isDeleted = task => Boolean(task.isDeleted || task.deletedAt || task.deleted);

    function readTasks() {
        try {
            const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
            return Array.isArray(stored) ? stored : [];
        } catch (error) {
            console.error("Could not read TaskOptic tasks:", error);
            return [];
        }
    }

    function saveTasks() {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    }

    function activeTasks() {
        return tasks.filter(task => !isDeleted(task));
    }

    function getTitle(task) {
        return task.title || task.name || "Untitled task";
    }

    function formatDate(dateString) {
        if (!dateString) return "No deadline";
        const date = new Date(`${dateString}T00:00:00`);
        if (Number.isNaN(date.getTime())) return "No deadline";
        return date.toLocaleDateString("en-IN", {
            day: "numeric", month: "short", year: "numeric"
        });
    }

    function dateIsOverdue(task) {
        return task.dueDate &&
            task.dueDate < today() &&
            normalizeStatus(task) !== "completed";
    }

    function isToday(task) {
        return task.dueDate === today();
    }

    function isUpcoming(task) {
        return task.dueDate > today() && normalizeStatus(task) !== "completed";
    }

    function showToast(message) {
        $("#toast-message").textContent = message;
        elements.toast.classList.add("show");
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => elements.toast.classList.remove("show"), 2600);
    }

    function refreshIcons() {
        if (window.lucide) lucide.createIcons();
    }

    function updateStatistics() {
        const visible = activeTasks();
        const completed = visible.filter(t => normalizeStatus(t) === "completed").length;
        const progress = visible.filter(t => normalizeStatus(t) === "inprogress").length;
        const overdue = visible.filter(dateIsOverdue).length;
        const total = visible.length;
        const percent = total ? Math.round(completed / total * 100) : 0;

        animateNumber($("#total-count"), total);
        animateNumber($("#progress-count"), progress);
        animateNumber($("#completed-count"), completed);
        animateNumber($("#overdue-count"), overdue);

        $("#overall-percentage").textContent = `${percent}%`;
        $("#overall-progress-fill").style.width = `${percent}%`;
        $("#progress-summary").textContent = `${completed} of ${total} tasks completed`;
        $("#remaining-summary").textContent = `${total - completed} remaining`;
        if ($("#sidebar-task-count")) {
         $("#sidebar-task-count").textContent = total;
}
    }

    function animateNumber(element, target) {
        if (!element) return;
        const start = Number(element.dataset.current || 0);
        const duration = 650;
        const startTime = performance.now();

        function update(now) {
            const progress = Math.min((now - startTime) / duration, 1);
            const eased = 1 - Math.pow(1-progress, 3);
            const value = Math.round(start + (target-start) * eased);
            element.textContent = value;
            if (progress < 1) requestAnimationFrame(update);
            else element.dataset.current = target;
        }

        requestAnimationFrame(update);
    }

    
function getFilteredTasks() {
    let result = activeTasks();

    const search = ($("#task-search")?.value || "").trim().toLowerCase();
    const category = $("#category-filter")?.value || "all";
    const priority = $("#priority-filter")?.value || "all";
    const sort = $("#sort-filter")?.value || "newest";

    if (search) {
        result = result.filter(task =>
            getTitle(task).toLowerCase().includes(search) ||
            String(task.description || "").toLowerCase().includes(search)
        );
    }

    if (category !== "all") {
        result = result.filter(task =>
            normalizeCategory(task) === category
        );
    }

    if (priority !== "all") {
        result = result.filter(task =>
            normalizePriority(task) === priority
        );
    }

    switch (currentQuickFilter) {
        case "today":
            result = result.filter(isToday);
            break;
        case "upcoming":
            result = result.filter(isUpcoming);
            break;
        case "overdue":
            result = result.filter(dateIsOverdue);
            break;
        case "completed":
            result = result.filter(task =>
                normalizeStatus(task) === "completed"
            );
            break;
    }

    const priorityOrder = { high: 1, medium: 2, low: 3 };

    result.sort((a, b) => {
        if (sort === "newest")
            return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);

        if (sort === "oldest")
            return new Date(a.createdAt || 0) - new Date(b.createdAt || 0);

        if (sort === "deadline")
            return (a.dueDate || "9999").localeCompare(b.dueDate || "9999");

        if (sort === "priority")
            return priorityOrder[normalizePriority(a)] -
                   priorityOrder[normalizePriority(b)];

        return 0;
    });

    return result;
}

    function categoryBadge(task) {
        const category = normalizeCategory(task);
        return `<span class="task-category category-${category}">${category}</span>`;
    }

    function priorityBadge(task) {
        const priority = normalizePriority(task);
        return `<span class="priority-badge priority-${priority}">${priority}</span>`;
    }

    function statusBadge(task) {
        const status = normalizeStatus(task);
        const label = status === "inprogress" ? "In Progress" :
            status === "completed" ? "Completed" : "To Do";
        return `<span class="status-badge status-${status}">${label}</span>`;
    }

    function emptyState(message = "Nothing to show here") {
        return `
            <div class="empty-state">
                <div class="empty-state-icon"><i data-lucide="clipboard-check"></i></div>
                <h3>${escapeHTML(message)}</h3>
                <p>Your tasks will appear here when available.</p>
            </div>`;
    }

    function renderList(list) {
        console.log("RENDER LIST CHECK", list);
        if (!list.length) {
            elements.list.innerHTML = emptyState();
            return;
        }

        elements.list.innerHTML = list.map((task,index) => {
            const status = normalizeStatus(task);
            const overdue = dateIsOverdue(task);
            const id = escapeHTML(task.id);

            return `
                <article class="task-row ${status === "completed" ? "is-completed" : ""}"
                    data-id="${id}" style="animation-delay:${Math.min(index*45,400)}ms">

                    <div class="task-main">
                        <input type="checkbox" class="task-check"
                            data-action="complete" data-id="${id}"
                            ${status === "completed" ? "checked" : ""}>
                        <div class="task-title-area">
                            <span class="task-title" data-action="details" data-id="${id}">
                                ${escapeHTML(getTitle(task))}
                            </span>
                            <span class="task-description-preview">
                                ${escapeHTML(task.description || "No description added")}
                            </span>
                        </div>
                    </div>

                    ${categoryBadge(task)}
                    ${priorityBadge(task)}

                    <span class="task-due ${overdue ? "late" : ""}">
                        ${escapeHTML(formatDate(task.dueDate))}
                    </span>

                    ${statusBadge(task)}

                    <div class="task-actions">
                        <button class="task-action-btn" data-action="edit" data-id="${id}" title="Edit">
                            <i data-lucide="pencil"></i>
                        </button>
                        <button class="task-action-btn" data-action="delete" data-id="${id}" title="Move to recycle bin">
                            <i data-lucide="trash-2"></i>
                        </button>
                    </div>
                </article>`;
        }).join("");
    }

    function renderGrid(list) {
        if (!list.length) {
            elements.grid.innerHTML = emptyState();
            return;
        }

        elements.grid.innerHTML = list.map((task,index) => {
            const id = escapeHTML(task.id);
            const status = normalizeStatus(task);

            return `
                <article class="task-grid-card tilt-card ${status === "completed" ? "is-completed" : ""}"
                    data-id="${id}" style="animation-delay:${Math.min(index*65,450)}ms">

                    <div class="grid-card-top">
                        <input type="checkbox" class="task-check" data-action="complete" data-id="${id}"
                            ${status === "completed" ? "checked" : ""}>
                        ${categoryBadge(task)}
                        ${priorityBadge(task)}
                    </div>

                    <h3 class="grid-card-title" data-action="details" data-id="${id}">
                        ${escapeHTML(getTitle(task))}
                    </h3>

                    <p class="grid-card-description">
                        ${escapeHTML(task.description || "No description added yet.")}
                    </p>

                    <div class="grid-card-bottom">
                        <span class="grid-card-date">${escapeHTML(formatDate(task.dueDate))}</span>
                        <div class="grid-card-actions">
                            <button data-action="edit" data-id="${id}" title="Edit">
                                <i data-lucide="pencil"></i>
                            </button>
                            <button data-action="delete" data-id="${id}" title="Delete">
                                <i data-lucide="trash-2"></i>
                            </button>
                        </div>
                    </div>
                </article>`;
        }).join("");
    }

    function renderKanban(list) {
        const groups = {
            todo: list.filter(t => normalizeStatus(t) === "todo"),
            inprogress: list.filter(t => normalizeStatus(t) === "inprogress"),
            completed: list.filter(t => normalizeStatus(t) === "completed")
        };

        const zones = {
            todo: $("#kanban-todo"),
            inprogress: $("#kanban-inprogress"),
            completed: $("#kanban-completed")
        };

        Object.entries(groups).forEach(([status, group]) => {
            zones[status].innerHTML = group.length ? group.map(task => `
                <article class="kanban-card" draggable="true" data-id="${escapeHTML(task.id)}">
                    <div style="display:flex;justify-content:space-between;gap:7px;">
                        ${priorityBadge(task)}
                        <button class="task-action-btn" data-action="edit" data-id="${escapeHTML(task.id)}">
                            <i data-lucide="pencil"></i>
                        </button>
                    </div>
                    <h4 data-action="details" data-id="${escapeHTML(task.id)}">
                        ${escapeHTML(getTitle(task))}
                    </h4>
                    <p>${escapeHTML(task.description || "No description added.")}</p>
                    <div class="kanban-card-footer">
                        <span>${escapeHTML(formatDate(task.dueDate))}</span>
                        ${categoryBadge(task)}
                    </div>
                </article>
            `).join("") : `<div class="empty-state"><p>No tasks here yet.</p></div>`;
        });

        $("#todo-kanban-count").textContent = groups.todo.length;
        $("#progress-kanban-count").textContent = groups.inprogress.length;
        $("#completed-kanban-count").textContent = groups.completed.length;
    }

    function render() {
        console.log("RENDER FUNCTION IS RUNNING");
        console.log("TASKS INSIDE SCRIPT:", tasks.length, tasks);
        const filtered = getFilteredTasks();
        console.log("RENDER CHECK", {
    tasksArray: tasks,
    tasksLength: tasks.length,
    activeLength: activeTasks().length,
    filteredTasks: filtered,
    filteredLength: filtered.length
    });

        updateStatistics();
        $("#visible-count").textContent = `${filtered.length} task${filtered.length === 1 ? "" : "s"}`;

        elements.listView.classList.toggle("hidden", currentView !== "list");
        elements.grid.classList.toggle("hidden", currentView !== "grid");
        elements.kanban.classList.toggle("hidden", currentView !== "kanban");

        $$(".view-btn").forEach(btn =>
            btn.classList.toggle("active", btn.dataset.view === currentView)
        );

        renderList(filtered);
        renderGrid(filtered);
        renderKanban(filtered);
        refreshIcons();
    }

    /* =========================================
       3D POINTER TILT
    ========================================= */

    function enableTilt() {
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

        $$(".tilt-card, .task-grid-card").forEach(card => {
            if (card.dataset.tiltReady) return;
            card.dataset.tiltReady = "true";

            card.addEventListener("pointermove", event => {
                if (event.pointerType === "touch") return;

                const rect = card.getBoundingClientRect();
                const x = (event.clientX - rect.left) / rect.width;
                const y = (event.clientY - rect.top) / rect.height;

                const rotateY = (x - .5) * 13;
                const rotateX = (.5 - y) * 11;

                card.style.setProperty("--tilt-x", `${rotateX}deg`);
                card.style.setProperty("--tilt-y", `${rotateY}deg`);
                card.style.setProperty("--mouse-x", `${x*100}%`);
                card.style.setProperty("--mouse-y", `${y*100}%`);
            });

            card.addEventListener("pointerleave", () => {
                card.style.setProperty("--tilt-x", "0deg");
                card.style.setProperty("--tilt-y", "0deg");
                card.style.transform = "";
            });
        });
    }

    /* =========================================
       ADD / EDIT TASK
    ========================================= */

    function openModal(task = null) {
        elements.form.reset();

        $("#edit-task-id").value = task?.id || "";
        $("#modal-title").textContent = task ? "Edit task" : "Create a task";
        $("#task-title-input").value = task ? getTitle(task) : "";
        $("#task-description-input").value = task?.description || "";
        $("#task-category-input").value = normalizeCategory(task || {});
        $("#task-priority-input").value = normalizePriority(task || {});
        $("#task-date-input").value = task?.dueDate || "";
        $("#task-status-input").value = normalizeStatus(task || {});

        elements.modal.classList.add("open");
        setTimeout(() => $("#task-title-input").focus(), 200);
        refreshIcons();
    }

    function closeModal() {
        elements.modal.classList.remove("open");
    }

    function handleSave(event) {
        event.preventDefault();

        const id = $("#edit-task-id").value;
        const existing = tasks.find(t => String(t.id) === String(id));

        const status = $("#task-status-input").value;
        const now = new Date().toISOString();

        const updated = {
            ...(existing || {}),
            id: existing?.id || makeId(),
            title: $("#task-title-input").value.trim(),
            description: $("#task-description-input").value.trim(),
            category: $("#task-category-input").value,
            priority: $("#task-priority-input").value,
            dueDate: $("#task-date-input").value,
            status,
            completed: status === "completed",
            isCompleted: status === "completed",
            isDeleted: false,
            createdAt: existing?.createdAt || now,
            updatedAt: now
        };

        if (status === "completed") {
            updated.completedAt = existing?.completedAt || now;
        } else {
            delete updated.completedAt;
        }

        if (existing) {
            Object.assign(existing, updated);
            showToast("Task updated successfully");
        } else {
            tasks.unshift(updated);
            showToast("New task created!");
        }

        saveTasks();
        closeModal();
        render();
    }

    /* =========================================
       TASK ACTIONS
    ========================================= */

    function findTask(id) {
        return tasks.find(t => String(t.id) === String(id));
    }

    function toggleComplete(id, checked) {
        const task = findTask(id);
        if (!task) return;

        const now = new Date().toISOString();

        task.status = checked ? "completed" : "todo";
        task.completed = checked;
        task.isCompleted = checked;
        task.updatedAt = now;

        if (checked) {
            task.completedAt = now;
            showToast("Task completed! Great work.");
        } else {
            delete task.completedAt;
            showToast("Task moved back to To Do");
        }

        saveTasks();
        render();
    }

    function deleteTask(id) {
        const task = findTask(id);
        if (!task) return;

        const now = new Date().toISOString();
        task.isDeleted = true;
        task.deletedAt = now;
        task.updatedAt = now;

        saveTasks();
        closeDrawer();
        render();
        showToast("Task moved to Recycle Bin");
    }

    function openDetails(id) {
        const task = findTask(id);
        if (!task) return;

        elements.drawerContent.innerHTML = `
            <h2 class="drawer-title">${escapeHTML(getTitle(task))}</h2>
            <div style="display:flex;gap:7px;flex-wrap:wrap;">
                ${categoryBadge(task)}
                ${priorityBadge(task)}
                ${statusBadge(task)}
            </div>
            <p class="drawer-description">
                ${escapeHTML(task.description || "No description has been added to this task.")}
            </p>

            <div class="drawer-detail-grid">
                <div class="drawer-detail-item">
                    <span>Due date</span>
                    <strong>${escapeHTML(formatDate(task.dueDate))}</strong>
                </div>
                <div class="drawer-detail-item">
                    <span>Priority</span>
                    <strong>${escapeHTML(normalizePriority(task))}</strong>
                </div>
                <div class="drawer-detail-item">
                    <span>Created</span>
                    <strong>${escapeHTML(formatDate(task.createdAt?.slice(0,10)))}</strong>
                </div>
                <div class="drawer-detail-item">
                    <span>Last updated</span>
                    <strong>${escapeHTML(formatDate(task.updatedAt?.slice(0,10)))}</strong>
                </div>
            </div>

            <div class="drawer-actions">
                <button data-action="edit" data-id="${escapeHTML(task.id)}">Edit Task</button>
                <button data-action="delete" data-id="${escapeHTML(task.id)}">Delete</button>
            </div>
        `;

        elements.drawer.classList.add("open");
        elements.drawerOverlay.classList.add("open");
    }

    function closeDrawer() {
        elements.drawer.classList.remove("open");
        elements.drawerOverlay.classList.remove("open");
    }

    /* =========================================
       DRAG AND DROP
    ========================================= */

    function setupDragDrop() {
        $$(".kanban-card").forEach(card => {
            card.addEventListener("dragstart", event => {
                draggedTaskId = card.dataset.id;
                card.classList.add("dragging");
                event.dataTransfer.effectAllowed = "move";
                event.dataTransfer.setData("text/plain", draggedTaskId);
            });

            card.addEventListener("dragend", () => {
                card.classList.remove("dragging");
                $$(".kanban-column").forEach(c => c.classList.remove("drag-over"));
            });
        });

        $$(".kanban-column").forEach(column => {
            column.addEventListener("dragover", event => {
                event.preventDefault();
                column.classList.add("drag-over");
            });

            column.addEventListener("dragleave", event => {
                if (!column.contains(event.relatedTarget)) {
                    column.classList.remove("drag-over");
                }
            });

            column.addEventListener("drop", event => {
                event.preventDefault();
                column.classList.remove("drag-over");

                const id = event.dataTransfer.getData("text/plain") || draggedTaskId;
                const task = findTask(id);
                if (!task) return;

                const status = column.dataset.status;
                task.status = status;
                task.completed = status === "completed";
                task.isCompleted = status === "completed";
                task.updatedAt = new Date().toISOString();

                if (status === "completed") {
                    task.completedAt = task.completedAt || task.updatedAt;
                } else {
                    delete task.completedAt;
                }

                saveTasks();
                render();
                showToast("Task status updated");
            });
        });
    }

    /* =========================================
       EVENT LISTENERS
    ========================================= */

    $("#open-add-modal").addEventListener("click", () => openModal());
    $("#close-modal").addEventListener("click", closeModal);
    $("#cancel-modal").addEventListener("click", closeModal);
    elements.form.addEventListener("submit", handleSave);

    elements.modal.addEventListener("click", event => {
        if (event.target === elements.modal) closeModal();
    });

    $("#close-drawer").addEventListener("click", closeDrawer);
    elements.drawerOverlay.addEventListener("click", closeDrawer);

    document.addEventListener("keydown", event => {
        if (event.key === "Escape") {
            closeModal();
            closeDrawer();
        }
    });

    $("#task-search").addEventListener("input", render);
    $("#category-filter").addEventListener("change", render);
    $("#priority-filter").addEventListener("change", render);
    $("#sort-filter").addEventListener("change", render);

    $$(".filter-pill").forEach(button => {
        button.addEventListener("click", () => {
            currentQuickFilter = button.dataset.filter;
            $$(".filter-pill").forEach(btn => btn.classList.remove("active"));
            button.classList.add("active");
            render();
        });
    });

    $$(".view-btn").forEach(button => {
        button.addEventListener("click", () => {
            currentView = button.dataset.view;
            render();
        });
    });

    /* Delegated actions for task rows and cards */

    document.addEventListener("click", event => {
        const button = event.target.closest("[data-action]");
        if (!button) return;

        const action = button.dataset.action;
        const id = button.dataset.id;

        if (action === "details") openDetails(id);
        if (action === "edit") {
            const task = findTask(id);
            if (task) {
                closeDrawer();
                openModal(task);
            }
        }
        if (action === "delete") deleteTask(id);
    });

    document.addEventListener("change", event => {
        const checkbox = event.target.closest('[data-action="complete"]');
        if (checkbox) toggleComplete(checkbox.dataset.id, checkbox.checked);
    });

    /* =========================================
       INITIALIZE
    ========================================= */

    function initialize() {
        tasks = readTasks();

        // Give older records stable IDs without replacing their existing data.
        let changed = false;
        tasks.forEach(task => {
            if (!task.id) {
                task.id = makeId();
                changed = true;
            }
        });

        if (changed) saveTasks();

        render();
        setupDragDrop();
    }

    // Rebuild drag listeners after each render.
    const originalRender = render;
    render = function() {
        originalRender();
        setupDragDrop();
        enableTilt();
    };

    initialize();

    // Reflect updates made by other TaskOptic pages or browser tabs.
    window.addEventListener("storage", event => {
        if (event.key === STORAGE_KEY) {
            tasks = readTasks();
            render();
        }
    });

})();
