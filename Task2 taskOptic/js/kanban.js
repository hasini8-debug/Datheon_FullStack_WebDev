/* =========================================
   TASKOPTIC - KANBAN BOARD
========================================= */

const TASK_STORAGE_KEY = "taskoptic-tasks";

const statuses = ["todo", "inprogress", "review", "completed"];

const statusLabels = {
    todo: "To Do",
    inprogress: "In Progress",
    review: "Review",
    completed: "Completed"
};

let tasks = [];
let draggedTaskId = null;


/* =========================================
   STORAGE
========================================= */

function loadTasks() {
    try {
        const storedTasks = JSON.parse(
            localStorage.getItem(TASK_STORAGE_KEY) || "[]"
        );

        tasks = Array.isArray(storedTasks) ? storedTasks : [];
    } catch (error) {
        console.error("Unable to load tasks:", error);
        tasks = [];
    }
}

function saveTasks() {
    localStorage.setItem(TASK_STORAGE_KEY, JSON.stringify(tasks));
}


/* =========================================
   TASK HELPERS
========================================= */

function getTaskTitle(task) {
    return task.title || task.name || "Untitled Task";
}

function getTaskDescription(task) {
    return task.description || "";
}

function getTaskCategory(task) {
    const category = task.category || "Personal";

    const normalized = category.toLowerCase();

    if (normalized === "work") return "Work";
    if (normalized === "study") return "Study";

    return "Personal";
}

function getTaskPriority(task) {
    const priority = String(task.priority || "Medium").toLowerCase();

    if (priority === "high") return "High";
    if (priority === "low") return "Low";

    return "Medium";
}

function normalizeStatus(task) {
    const value = String(task.status || "").toLowerCase().replace(/[\s_-]/g, "");

    if (
        value === "completed" ||
        value === "complete" ||
        task.completed === true ||
        task.isCompleted === true
    ) {
        return "completed";
    }

    if (value === "inprogress" || value === "progress") {
        return "inprogress";
    }

    if (value === "review") {
        return "review";
    }

    return "todo";
}

function isDeleted(task) {
    return task.isDeleted === true || Boolean(task.deletedAt);
}

function getDueDate(task) {
    return task.dueDate || "";
}

function formatDate(dateString) {
    if (!dateString) return "No due date";

    const date = new Date(dateString + "T00:00:00");

    if (Number.isNaN(date.getTime())) return "No due date";

    return date.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short"
    });
}

function isOverdue(task) {
    const dueDate = getDueDate(task);

    if (!dueDate || normalizeStatus(task) === "completed") {
        return false;
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const due = new Date(dueDate + "T00:00:00");

    return due < today;
}

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return entities[character];
    });
}


/* =========================================
   RENDER BOARD
========================================= */

function renderBoard() {
    const search = document
        .getElementById("taskSearch")
        .value.toLowerCase()
        .trim();

    const category = document.getElementById("categoryFilter").value;
    const priority = document.getElementById("priorityFilter").value;

    const activeTasks = tasks.filter(task => !isDeleted(task));

    const filteredTasks = activeTasks.filter(task => {
        const matchesSearch =
            getTaskTitle(task).toLowerCase().includes(search) ||
            getTaskDescription(task).toLowerCase().includes(search);

        const matchesCategory =
            category === "all" || getTaskCategory(task) === category;

        const matchesPriority =
            priority === "all" || getTaskPriority(task) === priority;

        return matchesSearch && matchesCategory && matchesPriority;
    });

    statuses.forEach(status => {
        const column = document.querySelector(
            `.task-list[data-status="${status}"]`
        );

        const columnTasks = filteredTasks.filter(
            task => normalizeStatus(task) === status
        );

        column.innerHTML = "";

        const count = document.querySelector(
            `.kanban-column[data-status="${status}"] .column-count`
        );

        count.textContent = columnTasks.length;

        if (columnTasks.length === 0) {
            column.innerHTML = `
                <div class="empty-column">
                    <span>✦</span>
                    <p>No tasks here yet</p>
                </div>
            `;
            return;
        }

        columnTasks.forEach(task => {
            column.appendChild(createTaskCard(task));
        });
    });

    updateSummary(activeTasks);
    setupCardTilt();
}


/* =========================================
   CREATE TASK CARD
========================================= */

function createTaskCard(task) {
    const card = document.createElement("article");

    card.className = "kanban-card";
    card.draggable = true;
    card.dataset.id = task.id;

    const category = getTaskCategory(task);
    const priority = getTaskPriority(task);
    const dueDate = getDueDate(task);

    const categoryClass = category.toLowerCase();
    const priorityClass = priority.toLowerCase();

    const dueDateClass = isOverdue(task) ? "overdue" : "";

    card.innerHTML = `
        <div class="card-top">

            <span class="card-category ${categoryClass}">
                ${escapeHTML(category)}
            </span>

            <div class="card-menu">
                <button
                    type="button"
                    class="edit-task"
                    title="Edit task"
                    aria-label="Edit task"
                >✎</button>

                <button
                    type="button"
                    class="delete-task"
                    title="Move to Recycle Bin"
                    aria-label="Move to Recycle Bin"
                >×</button>
            </div>

        </div>

        <h3>${escapeHTML(getTaskTitle(task))}</h3>

        ${
            getTaskDescription(task)
                ? `<p class="card-description">${escapeHTML(getTaskDescription(task))}</p>`
                : ""
        }

        <div class="card-bottom">

            <span class="card-priority ${priorityClass}">
                ${escapeHTML(priority)} Priority
            </span>

            <span class="card-date ${dueDateClass}">
                ${dueDate ? "◷ " + formatDate(dueDate) : "No due date"}
            </span>

        </div>
    `;

    card.addEventListener("dragstart", handleDragStart);
    card.addEventListener("dragend", handleDragEnd);

    return card;
}


/* =========================================
   SUMMARY
========================================= */

function updateSummary(activeTasks) {
    const total = activeTasks.length;

    const progress = activeTasks.filter(
        task => normalizeStatus(task) === "inprogress"
    ).length;

    const completed = activeTasks.filter(
        task => normalizeStatus(task) === "completed"
    ).length;

    document.getElementById("totalCount").textContent = total;
    document.getElementById("progressCount").textContent = progress;
    document.getElementById("completedCount").textContent = completed;
}


/* =========================================
   DRAG AND DROP
========================================= */

function handleDragStart(event) {
    draggedTaskId = event.currentTarget.dataset.id;

    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", draggedTaskId);

    requestAnimationFrame(() => {
        event.currentTarget.classList.add("dragging");
    });
}

function handleDragEnd(event) {
    event.currentTarget.classList.remove("dragging");

    document.querySelectorAll(".kanban-column").forEach(column => {
        column.classList.remove("drag-over");
    });

    draggedTaskId = null;
}

function setupDropZones() {
    document.querySelectorAll(".kanban-column").forEach(column => {

        column.addEventListener("dragover", event => {
            event.preventDefault();

            event.dataTransfer.dropEffect = "move";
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

            const taskId =
                event.dataTransfer.getData("text/plain") || draggedTaskId;

            const newStatus = column.dataset.status;

            moveTask(taskId, newStatus);
        });

    });
}

function moveTask(taskId, newStatus) {
    if (!statuses.includes(newStatus)) return;

    const task = tasks.find(
        item => String(item.id) === String(taskId)
    );

    if (!task || isDeleted(task)) return;

    task.status = newStatus;
    task.completed = newStatus === "completed";
    task.isCompleted = newStatus === "completed";

    if (newStatus === "completed") {
        task.completedAt = new Date().toISOString();
    } else {
        delete task.completedAt;
    }

    task.updatedAt = new Date().toISOString();

    saveTasks();
    renderBoard();
}


/* =========================================
   3D CARD TILT
========================================= */

function setupCardTilt() {
    const cards = document.querySelectorAll(".kanban-card");

    cards.forEach(card => {
        if (card.dataset.tiltReady) return;

        card.dataset.tiltReady = "true";

        card.addEventListener("pointermove", event => {
            if (event.pointerType === "touch") return;
            if (card.classList.contains("dragging")) return;

            const rect = card.getBoundingClientRect();

            const x = event.clientX - rect.left;
            const y = event.clientY - rect.top;

            const centerX = rect.width / 2;
            const centerY = rect.height / 2;

            const rotateX = ((y - centerY) / centerY) * -4;
            const rotateY = ((x - centerX) / centerX) * 4;

            card.style.transform = `
                perspective(900px)
                rotateX(${rotateX}deg)
                rotateY(${rotateY}deg)
                translateY(-5px)
                scale(1.015)
            `;
        });

        card.addEventListener("pointerleave", () => {
            card.style.transform = "";
        });
    });
}


/* =========================================
   TASK MODAL
========================================= */

const modal = document.getElementById("taskModal");
const taskForm = document.getElementById("taskForm");

const modalTitle = document.getElementById("modalTitle");
const saveTaskBtn = document.getElementById("saveTaskBtn");

function openModal(status = "todo", task = null) {
    taskForm.reset();

    document.getElementById("taskId").value = "";

    if (task) {
        modalTitle.textContent = "Edit Task";
        saveTaskBtn.textContent = "Save Changes";

        document.getElementById("taskId").value = task.id;
        document.getElementById("taskTitle").value = getTaskTitle(task);
        document.getElementById("taskDescription").value =
            getTaskDescription(task);

        document.getElementById("taskCategory").value =
            getTaskCategory(task);

        document.getElementById("taskPriority").value =
            getTaskPriority(task);

        document.getElementById("taskDueDate").value =
            getDueDate(task);

        document.getElementById("taskStatus").value =
            normalizeStatus(task);

    } else {
        modalTitle.textContent = "Create New Task";
        saveTaskBtn.textContent = "Create Task";

        document.getElementById("taskStatus").value = status;
        document.getElementById("taskPriority").value = "Medium";
    }

    modal.classList.add("active");
    document.getElementById("taskTitle").focus();
}

function closeModal() {
    modal.classList.remove("active");
}

document.getElementById("openTaskModal").addEventListener("click", () => {
    openModal();
});

document.getElementById("closeTaskModal").addEventListener("click", closeModal);

document.getElementById("cancelTask").addEventListener("click", closeModal);

modal.addEventListener("click", event => {
    if (event.target === modal) {
        closeModal();
    }
});

document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
        closeModal();
    }
});


/* =========================================
   ADD / EDIT TASK
========================================= */

taskForm.addEventListener("submit", event => {
    event.preventDefault();

    const taskId = document.getElementById("taskId").value;

    const title = document.getElementById("taskTitle").value.trim();
    const description =
        document.getElementById("taskDescription").value.trim();

    const category = document.getElementById("taskCategory").value;
    const priority = document.getElementById("taskPriority").value;
    const dueDate = document.getElementById("taskDueDate").value;
    const status = document.getElementById("taskStatus").value;

    if (!title) return;

    const now = new Date().toISOString();

    if (taskId) {
        const existingTask = tasks.find(
            task => String(task.id) === String(taskId)
        );

        if (!existingTask) return;

        const previousStatus = normalizeStatus(existingTask);

        existingTask.title = title;
        existingTask.description = description;
        existingTask.category = category;
        existingTask.priority = priority;
        existingTask.dueDate = dueDate;
        existingTask.status = status;

        existingTask.completed = status === "completed";
        existingTask.isCompleted = status === "completed";

        if (status === "completed" && previousStatus !== "completed") {
            existingTask.completedAt = now;
        } else if (status !== "completed") {
            delete existingTask.completedAt;
        }

        existingTask.updatedAt = now;

    } else {
        const newTask = {
            id: crypto.randomUUID
                ? crypto.randomUUID()
                : Date.now().toString(),

            title,
            description,
            category,
            priority,
            dueDate,
            status,

            completed: status === "completed",
            isCompleted: status === "completed",

            isDeleted: false,
            createdAt: now,
            updatedAt: now,

            ...(status === "completed" ? { completedAt: now } : {})
        };

        tasks.push(newTask);
    }

    saveTasks();
    renderBoard();
    closeModal();
});


/* =========================================
   CARD ACTIONS
========================================= */

document.getElementById("kanbanBoard").addEventListener("click", event => {

    const card = event.target.closest(".kanban-card");

    if (!card) return;

    const taskId = card.dataset.id;

    const task = tasks.find(
        item => String(item.id) === String(taskId)
    );

    if (!task) return;


    if (event.target.closest(".edit-task")) {
        openModal(normalizeStatus(task), task);
    }


    if (event.target.closest(".delete-task")) {
        const confirmed = confirm(
            "Move this task to the Recycle Bin?"
        );

        if (!confirmed) return;

        task.isDeleted = true;
        task.deletedAt = new Date().toISOString();

        saveTasks();
        renderBoard();
    }

});


/* =========================================
   COLUMN QUICK ADD
========================================= */

document.querySelectorAll("[data-add-status]").forEach(button => {
    button.addEventListener("click", () => {
        openModal(button.dataset.addStatus);
    });
});


/* =========================================
   SEARCH AND FILTERS
========================================= */

document.getElementById("taskSearch").addEventListener(
    "input",
    renderBoard
);

document.getElementById("categoryFilter").addEventListener(
    "change",
    renderBoard
);

document.getElementById("priorityFilter").addEventListener(
    "change",
    renderBoard
);


/* =========================================
   INITIALIZE
========================================= */

loadTasks();
setupDropZones();
renderBoard();

// Sync when tasks change in another tab
window.addEventListener("storage", event => {
    if (event.key === TASK_STORAGE_KEY) {
        loadTasks();
        renderBoard();
    }
});