document.addEventListener("DOMContentLoaded", () => {
    const seedTasks = [
        ["2026-10-01", "Planejamento semanal", "09:00", "work"],
        ["2026-10-02", "Pagar conta de luz", "10:00", "reminder"],
        ["2026-10-03", "Café com a Júlia", "11:30", "personal"],
        ["2026-10-05", "Alinhamento do projeto", "09:30", "meeting"],
        ["2026-10-05", "Enviar proposta", "14:00", "work"],
        ["2026-10-06", "Consulta de rotina", "08:30", "personal"],
        ["2026-10-07", "Revisão do calendário", "09:00", "work"],
        ["2026-10-07", "Comprar materiais", "16:00", "reminder"],
        ["2026-10-08", "Reunião de equipe", "10:00", "meeting"],
        ["2026-10-09", "Prazo do relatório", "17:00", "work"],
        ["2026-10-10", "Caminhada no parque", "08:00", "personal"],
        ["2026-10-12", "Organizar a semana", "09:00", "work"],
        ["2026-10-12", "Ligar para a família", "19:00", "personal"],
        ["2026-10-13", "Pagar internet", "10:00", "reminder"],
        ["2026-10-14", "Apresentação mensal", "14:00", "work"],
        ["2026-10-15", "Revisão de conteúdo", "11:00", "work"],
        ["2026-10-16", "Almoço com a equipe", "12:30", "personal"],
        ["2026-10-17", "Preparar a semana", "10:00", "reminder"],
        ["2026-10-18", "Lançamento do novo projeto Monthbook", "10:00", "work", true],
        ["2026-10-18", "Reunião de alinhamento geral", "14:30", "meeting"],
        ["2026-10-18", "Relatório final", "16:00", "personal"],
        ["2026-10-19", "Revisar prioridades", "09:00", "work"],
        ["2026-10-20", "Consulta odontológica", "11:00", "personal"],
        ["2026-10-21", "Enviar documentos", "15:00", "reminder"],
        ["2026-10-22", "Conversa com o time", "10:30", "meeting"],
        ["2026-10-24", "Feira de sábado", "09:00", "personal"],
        ["2026-10-27", "Fechar entregas do mês", "16:00", "work"],
        ["2026-10-30", "Planejar novembro", "14:00", "reminder"]
    ].map(([date, title, time, category, completed = false], index) => ({
        id: `sample-${index + 1}`,
        date,
        title,
        time,
        category,
        completed
    }));

    const categoryLabels = {
        work: "Trabalho",
        personal: "Pessoal",
        reminder: "Lembrete",
        meeting: "Reunião"
    };

    const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (character) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);

    const dateKey = (date) => {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");
        return `${year}-${month}-${day}`;
    };

    const monthFormatter = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric" });
    const dayFormatter = new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "short" });
    const longDateFormatter = new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

    function formatDate(date, formatter) {
        const value = formatter.format(date);
        return value.charAt(0).toLocaleUpperCase("pt-BR") + value.slice(1).replace(".", "");
    }

    function getProfileInitials(name) {
        return name.trim().split(/\s+/).slice(0, 2).map((part) => part.charAt(0)).join("").toLocaleUpperCase("pt-BR") || "M";
    }

    function initCalendar() {
        const calendarGrid = document.getElementById("calendarGrid");
        if (!calendarGrid) return;

        const storedTasks = localStorage.getItem("monthbook.tasks");
        let tasks = storedTasks === null ? seedTasks : JSON.parse(storedTasks);
        if (!Array.isArray(tasks)) {
            throw new TypeError("Os dados locais da agenda não têm o formato esperado.");
        }

        const savedName = localStorage.getItem("monthbook.name");
        const displayName = savedName && savedName.trim() ? savedName : "Mariana Costa";
        document.getElementById("profileName").textContent = displayName;
        document.querySelectorAll("[data-profile-initials]").forEach((element) => {
            element.textContent = getProfileInitials(displayName);
        });

        let displayedMonth = new Date(2026, 9, 1);
        let selectedDate = new Date(2026, 9, 18);
        let activeView = "calendar";
        const searchInput = document.getElementById("taskSearch");
        const reminderDateInput = document.getElementById("reminderDate");
        const reminderTimeInput = document.getElementById("reminderTime");
        const alarmDialog = document.getElementById("alarmDialog");
        const alarmTitle = document.getElementById("alarmTitle");
        const schedulerStartedAt = Date.now();
        let audioContext = null;
        let activeAlarmTask = null;
        let alarmSoundInterval = null;

        function tasksFor(date) {
            const key = dateKey(date);
            return tasks.filter((task) => task.date === key);
        }

        function saveTasks() {
            localStorage.setItem("monthbook.tasks", JSON.stringify(tasks));
        }

        function activateAlarmAudio() {
            if (!window.AudioContext) return Promise.resolve();
            if (!audioContext) audioContext = new window.AudioContext();
            if (audioContext.state !== "running") {
                return audioContext.resume().catch((error) => console.error("Não foi possível ativar o áudio da agenda.", error));
            }
            return Promise.resolve();
        }

        function playAlarmSound() {
            if (!audioContext || audioContext.state !== "running") return;
            const startAt = audioContext.currentTime;
            [880, 1046, 880].forEach((frequency, index) => {
                const oscillator = audioContext.createOscillator();
                const gain = audioContext.createGain();
                const noteStart = startAt + index * 0.32;
                oscillator.type = "square";
                oscillator.frequency.setValueAtTime(frequency, noteStart);
                gain.gain.setValueAtTime(0.0001, noteStart);
                gain.gain.exponentialRampToValueAtTime(0.9, noteStart + 0.02);
                gain.gain.setValueAtTime(0.9, noteStart + 0.22);
                gain.gain.exponentialRampToValueAtTime(0.0001, noteStart + 0.28);
                oscillator.connect(gain);
                gain.connect(audioContext.destination);
                oscillator.start(noteStart);
                oscillator.stop(noteStart + 0.3);
            });
        }

        function playCompletionSound() {
            if (!audioContext || audioContext.state !== "running") return;
            const startAt = audioContext.currentTime;
            [659, 880].forEach((frequency, index) => {
                const noteStart = startAt + index * 0.12;
                const oscillator = audioContext.createOscillator();
                const gain = audioContext.createGain();
                oscillator.type = "sine";
                oscillator.frequency.setValueAtTime(frequency, noteStart);
                gain.gain.setValueAtTime(0.0001, noteStart);
                gain.gain.exponentialRampToValueAtTime(0.12, noteStart + 0.02);
                gain.gain.exponentialRampToValueAtTime(0.0001, noteStart + 0.22);
                oscillator.connect(gain);
                gain.connect(audioContext.destination);
                oscillator.start(noteStart);
                oscillator.stop(noteStart + 0.24);
            });
        }

        function taskDueTime(task) {
            if (!task || typeof task.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(task.date) ||
                typeof task.time !== "string" || !/^\d{2}:\d{2}$/.test(task.time)) {
                return null;
            }
            const [year, month, day] = task.date.split("-").map(Number);
            const [hours, minutes] = task.time.split(":").map(Number);
            const dueDate = new Date(year, month - 1, day, hours, minutes);
            if (dueDate.getFullYear() !== year || dueDate.getMonth() !== month - 1 ||
                dueDate.getDate() !== day || dueDate.getHours() !== hours || dueDate.getMinutes() !== minutes) {
                return null;
            }
            return dueDate.getTime();
        }

        function startAlarm(task) {
            activeAlarmTask = task;
            alarmTitle.textContent = task.title;
            alarmDialog.showModal();
            playAlarmSound();
            alarmSoundInterval = window.setInterval(playAlarmSound, 1100);
        }

        function checkDueTasks() {
            if (activeAlarmTask) return;
            const now = Date.now();
            const dueTask = tasks.find((task) => {
                if (task.completed || task.alarmDismissed) return false;
                const dueTime = taskDueTime(task);
                return dueTime !== null && dueTime > schedulerStartedAt && dueTime <= now;
            });
            if (dueTask) startAlarm(dueTask);
        }

        document.addEventListener("pointerdown", activateAlarmAudio, { once: true });
        document.addEventListener("keydown", activateAlarmAudio, { once: true });
        alarmDialog.addEventListener("cancel", (event) => event.preventDefault());
        document.getElementById("stopAlarmButton").addEventListener("click", () => {
            if (alarmSoundInterval !== null) {
                window.clearInterval(alarmSoundInterval);
                alarmSoundInterval = null;
            }
            if (activeAlarmTask) {
                activeAlarmTask.alarmDismissed = true;
                saveTasks();
            }
            activeAlarmTask = null;
            alarmDialog.close();
            checkDueTasks();
        });

        function renderCalendar() {
            const monthLabel = formatDate(displayedMonth, monthFormatter);
            document.getElementById("monthHeading").textContent = monthLabel;
            const monthTasks = tasks.filter((task) => {
                const date = new Date(`${task.date}T12:00:00`);
                return date.getFullYear() === displayedMonth.getFullYear() && date.getMonth() === displayedMonth.getMonth();
            });
            document.getElementById("monthTaskSummary").textContent = `${monthTasks.length} ${monthTasks.length === 1 ? "tarefa registrada" : "tarefas registradas"}`;
            document.getElementById("navTaskCount").textContent = String(monthTasks.length);

            const firstDay = new Date(displayedMonth.getFullYear(), displayedMonth.getMonth(), 1);
            const firstWeekday = (firstDay.getDay() + 6) % 7;
            const daysInMonth = new Date(displayedMonth.getFullYear(), displayedMonth.getMonth() + 1, 0).getDate();
            const cellCount = Math.ceil((firstWeekday + daysInMonth) / 7) * 7;
            const gridStart = new Date(displayedMonth.getFullYear(), displayedMonth.getMonth(), 1 - firstWeekday);
            const todayKey = dateKey(new Date());
            const selectedKey = dateKey(selectedDate);

            calendarGrid.innerHTML = Array.from({ length: cellCount }, (_, index) => {
                const day = new Date(gridStart);
                day.setDate(gridStart.getDate() + index);
                const key = dateKey(day);
                const isOutside = day.getMonth() !== displayedMonth.getMonth();
                const dayTasks = tasksFor(day);
                const eventChips = dayTasks.slice(0, 2).map((task) =>
                    `<span class="event-chip ${escapeHtml(task.category)}">${escapeHtml(task.title)}</span>`
                ).join("");
                const moreCount = dayTasks.length > 2 ? `<span class="more-events">+${dayTasks.length - 2} mais</span>` : "";
                const classes = [
                    "calendar-day",
                    isOutside ? "is-outside" : "",
                    key === selectedKey ? "is-selected" : "",
                    key === todayKey ? "is-today" : ""
                ].filter(Boolean).join(" ");
                return `<button class="${classes}" type="button" role="gridcell" data-select-date="${key}" aria-label="${escapeHtml(formatDate(day, longDateFormatter))}" aria-pressed="${key === selectedKey}">
                    <span class="day-number">${day.getDate()}</span>
                    <span class="day-events">${eventChips}${moreCount}</span>
                </button>`;
            }).join("");
        }

        function renderMonthlySummary() {
            const year = displayedMonth.getFullYear();
            const month = displayedMonth.getMonth();
            const monthKey = `${year}-${String(month + 1).padStart(2, "0")}`;
            const firstDay = new Date(year, month, 1);
            const firstWeekday = (firstDay.getDay() + 6) % 7;
            const daysInMonth = new Date(year, month + 1, 0).getDate();
            const weekCount = Math.ceil((firstWeekday + daysInMonth) / 7);
            const weeks = Array.from({ length: weekCount }, () => ({ completed: 0, pending: 0 }));

            tasks.forEach((task) => {
                if (!task || typeof task.date !== "string" || task.date.slice(0, 7) !== monthKey) return;
                const [taskYear, taskMonth, taskDay] = task.date.split("-").map(Number);
                const taskDate = new Date(taskYear, taskMonth - 1, taskDay);
                if (dateKey(taskDate) !== task.date || taskDate.getFullYear() !== year || taskDate.getMonth() !== month) return;
                const weekIndex = Math.floor((firstWeekday + taskDay - 1) / 7);
                if (task.completed) weeks[weekIndex].completed += 1;
                else weeks[weekIndex].pending += 1;
            });

            const totalCompleted = weeks.reduce((total, week) => total + week.completed, 0);
            const totalPending = weeks.reduce((total, week) => total + week.pending, 0);
            const totalTasks = totalCompleted + totalPending;
            const completionRate = totalTasks ? Math.round(totalCompleted / totalTasks * 100) : 0;
            const maxWeekTotal = Math.max(1, ...weeks.map((week) => week.completed + week.pending));
            const monthLabel = formatDate(displayedMonth, monthFormatter);
            const chart = document.getElementById("monthlyChart");

            document.getElementById("monthlySummaryTitle").textContent = `Resumo de ${monthLabel}`;
            document.getElementById("monthlyCompletionRate").textContent = `${completionRate}%`;
            document.getElementById("monthlySummaryCount").textContent = `${totalCompleted} de ${totalTasks} tarefas`;
            chart.style.setProperty("--monthly-weeks", String(weekCount));
            chart.setAttribute(
                "aria-label",
                `Resumo semanal de ${monthLabel}: ${totalCompleted} tarefas concluídas e ${totalPending} pendentes.`
            );
            chart.innerHTML = weeks.map((week, index) => {
                const weekTotal = week.completed + week.pending;
                const barHeight = weekTotal ? Math.max(4, Math.round(weekTotal / maxWeekTotal * 100)) : 0;
                const completedHeight = weekTotal ? Math.round(week.completed / weekTotal * 100) : 0;
                const pendingHeight = weekTotal ? 100 - completedHeight : 0;
                return `<div class="monthly-chart-column" aria-hidden="true">
                    <div class="monthly-chart-bars">
                        <div class="monthly-chart-bar" style="height:${barHeight}%" title="Semana ${index + 1}: ${week.completed} concluídas, ${week.pending} pendentes">
                            <span class="monthly-chart-pending" style="height:${pendingHeight}%"></span>
                            <span class="monthly-chart-completed" style="height:${completedHeight}%"></span>
                        </div>
                    </div>
                    <span class="monthly-chart-week">Sem. ${index + 1}</span>
                </div>`;
            }).join("");
            document.getElementById("monthlyChartCaption").textContent = totalTasks
                ? `No mês: ${totalCompleted} concluídas e ${totalPending} pendentes. Cada barra representa uma semana.`
                : "Nenhuma tarefa cadastrada neste mês.";
        }

        function renderTasks() {
            const selectedTasks = tasksFor(selectedDate);
            const query = searchInput.value.trim().toLocaleLowerCase("pt-BR");
            const visibleTasks = selectedTasks.filter((task) => task.title.toLocaleLowerCase("pt-BR").includes(query));
            const completedCount = selectedTasks.filter((task) => task.completed).length;
            const totalCount = selectedTasks.length;
            const dateLabel = formatDate(selectedDate, dayFormatter);

            document.getElementById("selectedDateHeading").textContent = dateLabel;
            document.getElementById("dayTaskCount").textContent = `${totalCount} ${totalCount === 1 ? "tarefa" : "tarefas"}`;
            document.getElementById("dayProgressText").textContent = `${completedCount} ${completedCount === 1 ? "concluída" : "concluídas"}`;
            document.getElementById("dayProgressBar").style.width = totalCount ? `${Math.round(completedCount / totalCount * 100)}%` : "0%";
            document.getElementById("summaryDateHeading").textContent = formatDate(selectedDate, longDateFormatter);
            document.getElementById("summaryCompleted").textContent = String(completedCount);

            const taskMarkup = visibleTasks.map((task) => {
                const checked = task.completed ? " checked" : "";
                const completed = task.completed ? " is-complete" : "";
                const category = categoryLabels[task.category] || "Lembrete";
                const deleteButton = task.category === "reminder"
                    ? `<button class="task-delete" type="button" data-delete-task="${escapeHtml(task.id)}" aria-label="Apagar lembrete ${escapeHtml(task.title)}" title="Apagar lembrete">
                        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6m4-6v6M5 7l1 14h12l1-14M9 7V4h6v3" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>
                        <span>Apagar</span>
                    </button>`
                    : "";
                return `<div class="task-row${completed}">
                    <input class="task-checkbox" type="checkbox" data-toggle-task="${escapeHtml(task.id)}" aria-label="Concluir ${escapeHtml(task.title)}"${checked}>
                    <span class="task-detail"><strong>${escapeHtml(task.title)}</strong><span>${escapeHtml(task.time || "Dia todo")}</span></span>
                    <span class="task-category ${escapeHtml(task.category)}">${category}</span>
                    ${deleteButton}
                </div>`;
            }).join("");

            document.getElementById("taskList").innerHTML = taskMarkup;
            document.getElementById("summaryTaskList").innerHTML = taskMarkup;
            const noMatches = visibleTasks.length === 0;
            document.getElementById("noTasksMessage").hidden = !noMatches;
            document.getElementById("summaryNoTasks").hidden = !noMatches;
            if (noMatches) {
                const message = query ? "Nenhuma tarefa corresponde à busca neste dia." : "Nenhuma tarefa para este dia. Adicione um lembrete para começar.";
                document.getElementById("noTasksMessage").textContent = message;
                document.getElementById("summaryNoTasks").textContent = message;
            }
        }

        function render() {
            renderCalendar();
            renderMonthlySummary();
            renderTasks();
        }

        function setView(view) {
            activeView = view;
            const isCalendar = view === "calendar";
            document.getElementById("calendarView").hidden = !isCalendar;
            document.getElementById("monthlySummary").hidden = !isCalendar;
            document.getElementById("summaryView").hidden = isCalendar;
            document.getElementById("pageTitle").textContent = isCalendar ? "Calendário digital" : "Resumo diário";
            document.getElementById("pageSubtitle").textContent = isCalendar
                ? "Um olhar leve sobre tudo o que faz parte dos seus dias."
                : "Suas tarefas de hoje, organizadas em um só lugar.";
            document.getElementById("breadcrumbCurrent").textContent = isCalendar ? "Minha agenda" : "Início";
            document.querySelectorAll("[data-view]").forEach((button) => {
                const isActive = button.dataset.view === view;
                button.classList.toggle("is-active", isActive);
                button.setAttribute("aria-current", isActive ? "page" : "false");
            });
        }

        document.querySelectorAll("[data-view]").forEach((button) => {
            button.addEventListener("click", () => setView(button.dataset.view));
        });

        calendarGrid.addEventListener("click", (event) => {
            const dayButton = event.target.closest("[data-select-date]");
            if (!dayButton) return;
            const [year, month, day] = dayButton.dataset.selectDate.split("-").map(Number);
            selectedDate = new Date(year, month - 1, day);
            if (selectedDate.getMonth() !== displayedMonth.getMonth()) {
                displayedMonth = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1);
            }
            reminderDateInput.value = dateKey(selectedDate);
            render();
        });

        document.querySelectorAll("[data-month-shift]").forEach((button) => {
            button.addEventListener("click", () => {
                const dayOfMonth = selectedDate.getDate();
                displayedMonth = new Date(displayedMonth.getFullYear(), displayedMonth.getMonth() + Number(button.dataset.monthShift), 1);
                const lastDay = new Date(displayedMonth.getFullYear(), displayedMonth.getMonth() + 1, 0).getDate();
                selectedDate = new Date(displayedMonth.getFullYear(), displayedMonth.getMonth(), Math.min(dayOfMonth, lastDay));
                reminderDateInput.value = dateKey(selectedDate);
                render();
            });
        });

        document.querySelector("[data-today]").addEventListener("click", () => {
            const now = new Date();
            selectedDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
            displayedMonth = new Date(now.getFullYear(), now.getMonth(), 1);
            reminderDateInput.value = dateKey(selectedDate);
            render();
        });

        function handleTaskToggle(event) {
            const checkbox = event.target.closest("[data-toggle-task]");
            if (!checkbox) return;
            const task = tasks.find((item) => item.id === checkbox.dataset.toggleTask);
            if (!task) return;
            task.completed = checkbox.checked;
            saveTasks();
            render();
            if (task.completed) activateAlarmAudio().then(playCompletionSound);
        }

        document.getElementById("taskList").addEventListener("change", handleTaskToggle);
        document.getElementById("summaryTaskList").addEventListener("change", handleTaskToggle);
        searchInput.addEventListener("input", renderTasks);

        function handleTaskDelete(event) {
            const button = event.target.closest("[data-delete-task]");
            if (!button) return;
            const task = tasks.find((item) => item.id === button.dataset.deleteTask && item.category === "reminder");
            if (!task) return;
            tasks = tasks.filter((item) => item.id !== task.id);
            saveTasks();
            document.getElementById("reminderFeedback").textContent = "Lembrete apagado.";
            render();
        }

        document.getElementById("taskList").addEventListener("click", handleTaskDelete);
        document.getElementById("summaryTaskList").addEventListener("click", handleTaskDelete);

        document.getElementById("reminderForm").addEventListener("submit", (event) => {
            event.preventDefault();
            const input = document.getElementById("reminderInput");
            const title = input.value.trim();
            if (!title) {
                input.focus();
                return;
            }
            activateAlarmAudio();
            const [year, month, day] = reminderDateInput.value.split("-").map(Number);
            const reminderDate = new Date(year, month - 1, day);
            tasks.push({
                id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
                date: reminderDateInput.value,
                title,
                time: reminderTimeInput.value,
                category: "reminder",
                completed: false
            });
            saveTasks();
            input.value = "";
            selectedDate = reminderDate;
            displayedMonth = new Date(year, month - 1, 1);
            reminderDateInput.value = dateKey(selectedDate);
            document.getElementById("reminderFeedback").textContent = "Lembrete adicionado. O alarme toca enquanto a agenda estiver aberta.";
            render();
            window.setTimeout(() => {
                document.getElementById("reminderFeedback").textContent = "";
            }, 3000);
        });

        reminderDateInput.value = dateKey(selectedDate);

        document.querySelectorAll("[data-focus-reminder]").forEach((button) => {
            button.addEventListener("click", () => {
                document.getElementById("reminderInput").focus();
                document.getElementById("reminderInput").scrollIntoView({ behavior: "smooth", block: "center" });
            });
        });

        document.addEventListener("keydown", (event) => {
            if ((event.ctrlKey || event.metaKey) && event.key.toLocaleLowerCase("pt-BR") === "k") {
                event.preventDefault();
                searchInput.focus();
            }
        });

        render();
        setView(activeView);
        window.setInterval(checkDueTasks, 1000);
    }

    function initProfile() {
        const form = document.getElementById("profileForm");
        if (!form) return;

        const storedProfile = localStorage.getItem("monthbook.profile");
        const profile = storedProfile ? JSON.parse(storedProfile) : {};
        if (!profile || typeof profile !== "object" || Array.isArray(profile)) {
            throw new TypeError("Os dados locais do perfil não têm o formato esperado.");
        }

        const nameInput = document.getElementById("profileNameInput");
        const emailInput = document.getElementById("profileEmailInput");
        const bioInput = document.getElementById("profileBioInput");
        const timezoneInput = document.getElementById("profileTimezoneInput");
        const remindersInput = document.getElementById("profileRemindersInput");
        const feedback = document.getElementById("profileFeedback");
        const savedName = localStorage.getItem("monthbook.name");
        const profileName = typeof profile.name === "string" ? profile.name.trim() : "";
        const fallbackName = savedName && savedName.trim() ? savedName : profileName || "Mariana Costa";
        const savedTimezone = typeof profile.timezone === "string" &&
            Array.from(timezoneInput.options).some((option) => option.value === profile.timezone)
            ? profile.timezone
            : "America/Sao_Paulo";

        nameInput.value = fallbackName;
        emailInput.value = typeof profile.email === "string" ? profile.email : "";
        bioInput.value = typeof profile.bio === "string" ? profile.bio : "";
        timezoneInput.value = savedTimezone;
        remindersInput.checked = typeof profile.emailReminders === "boolean" ? profile.emailReminders : true;

        function updateProfileLabels(name) {
            const displayName = name.trim() || "Mariana Costa";
            document.querySelectorAll("[data-profile-name]").forEach((element) => {
                element.textContent = displayName;
            });
            document.querySelectorAll("[data-profile-initials]").forEach((element) => {
                element.textContent = getProfileInitials(displayName);
            });
        }

        updateProfileLabels(nameInput.value);

        form.addEventListener("submit", (event) => {
            event.preventDefault();
            feedback.textContent = "";
            if (!form.reportValidity()) return;

            const name = nameInput.value.trim();
            if (!name) {
                feedback.textContent = "Informe seu nome para salvar as alterações.";
                nameInput.focus();
                return;
            }

            const updatedProfile = {
                name,
                email: emailInput.value.trim(),
                bio: bioInput.value.trim(),
                timezone: timezoneInput.value,
                emailReminders: remindersInput.checked
            };
            localStorage.setItem("monthbook.profile", JSON.stringify(updatedProfile));
            localStorage.setItem("monthbook.name", name);
            updateProfileLabels(name);
            feedback.textContent = "Perfil atualizado com sucesso.";
        });
    }

    function initMobileMenu() {
        const sidebar = document.getElementById("sidebar");
        if (!sidebar) return;
        const scrim = document.querySelector(".sidebar-scrim");
        const toggle = document.querySelector("[data-menu-open]");

        function setOpen(open) {
            sidebar.classList.toggle("is-open", open);
            scrim.classList.toggle("is-visible", open);
            toggle.setAttribute("aria-expanded", String(open));
        }

        toggle.addEventListener("click", () => setOpen(!sidebar.classList.contains("is-open")));
        document.querySelectorAll("[data-menu-close]").forEach((element) => element.addEventListener("click", () => setOpen(false)));
        document.addEventListener("keydown", (event) => {
            if (event.key === "Escape") setOpen(false);
        });
        sidebar.querySelectorAll("[data-view]").forEach((button) => button.addEventListener("click", () => setOpen(false)));
    }

    function initAuth() {
        const form = document.getElementById("authForm");
        if (!form) return;

        let mode = "login";
        const feedback = document.getElementById("authFeedback");
        const nameField = document.getElementById("nameField");
        const nameInput = document.getElementById("authName");
        const passwordInput = document.getElementById("authPassword");

        document.querySelectorAll("[data-auth-mode]").forEach((button) => {
            button.addEventListener("click", () => {
                mode = button.dataset.authMode;
                const isSignup = mode === "signup";
                document.querySelectorAll("[data-auth-mode]").forEach((tab) => {
                    const active = tab === button;
                    tab.classList.toggle("is-active", active);
                    tab.setAttribute("aria-selected", String(active));
                });
                nameField.hidden = !isSignup;
                nameInput.required = isSignup;
                passwordInput.autocomplete = isSignup ? "new-password" : "current-password";
                document.getElementById("authHeading").textContent = isSignup ? "Crie sua conta" : "Boas-vindas de volta";
                document.getElementById("authSubtitle").textContent = isSignup
                    ? "Comece a organizar seus planos e momentos."
                    : "Entre para continuar organizando seus dias.";
                document.getElementById("authSubmit").textContent = isSignup ? "Criar minha conta" : "Entrar na agenda";
                document.getElementById("forgotPassword").hidden = isSignup;
                feedback.textContent = "";
            });
        });

        form.addEventListener("submit", (event) => {
            event.preventDefault();
            feedback.textContent = "";
            if (!form.reportValidity()) return;

            if (mode === "signup") {
                const name = nameInput.value.trim();
                if (!name) {
                    nameInput.focus();
                    feedback.textContent = "Informe seu nome para continuar.";
                    return;
                }
                localStorage.setItem("monthbook.name", name);
                window.location.href = "index.html";
                return;
            }

            feedback.textContent = "A autenticação ainda não está conectada a um serviço. Nenhum dado foi enviado.";
        });

        document.getElementById("forgotPassword").addEventListener("click", (event) => {
            event.preventDefault();
            feedback.textContent = "A recuperação de senha ficará disponível quando um serviço de conta for conectado.";
        });

        document.querySelectorAll("[data-provider]").forEach((button) => {
            button.addEventListener("click", () => {
                feedback.textContent = `O acesso com ${button.dataset.provider} ainda não está configurado.`;
            });
        });
    }

    initCalendar();
    initProfile();
    initMobileMenu();
    initAuth();
});
