
/* =========================================
   TASKOPTIC - RECYCLE BIN
========================================= */

const TASK_STORAGE_KEY = "taskoptic-tasks";

const deletedTasksList = document.getElementById("deleted-tasks-list");
const emptyState = document.getElementById("empty-state");
const searchInput = document.getElementById("search-deleted");
const categoryFilter = document.getElementById("category-filter");
const sortFilter = document.getElementById("sort-filter");
const emptyBinButton = document.getElementById("empty-bin-btn");

let deletedTasks = [];

/* STORAGE */

function getTasks() {
    try {
        const storedTasks = JSON.parse(
            localStorage.getItem(TASK_STORAGE_KEY)
        );

        return Array.isArray(storedTasks) ? storedTasks : [];
    } catch (error) {
        console.error("Unable to read tasks:", error);
        return [];
    }
}

function saveTasks(tasks) {
    localStorage.setItem(TASK_STORAGE_KEY, JSON.stringify(tasks));
}

/* DELETED TASK CHECK */

function isDeleted(task) {
    return task.isDeleted === true ||
        Boolean(task.deletedAt);
}

function getDeletedDate(task) {
    const date = task.deletedAt || task.updatedAt || task.createdAt;

    if (!date) return null;

    const parsedDate = new Date(date);

    return Number.isNaN(parsedDate.getTime()) ? null : parsedDate;
}

function formatDate(date) {
    if (!date) return "Date unavailable";

    return date.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });
}

/* LOAD */

function loadRecycleBin() {
    const allTasks = getTasks();

    deletedTasks = allTasks.filter(isDeleted);

    updateStatistics();
    renderDeletedTasks();
}

/* STATISTICS */

function updateStatistics() {
    document.getElementById("deleted-count").textContent =
        deletedTasks.length;

    document.getElementById("restore-count").textContent =
        deletedTasks.length;
}

/* FILTER AND SORT */

function getFilteredTasks() {
    let filtered = [...deletedTasks];

    const searchTerm = searchInput.value.toLowerCase().trim();
    const category = categoryFilter.value;
    const sort = sortFilter.value;

    if (searchTerm) {
        filtered = filtered.filter(task =>
            String(task.title || task.name || "")
                .toLowerCase()
                .includes(searchTerm)
        );
    }

    if (category !== "all") {
        filtered = filtered.filter(task =>
            String(task.category || "").toLowerCase() ===
            category.toLowerCase()
        );
    }

    if (sort === "newest") {
        filtered.sort((a, b) =>
            (getDeletedDate(b)?.getTime() || 0) -
            (getDeletedDate(a)?.getTime() || 0)
        );
    } else if (sort === "oldest") {
        filtered.sort((a, b) =>
            (getDeletedDate(a)?.getTime() || 0) -
            (getDeletedDate(b)?.getTime() || 0)
        );
    } else if (sort === "az") {
        filtered.sort((a, b) =>
            String(a.title || a.name || "").localeCompare(
                String(b.title || b.name || "")
            )
        );
    }

    return filtered;
}

/* RENDER */

function renderDeletedTasks() {
    const filteredTasks = getFilteredTasks();

    deletedTasksList.innerHTML = "";

    document.getElementById("result-count").textContent =
        `${filteredTasks.length} ${filteredTasks.length === 1 ? "task" : "tasks"}`;

    if (filteredTasks.length === 0) {
        emptyState.classList.add("visible");
        deletedTasksList.style.display = "none";

        if (deletedTasks.length === 0) {
            emptyState.querySelector("h3").textContent =
                "Your Recycle Bin is empty";

            emptyState.querySelector("p").textContent =
                "Tasks you delete will appear here. You can restore them anytime.";
        } else {
            emptyState.querySelector("h3").textContent =
                "No matching tasks found";

            emptyState.querySelector("p").textContent =
                "Try changing your search or filters.";
        }

        return;
    }

    emptyState.classList.remove("visible");
    deletedTasksList.style.display = "flex";

    filteredTasks.forEach(task => {
        const taskId = String(task.id);

        const taskElement = document.createElement("div");
        taskElement.className = "deleted-task";

        const main = document.createElement("div");
        main.className = "deleted-task-main";

        const icon = document.createElement("div");
        icon.className = "deleted-task-icon";
        icon.textContent = "▣";

        const details = document.createElement("div");
        details.className = "deleted-task-details";

        const title = document.createElement("h3");
        title.textContent = task.title || task.name || "Untitled Task";

        const meta = document.createElement("div");
        meta.className = "deleted-task-meta";

        const category = document.createElement("span");
        category.className = "task-category";
        category.textContent = task.category || "Uncategorized";

        const deletedDate = document.createElement("span");
        deletedDate.textContent =
            `Deleted: ${formatDate(getDeletedDate(task))}`;

        meta.append(category, deletedDate);
        details.append(title, meta);
        main.append(icon, details);

        const actions = document.createElement("div");
        actions.className = "deleted-task-actions";

        const restoreButton = document.createElement("button");
        restoreButton.className = "restore-btn";
        restoreButton.textContent = "↶ Restore";
        restoreButton.addEventListener("click", () => restoreTask(taskId));

        const deleteButton = document.createElement("button");
        deleteButton.className = "permanent-delete-btn";
        deleteButton.textContent = "Delete Permanently";
        deleteButton.addEventListener("click", () =>
            permanentlyDeleteTask(taskId)
        );

        actions.append(restoreButton, deleteButton);
        taskElement.append(main, actions);

        deletedTasksList.appendChild(taskElement);
    });
}

/* RESTORE */

function restoreTask(taskId) {
    const confirmed = confirm("Restore this task to My Tasks?");

    if (!confirmed) return;

    const allTasks = getTasks();

    const updatedTasks = allTasks.map(task => {
        if (String(task.id) === taskId) {
            const restoredTask = { ...task };

            delete restoredTask.deletedAt;
            restoredTask.isDeleted = false;

            return restoredTask;
        }

        return task;
    });

    saveTasks(updatedTasks);
    loadRecycleBin();
}

/* PERMANENT DELETE */

function permanentlyDeleteTask(taskId) {
    const confirmed = confirm(
        "Permanently delete this task? This action cannot be undone."
    );

    if (!confirmed) return;

    const updatedTasks = getTasks().filter(
        task => String(task.id) !== taskId
    );

    saveTasks(updatedTasks);
    loadRecycleBin();
}

/* EMPTY BIN */

function emptyRecycleBin() {
    if (deletedTasks.length === 0) {
        alert("Your Recycle Bin is already empty.");
        return;
    }

    const confirmed = confirm(
        "Permanently delete all tasks in the Recycle Bin? This cannot be undone."
    );

    if (!confirmed) return;

    const remainingTasks = getTasks().filter(task => !isDeleted(task));

    saveTasks(remainingTasks);
    loadRecycleBin();
}

/* EVENTS */

searchInput.addEventListener("input", renderDeletedTasks);
categoryFilter.addEventListener("change", renderDeletedTasks);
sortFilter.addEventListener("change", renderDeletedTasks);
emptyBinButton.addEventListener("click", emptyRecycleBin);

/* INITIALIZE */

loadRecycleBin();

// Sync when tasks change in another tab
window.addEventListener("storage", event => {
    if (event.key === TASK_STORAGE_KEY) {
        loadRecycleBin();
    }
});
