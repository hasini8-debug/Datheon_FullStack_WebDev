
/* =========================================
   TASKOPTIC - PRODUCTIVITY
========================================= */

const TASK_STORAGE_KEY = "taskoptic-tasks";
const SETTINGS_STORAGE_KEY = "taskoptic-settings";

let allTasks = [];
let activeTasks = [];
let completedTasks = [];

/* =========================================
   STORAGE
========================================= */

function getStoredTasks() {
    try {
        const data = JSON.parse(localStorage.getItem(TASK_STORAGE_KEY));
        return Array.isArray(data) ? data : [];
    } catch (error) {
        console.error("Unable to load tasks:", error);
        return [];
    }
}

function getSettings() {
    try {
        return JSON.parse(localStorage.getItem(SETTINGS_STORAGE_KEY)) || {};
    } catch {
        return {};
    }
}

function isDeleted(task) {
    return task.isDeleted === true || Boolean(task.deletedAt);
}

function isCompleted(task) {
    return task.completed === true ||
        task.isCompleted === true ||
        task.status === "completed" ||
        task.status === "Completed";
}

function getCompletionDate(task) {
    const date = task.completedAt || task.updatedAt || task.dueDate;

    if (!date) return null;

    const parsed = new Date(date);

    return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function getGoalTarget() {
    const settings = getSettings();
    const goal = Number(settings.dailyGoal);

    return Number.isFinite(goal) && goal > 0 ? goal : 5;
}

/* =========================================
   DATE HELPERS
========================================= */

function startOfDay(date) {
    const result = new Date(date);
    result.setHours(0, 0, 0, 0);
    return result;
}

function getMonday(date) {
    const result = startOfDay(date);
    const day = result.getDay();

    result.setDate(result.getDate() - (day === 0 ? 6 : day - 1));

    return result;
}

function sameDay(first, second) {
    return first && second &&
        first.getFullYear() === second.getFullYear() &&
        first.getMonth() === second.getMonth() &&
        first.getDate() === second.getDate();
}

function getTasksCompletedOn(date) {
    return completedTasks.filter(task => {
        const completedDate = getCompletionDate(task);
        return sameDay(completedDate, date);
    }).length;
}

/* =========================================
   INITIALIZE
========================================= */

function initializeProductivity() {
    allTasks = getStoredTasks();

    activeTasks = allTasks.filter(task => !isDeleted(task));

    completedTasks = activeTasks.filter(isCompleted);

    updateOverview();
    updateGauge();
    renderWeeklyChart();
    renderCategoryBreakdown();
    renderMonthlyChart();
    renderDailyGoal();
    renderStreak();
    renderAchievements();
}

/* =========================================
   OVERVIEW STATISTICS
========================================= */

function updateOverview() {
    const total = activeTasks.length;
    const completed = completedTasks.length;
    const pending = total - completed;

    const percentage = total > 0
        ? Math.round((completed / total) * 100)
        : 0;

    animateNumber("completed-count", completed);
    animateNumber("pending-count", pending);

    const weeklyStart = getMonday(new Date());
    const weeklyEnd = new Date(weeklyStart);
    weeklyEnd.setDate(weeklyEnd.getDate() + 7);

    const weeklyCompleted = completedTasks.filter(task => {
        const date = getCompletionDate(task);

        return date && date >= weeklyStart && date < weeklyEnd;
    }).length;

    animateNumber("weekly-count", weeklyCompleted);

    document.getElementById("current-period").textContent =
        "This week";
}

/* =========================================
   ANIMATED NUMBER
========================================= */

function animateNumber(elementId, target) {
    const element = document.getElementById(elementId);

    if (!element) return;

    const duration = 1100;
    const startTime = performance.now();

    function update(currentTime) {
        const progress = Math.min(
            (currentTime - startTime) / duration,
            1
        );

        const eased = 1 - Math.pow(1 - progress, 4);
        const value = Math.round(target * eased);

        element.textContent = value;

        if (progress < 1) {
            requestAnimationFrame(update);
        }
    }

    requestAnimationFrame(update);
}

/* =========================================
   SEMI-CIRCLE GAUGE
========================================= */

function updateGauge() {
    const total = activeTasks.length;
    const completed = completedTasks.length;

    const percentage = total > 0
        ? Math.round((completed / total) * 100)
        : 0;

    const gauge = document.querySelector(".gauge-progress");
    const glow = document.querySelector(".gauge-glow");
    const percentageText = document.getElementById("gauge-percentage");

    const circumference = 2 * Math.PI * 125 / 2;

    gauge.style.strokeDasharray = circumference;
    gauge.style.strokeDashoffset = circumference;

    glow.style.strokeDasharray = circumference;
    glow.style.strokeDashoffset = circumference;

    percentageText.textContent = "0%";

    requestAnimationFrame(() => {
        requestAnimationFrame(() => {
            const offset = circumference -
                (percentage / 100) * circumference;

            gauge.style.strokeDashoffset = offset;
            glow.style.strokeDashoffset = offset;
            glow.classList.add("animate");

            animateGaugePercentage(percentage);
        });
    });
}

function animateGaugePercentage(target) {
    const element = document.getElementById("gauge-percentage");

    const duration = 1900;
    const startTime = performance.now();

    function update(currentTime) {
        const progress = Math.min(
            (currentTime - startTime) / duration,
            1
        );

        const eased = 1 - Math.pow(1 - progress, 4);

        element.textContent =
            `${Math.round(target * eased)}%`;

        if (progress < 1) {
            requestAnimationFrame(update);
        }
    }

    requestAnimationFrame(update);
}

/* =========================================
   WEEKLY ACTIVITY CHART
========================================= */

function renderWeeklyChart() {
    const chart = document.getElementById("weekly-chart");

    chart.innerHTML = "";

    const monday = getMonday(new Date());
    const today = startOfDay(new Date());

    const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

    const values = days.map((day, index) => {
        const date = new Date(monday);
        date.setDate(monday.getDate() + index);

        return {
            day,
            date,
            count: getTasksCompletedOn(date),
            isToday: sameDay(date, today)
        };
    });

    const max = Math.max(...values.map(item => item.count), 1);

    values.forEach(item => {
        const height = (item.count / max) * 100;

        const column = document.createElement("div");
        column.className = `weekly-column ${item.isToday ? "today" : ""}`;

        const value = document.createElement("span");
        value.className = "weekly-value";
        value.textContent = item.count;

        const barArea = document.createElement("div");
        barArea.className = "weekly-bar-area";

        const bar = document.createElement("div");
        bar.className = "weekly-bar";

        barArea.appendChild(bar);

        const label = document.createElement("span");
        label.className = "weekly-day";
        label.textContent = item.day;

        column.append(value, barArea, label);
        chart.appendChild(column);

        requestAnimationFrame(() => {
            bar.style.height = `${height}%`;
        });
    });
}

/* =========================================
   CATEGORY BREAKDOWN
========================================= */

function renderCategoryBreakdown() {
    const container = document.getElementById("category-breakdown");

    container.innerHTML = "";

    const categories = {
        Work: 0,
        Personal: 0,
        Study: 0,
        Other: 0
    };

    completedTasks.forEach(task => {
       const category = String(task.category || "Other").toLowerCase();
        const normalizedCategory =
    category.charAt(0).toUpperCase() + category.slice(1);

        if (categories[normalizedCategory] !== undefined) {
            categories[normalizedCategory]++;
        } else {
            categories.Other++;
        }
    });

    const total = completedTasks.length;

    if (total === 0) {
        container.innerHTML = `
            <div class="category-empty">
                Complete some tasks to see your category breakdown.
            </div>
        `;
        return;
    }

    const categoryClasses = {
        Work: "work",
        Personal: "personal",
        Study: "study",
        Other: "other"
    };

    Object.entries(categories).forEach(([name, count]) => {
        const percentage = Math.round((count / total) * 100);

        const item = document.createElement("div");
        item.className = "category-item";

        item.innerHTML = `
            <div class="category-info">
                <span class="category-name">${name}</span>
                <span class="category-count">
                    ${count} tasks · ${percentage}%
                </span>
            </div>

            <div class="category-track">
                <div class="category-fill ${categoryClasses[name]}"></div>
            </div>
        `;

        container.appendChild(item);

        requestAnimationFrame(() => {
            item.querySelector(".category-fill").style.width =
                `${percentage}%`;
        });
    });
}

/* =========================================
   MONTHLY PRODUCTIVITY
========================================= */

function renderMonthlyChart() {
    const chart = document.getElementById("monthly-chart");

    chart.innerHTML = "";

    const today = new Date();
    const months = [];

    for (let i = 5; i >= 0; i--) {
        const date = new Date(
            today.getFullYear(),
            today.getMonth() - i,
            1
        );

        const count = completedTasks.filter(task => {
            const completedDate = getCompletionDate(task);

            return completedDate &&
                completedDate.getMonth() === date.getMonth() &&
                completedDate.getFullYear() === date.getFullYear();
        }).length;

        months.push({
            label: date.toLocaleDateString("en-IN", {
                month: "short"
            }),
            count
        });
    }

    const max = Math.max(...months.map(item => item.count), 1);

    months.forEach(item => {
        const height = (item.count / max) * 100;

        const column = document.createElement("div");
        column.className = "month-column";

        const value = document.createElement("span");
        value.className = "month-value";
        value.textContent = item.count;

        const barArea = document.createElement("div");
        barArea.className = "month-bar-area";

        const bar = document.createElement("div");
        bar.className = "month-bar";

        barArea.appendChild(bar);

        const label = document.createElement("span");
        label.className = "month-label";
        label.textContent = item.label;

        column.append(value, barArea, label);
        chart.appendChild(column);

        requestAnimationFrame(() => {
            bar.style.height = `${height}%`;
        });
    });
}

/* =========================================
   DAILY GOAL
========================================= */

function renderDailyGoal() {
    const target = getGoalTarget();
    const todayCompleted = getTasksCompletedOn(new Date());

    const percentage = Math.min(
        (todayCompleted / target) * 100,
        100
    );

    document.getElementById("goal-completed").textContent =
        todayCompleted;

    document.getElementById("goal-target").textContent =
        target;

    const progress = document.getElementById("goal-progress");

    requestAnimationFrame(() => {
        progress.style.width = `${percentage}%`;
    });

    const message = document.getElementById("goal-message");

    if (todayCompleted >= target) {
        message.textContent =
            "Amazing! You've reached your daily goal. Keep it up!";
    } else {
        message.textContent =
            `${target - todayCompleted} more task(s) to reach your daily goal.`;
    }
}

/* =========================================
   PRODUCTIVITY STREAK
========================================= */

function getStreak() {
    const completedDates = new Set();

    completedTasks.forEach(task => {
        const date = getCompletionDate(task);

        if (date) {
            completedDates.add(
                startOfDay(date).getTime()
            );
        }
    });

    let streak = 0;
    let current = startOfDay(new Date());

    // A streak can continue from yesterday if nothing
    // has been completed yet today.
    if (!completedDates.has(current.getTime())) {
        current.setDate(current.getDate() - 1);
    }

    while (completedDates.has(current.getTime())) {
        streak++;
        current.setDate(current.getDate() - 1);
    }

    return streak;
}

function renderStreak() {
    const streak = getStreak();

    animateNumber("streak-count", streak);
}

/* =========================================
   ACHIEVEMENTS
========================================= */

function renderAchievements() {
    const container = document.getElementById("achievement-list");

    const totalCompleted = completedTasks.length;
    const streak = getStreak();

    const achievements = [
        {
            icon: "✓",
            title: "First Step",
            description: "Complete your first task",
            unlocked: totalCompleted >= 1
        },
        {
            icon: "✦",
            title: "Getting Things Done",
            description: "Complete 10 tasks",
            unlocked: totalCompleted >= 10
        },
        {
            icon: "⚡",
            title: "Productivity Pro",
            description: "Complete 50 tasks",
            unlocked: totalCompleted >= 50
        },
        {
            icon: "🔥",
            title: "Consistency Champion",
            description: "Maintain a 7-day streak",
            unlocked: streak >= 7
        }
    ];

    container.innerHTML = "";

    achievements.forEach(item => {
        const element = document.createElement("div");

        element.className = `achievement-item ${
            item.unlocked ? "" : "locked"
        }`;

        element.innerHTML = `
            <div class="achievement-icon">${item.icon}</div>
            <div>
                <h3>${item.title}</h3>
                <p>${item.description}</p>
            </div>
        `;

        container.appendChild(element);
    });
}

/* =========================================
   INITIAL LOAD
========================================= */

document.addEventListener("DOMContentLoaded", () => {
    initializeProductivity();

    // Refresh when tasks or settings change in another tab
    window.addEventListener("storage", event => {
        if (
            event.key === TASK_STORAGE_KEY ||
            event.key === SETTINGS_STORAGE_KEY
        ) {
            initializeProductivity();
        }
    });
});
