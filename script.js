const STORAGE_KEYS = {
	activities: "ikramfit_activities",
	goals: "ikramfit_goals",
	theme: "ikramfit_theme",
 	streak: "ikramfit_streak",
 	mood: "ikramfit_mood",
};

function formatDate(date) {
	const options = { weekday: "long", day: "numeric", month: "long", year: "numeric" };
	return date.toLocaleDateString("id-ID", options);
}

function formatTime(date) {
	return date.toLocaleTimeString("id-ID", {
		hour: "2-digit",
		minute: "2-digit",
	});
}

function showToast(message) {
	const toast = document.getElementById("toast");
	if (!toast) return;
	toast.textContent = message;
	toast.classList.add("show");
	clearTimeout(showToast._timeoutId);
	showToast._timeoutId = setTimeout(() => {
		toast.classList.remove("show");
	}, 2200);
}

function loadFromStorage(key, fallback) {
	try {
		const raw = localStorage.getItem(key);
		if (!raw) return fallback;
		return JSON.parse(raw);
	} catch (e) {
		return fallback;
	}
}

function saveToStorage(key, value) {
	try {
		localStorage.setItem(key, JSON.stringify(value));
	} catch (e) {
		console.error("Failed to save to storage", e);
	}
}

function initDateDisplay() {
	const el = document.getElementById("todayDate");
	if (!el) return;
	el.textContent = formatDate(new Date());
}

function initTheme() {
	const savedTheme = loadFromStorage(STORAGE_KEYS.theme, "dark");
	if (savedTheme === "light") {
		document.body.classList.add("light");
	}

	const toggle = document.getElementById("themeToggle");
	if (!toggle) return;
	toggle.addEventListener("click", () => {
		document.body.classList.toggle("light");
		const isLight = document.body.classList.contains("light");
		saveToStorage(STORAGE_KEYS.theme, isLight ? "light" : "dark");
	});
}

function initChips() {
	const chipsContainer = document.getElementById("activityChips");
	const hiddenInput = document.getElementById("activityType");
	const repsInput = document.getElementById("reps");
	const setsInput = document.getElementById("sets");
	const repsSetsGroup = document.getElementById("repsSetsGroup");
	if (!chipsContainer || !hiddenInput) return;

	const repsTypes = ["Kekuatan", "Push Up", "Sit Up", "Pull Up", "HIIT"];

	const updateRepsVisibility = (type) => {
		if (!repsSetsGroup || !repsInput || !setsInput) return;
		const shouldShow = repsTypes.includes(type);
		if (!shouldShow) {
			repsInput.value = "";
			setsInput.value = "";
			repsSetsGroup.classList.add("reps-sets-hidden");
		} else {
			repsSetsGroup.classList.remove("reps-sets-hidden");
		}
	};

	updateRepsVisibility(hiddenInput.value || "Cardio");

	chipsContainer.addEventListener("click", (event) => {
		const chip = event.target.closest(".chip");
		if (!chip) return;

		chipsContainer.querySelectorAll(".chip").forEach((c) => c.classList.remove("active"));
		chip.classList.add("active");
		const value = chip.getAttribute("data-value") || "Cardio";
		hiddenInput.value = value;
		updateRepsVisibility(value);
	});
}

function getGoals() {
	const goals = loadFromStorage(STORAGE_KEYS.goals, null);
	if (goals) return goals;

	const defaultGoals = {
		calories: 2200,
		steps: 8000,
		minutes: 45,
	};
	saveToStorage(STORAGE_KEYS.goals, defaultGoals);
	return defaultGoals;
}

function setGoalInputs(goals) {
	const caloriesInput = document.getElementById("goalCalories");
	const stepsInput = document.getElementById("goalSteps");
	const minutesInput = document.getElementById("goalMinutes");
	if (!caloriesInput || !stepsInput || !minutesInput) return;

	caloriesInput.value = goals.calories;
	stepsInput.value = goals.steps;
	minutesInput.value = goals.minutes;
}

function sumActivities(activities) {
	return activities.reduce(
		(acc, item) => {
			acc.calories += item.calories;
			acc.steps += item.steps;
			acc.minutes += item.duration;
			return acc;
		},
		{ calories: 0, steps: 0, minutes: 0 }
	);
}

function updateSummary(activities, goals) {
	const totals = sumActivities(activities);

	const caloriesCurrent = document.getElementById("caloriesCurrent");
	const caloriesGoal = document.getElementById("caloriesGoal");
	const stepsCurrent = document.getElementById("stepsCurrent");
	const stepsGoal = document.getElementById("stepsGoal");
	const minutesCurrent = document.getElementById("minutesCurrent");
	const minutesGoal = document.getElementById("minutesGoal");

	if (
		!caloriesCurrent ||
		!caloriesGoal ||
		!stepsCurrent ||
		!stepsGoal ||
		!minutesCurrent ||
		!minutesGoal
	) {
		return;
	}

	caloriesCurrent.textContent = totals.calories;
	caloriesGoal.textContent = goals.calories;
	stepsCurrent.textContent = totals.steps;
	stepsGoal.textContent = goals.steps;
	minutesCurrent.textContent = totals.minutes;
	minutesGoal.textContent = goals.minutes;

	const goalPercents = [
		totals.calories / Math.max(goals.calories, 1),
		totals.steps / Math.max(goals.steps, 1),
		totals.minutes / Math.max(goals.minutes, 1),
	];
	const avgPercent = Math.max(0, Math.min(1.2, goalPercents.reduce((a, b) => a + b, 0) / 3));
	const percentNum = Math.round(Math.min(100, avgPercent * 100));
	const caloriesPercent = Math.min(1.2, goalPercents[0]);
	const stepsPercent = Math.min(1.2, goalPercents[1]);
	const minutesPercent = Math.min(1.2, goalPercents[2]);

	const ring = document.querySelector(".progress-ring");
	const ringMain = ring?.querySelector(".ring-main");
	const ringCalories = ring?.querySelector(".ring-calories");
	const ringSteps = ring?.querySelector(".ring-steps");
	const ringMinutes = ring?.querySelector(".ring-minutes");
	const ringDot = ring?.querySelector(".ring-dot");
	const ringPercentText = document.getElementById("ringPercent");
	const ringLabel = document.getElementById("ringLabel");
	const overallTag = document.getElementById("overallTag");
	if (ring && ringMain && ringPercentText) {
		const updateCircle = (circle, radius, value01) => {
			if (!circle) return;
			const safe = Math.max(0, Math.min(1, value01));
			const circumference = 2 * Math.PI * radius;
			const offset = circumference - safe * circumference;
			circle.style.strokeDasharray = `${circumference.toFixed(2)}`;
			circle.style.strokeDashoffset = `${offset.toFixed(2)}`;
		};

		updateCircle(ringMain, 52, percentNum / 100);
		updateCircle(ringCalories, 44, caloriesPercent);
		updateCircle(ringSteps, 36, stepsPercent);
		updateCircle(ringMinutes, 28, minutesPercent);
		ring.setAttribute("data-progress", String(percentNum));
		ringPercentText.textContent = `${percentNum}%`;
		if (ringLabel) {
			if (percentNum === 0) {
				ringLabel.textContent = "Belum ada aktivitas";
			} else if (percentNum < 40) {
				ringLabel.textContent = "Pemanasan yang baik";
			} else if (percentNum < 80) {
				ringLabel.textContent = "On track, lanjutkan";
			} else if (percentNum < 100) {
				ringLabel.textContent = "Hampir sampai, gas sedikit lagi";
			} else {
				ringLabel.textContent = "Target hari ini tercapai";
			}
		}
		if (overallTag) {
			if (percentNum === 0) overallTag.textContent = "Siap bergerak";
			else if (percentNum < 40) overallTag.textContent = "Baru mulai";
			else if (percentNum < 80) overallTag.textContent = "Sedang on track";
			else if (percentNum < 100) overallTag.textContent = "Hampir selesai";
			else overallTag.textContent = "Selesai 🎉";
		}
		if (ringDot) {
			const angle = (percentNum / 100) * 360;
			// Radius kira-kira sama dengan cincin utama (52) dikurangi sedikit agar pas di tepi dalam SVG 120x120
			const radius = 52;
			ringDot.style.transform = `translate(-50%, -50%) rotate(${angle}deg) translate(0, -${radius}px)`;
		}
	}
}

function getActivities() {
	const activities = loadFromStorage(STORAGE_KEYS.activities, []);
	if (!Array.isArray(activities)) return [];

	return activities.map((item) => ({
		...item,
		date: new Date(item.date),
	}));
}

function storeActivities(activities) {
	const toStore = activities.map((item) => ({
		...item,
		date: item.date.toISOString(),
	}));
	saveToStorage(STORAGE_KEYS.activities, toStore);
}

function renderActivities(activities, filter = "today") {
	const list = document.getElementById("activityList");
	const emptyState = document.getElementById("emptyState");
	if (!list || !emptyState) return;

	const now = new Date();
	let filtered = activities;
	if (filter === "today") {
		filtered = activities.filter((a) => {
			const d = a.date;
			return (
				d.getDate() === now.getDate() &&
				d.getMonth() === now.getMonth() &&
				d.getFullYear() === now.getFullYear()
			);
		});
	} else if (filter === "week") {
		const weekAgo = new Date();
		weekAgo.setDate(now.getDate() - 6);
		filtered = activities.filter((a) => a.date >= weekAgo && a.date <= now);
	}

	list.innerHTML = "";
	if (filtered.length === 0) {
		emptyState.style.display = "flex";
		updateStreakDisplay(activities);
		return;
	}

	emptyState.style.display = "none";
	filtered
		.slice()
		.sort((a, b) => b.date - a.date)
		.forEach((item, index) => {
			const li = document.createElement("li");
			li.className = "activity-item";

			const intensityClass =
				item.intensity === "high"
					? "intensity-high"
					: item.intensity === "medium"
					? "intensity-medium"
					: "intensity-low";

			const repsText = item.reps && item.reps > 0 ? `${item.reps} rep` : null;
			const setsText = item.sets && item.sets > 0 ? `${item.sets} set` : null;
			const repsSetsLabel = repsText || setsText ? `${repsText || ""}${
					repsText && setsText ? " · " : ""
				}${setsText || ""}` : null;

			li.innerHTML = `
				<div class="activity-main">
					<div class="activity-title-row">
						<span class="activity-title">${item.type}</span>
						<span class="intensity-pill ${intensityClass}">${
							item.intensity === "high"
								? "Tinggi"
								: item.intensity === "medium"
								? "Sedang"
								: "Rendah"
						}</span>
					</div>
					<span class="activity-meta">${item.duration} menit · ${item.calories} kkal$${
						repsSetsLabel ? ` · ${repsSetsLabel}` : ""
					}</span>
				</div>
				<div class="activity-stats">
					<span class="stat-pill">Langkah: ${item.steps || 0}</span>
					<span class="stat-pill">Perkiraan: ${item.note || "-"}</span>
				</div>
				<div class="activity-time">${formatTime(item.date)}</div>
			`;

			const deleteBtn = document.createElement("button");
			deleteBtn.className = "delete-button";
			deleteBtn.textContent = "Hapus";
			deleteBtn.addEventListener("click", () => {
				const idx = activities.indexOf(item);
				if (idx !== -1) {
					activities.splice(idx, 1);
					storeActivities(activities);
					const goals = getGoals();
					updateSummary(activities, goals);
					const filterSelect = document.getElementById("filterSelect");
					renderActivities(activities, filterSelect ? filterSelect.value : "today");
					showToast("Aktivitas dihapus");
				}
			});
			li.appendChild(deleteBtn);

			list.appendChild(li);
		});
}

function initForms() {
	const activityForm = document.getElementById("activityForm");
	const goalFormButton = document.getElementById("saveGoals");
	const filterSelect = document.getElementById("filterSelect");
	const clearButton = document.getElementById("clearActivities");

	if (!activityForm) return;

	let activities = getActivities();
	const goals = getGoals();
	setGoalInputs(goals);
	updateSummary(activities, goals);
	renderActivities(activities, filterSelect ? filterSelect.value : "today");
	initStreakAndMood(activities);

	activityForm.addEventListener("submit", (e) => {
		e.preventDefault();

		const typeInput = document.getElementById("activityType");
		const durationInput = document.getElementById("duration");
		const intensityInput = document.getElementById("intensity");
		const caloriesInput = document.getElementById("calories");
		const stepsInput = document.getElementById("steps");
		const repsInput = document.getElementById("reps");
		const setsInput = document.getElementById("sets");

		if (!typeInput || !durationInput || !intensityInput || !caloriesInput || !stepsInput) return;

		const type = typeInput.value || "Latihan";
		const duration = Number(durationInput.value) || 0;
		const intensity = intensityInput.value || "medium";
		const calories = Number(caloriesInput.value) || 0;
		const steps = Number(stepsInput.value) || 0;
		const reps = repsInput ? Number(repsInput.value) || 0 : 0;
		const sets = setsInput ? Number(setsInput.value) || 0 : 0;

		if (duration <= 0 || calories <= 0) {
			showToast("Durasi dan kalori harus lebih dari 0");
			return;
		}

		const note = `${intensity === "high" ? "Intens" : intensity === "medium" ? "Normal" : "Ringan"}`;

		const activity = {
			id: Date.now(),
			type,
			duration,
			intensity,
			calories,
			steps,
			reps,
			sets,
			note,
			date: new Date(),
		};

		activities.push(activity);
		storeActivities(activities);

		const goalsNow = getGoals();
		updateSummary(activities, goalsNow);
		renderActivities(activities, filterSelect ? filterSelect.value : "today");
		updateStreakAfterAdd(activity);

		activityForm.reset();
		durationInput.value = "30";
		caloriesInput.value = "200";

		const chipsContainer = document.getElementById("activityChips");
		const typeHidden = document.getElementById("activityType");
		if (chipsContainer && typeHidden) {
			chipsContainer.querySelectorAll(".chip").forEach((chip, index) => {
				chip.classList.toggle("active", index === 0);
			});
			typeHidden.value = "Cardio";
		}

		showToast("Aktivitas berhasil ditambahkan");
	});

	if (goalFormButton) {
		goalFormButton.addEventListener("click", () => {
			const caloriesInput = document.getElementById("goalCalories");
			const stepsInput = document.getElementById("goalSteps");
			const minutesInput = document.getElementById("goalMinutes");

			if (!caloriesInput || !stepsInput || !minutesInput) return;

			const newGoals = {
				calories: Math.max(500, Number(caloriesInput.value) || 500),
				steps: Math.max(1000, Number(stepsInput.value) || 1000),
				minutes: Math.max(10, Number(minutesInput.value) || 10),
			};

			saveToStorage(STORAGE_KEYS.goals, newGoals);
			updateSummary(activities, newGoals);
			showToast("Target harian diperbarui");
		});
	}

	if (filterSelect) {
		filterSelect.addEventListener("change", () => {
			renderActivities(activities, filterSelect.value);
		});
	}

	if (clearButton) {
		clearButton.addEventListener("click", () => {
			if (!activities.length) {
				showToast("Tidak ada aktivitas untuk dihapus");
				return;
			}
			if (!confirm("Hapus semua aktivitas yang tersimpan?")) return;
			activities = [];
			storeActivities(activities);
			const goalsNow = getGoals();
			updateSummary(activities, goalsNow);
			renderActivities(activities, filterSelect ? filterSelect.value : "today");
			showToast("Semua aktivitas telah dihapus");
		});
	}
}

document.addEventListener("DOMContentLoaded", () => {
	initDateDisplay();
	initTheme();
	initChips();
	initForms();
});

function initStreakAndMood(activities) {
	const streakDisplay = document.getElementById("streakDisplay");
	const streakTag = document.getElementById("streakTag");
	const moodSelect = document.getElementById("moodSelect");
	if (!streakDisplay || !streakTag) return;

	const storedStreak = loadFromStorage(STORAGE_KEYS.streak, {
		count: 0,
		lastDate: null,
	});
	updateStreakDisplay(activities, storedStreak);

	if (moodSelect) {
		const storedMood = loadFromStorage(STORAGE_KEYS.mood, null);
		if (storedMood && storedMood.value && storedMood.date === new Date().toDateString()) {
			moodSelect.value = storedMood.value;
		}
		moodSelect.addEventListener("change", () => {
			const toStore = {
				value: moodSelect.value,
				date: new Date().toDateString(),
			};
			saveToStorage(STORAGE_KEYS.mood, toStore);
			showToast("Mood hari ini tersimpan");
		});
	}
}

function calculateStreak(activities, existingStreak) {
	if (!Array.isArray(activities) || activities.length === 0) {
		return {
			count: 0,
			lastDate: null,
		};
	}

	const byDate = new Set(
		activities.map((a) => a.date.toDateString())
	);
	let streakCount = 0;
	let current = new Date();
	while (byDate.has(current.toDateString())) {
		streakCount += 1;
		current.setDate(current.getDate() - 1);
	}
	return {
		count: streakCount,
		lastDate: new Date().toDateString(),
	};
}

function updateStreakDisplay(activities, overrideStreak) {
	const streakDisplay = document.getElementById("streakDisplay");
	const streakTag = document.getElementById("streakTag");
	if (!streakDisplay || !streakTag) return;

	const storedStreak = overrideStreak || loadFromStorage(STORAGE_KEYS.streak, {
		count: 0,
		lastDate: null,
	});
	const streak = calculateStreak(activities, storedStreak);
	const count = streak.count || 0;
	streakDisplay.value = `${count} hari berturut-turut`;
	streakTag.textContent = count > 0 ? `Hari ke-${count}` : "Belum ada streak";
	saveToStorage(STORAGE_KEYS.streak, streak);
}

function updateStreakAfterAdd(activity) {
	const activities = getActivities();
	updateStreakDisplay(activities);
}

