
    const minPercent = 80;
    const screens = {
      login: document.getElementById("screen-login"),
      register: document.getElementById("screen-register"),
      step1: document.getElementById("screen-1"),
      step2: document.getElementById("screen-2"),
      step3: document.getElementById("screen-3")
    };

    const loginForm = document.getElementById("loginForm");
    const registerForm = document.getElementById("registerForm");
    const goToRegisterBtn = document.getElementById("goToRegisterBtn");
    const goToLoginBtn = document.getElementById("goToLoginBtn");
    const loginEmail = document.getElementById("loginEmail");
    const loginPassword = document.getElementById("loginPassword");
    const registerName = document.getElementById("registerName");
    const registerEmail = document.getElementById("registerEmail");
    const registerPassword = document.getElementById("registerPassword");
    const loginBtn = document.getElementById("loginBtn");
    const registerBtn = document.getElementById("registerBtn");
    const courseSelect = document.getElementById("courseSelect");
    const semesterSelect = document.getElementById("semesterSelect");
    const nextBtn = document.getElementById("nextBtn");
    const backToStep1 = document.getElementById("backToStep1");
    const backToStep2 = document.getElementById("backToStep2");
    const logoutBtnStep1 = document.getElementById("logoutBtnStep1");
    const logoutBtnStep2 = document.getElementById("logoutBtnStep2");
    const logoutBtnStep3 = document.getElementById("logoutBtnStep3");
    const userChip = document.getElementById("userChip");
    const userChipStep2 = document.getElementById("userChipStep2");
    const userChipStep3 = document.getElementById("userChipStep3");
    const subjectTableBody = document.getElementById("subjectTableBody");
    const selectionMeta = document.getElementById("selectionMeta");
    const submitAttendanceBtn = document.getElementById("submitAttendanceBtn");
    const toast = document.getElementById("toast");

    const analysisMeta = document.getElementById("analysisMeta");
    const analysisSubjectSelect = document.getElementById("analysisSubjectSelect");
    const subjectHeading = document.getElementById("subjectHeading");
    const quickStats = document.getElementById("quickStats");
    const currentStats = document.getElementById("currentStats");
    const improvementList = document.getElementById("improvementList");
    const gaugeTitle = document.getElementById("gaugeTitle");
    const meterScore = document.getElementById("meterScore");
    const gaugeCanvas = document.getElementById("gaugeChart");
    const barCanvas = document.getElementById("barChart");
    const pieCanvas = document.getElementById("pieChart");

    let currentSubjects = [];
    let analyzedSubjects = [];
    let overallResult = null;
    let selectedCourse = "";
    let selectedCourseLabel = "";
    let selectedSemester = "";
    let authUser = null;
    let optionsLoaded = false;

    function themeColor(name) {
      return getComputedStyle(document.body).getPropertyValue(name).trim();
    }

    function showToast(message) {
      toast.textContent = message;
      toast.classList.add("show");
      clearTimeout(showToast.timer);
      showToast.timer = setTimeout(function () {
        toast.classList.remove("show");
      }, 2200);
    }

    function showScreen(name) {
      screens.login.classList.remove("active");
      screens.register.classList.remove("active");
      screens.step1.classList.remove("active");
      screens.step2.classList.remove("active");
      screens.step3.classList.remove("active");
      screens[name].classList.add("active");
      document.body.setAttribute("data-view", name);
    }

    function fetchData(url, options) {
      return fetch(url, options || {})
        .then(function (res) { return res.text(); })
        .then(function (text) {
          try {
            return JSON.parse(text);
          } catch (e) {
            if (text.trim().indexOf("<?php") === 0) {
              throw new Error("PHP is not executing. Open using XAMPP URL.");
            }
            throw new Error("API did not return valid JSON.");
          }
        });
    }

    function clampPercent(v) {
      if (v < 0) return 0;
      if (v > 100) return 100;
      return v;
    }

    function loadOptions() {
      if (optionsLoaded) {
        return Promise.resolve();
      }

      return fetchData("api/options.php")
        .then(function (data) {
          if (!data.ok) throw new Error(data.message || "Unable to load options.");

          for (let i = 0; i < data.courses.length; i++) {
            const opt = document.createElement("option");
            opt.value = data.courses[i].value;
            opt.textContent = data.courses[i].label;
            courseSelect.appendChild(opt);
          }

          for (let j = 0; j < data.semesters.length; j++) {
            const opt2 = document.createElement("option");
            opt2.value = data.semesters[j].id;
            opt2.textContent = data.semesters[j].name;
            semesterSelect.appendChild(opt2);
          }

          optionsLoaded = true;
        })
        .catch(function (err) {
          showToast(err.message);
          throw err;
        });
    }

    function renderSubjects(subjects, savedMap) {
      subjectTableBody.innerHTML = "";
      currentSubjects = subjects;
      const previous = savedMap || {};

      for (let i = 0; i < subjects.length; i++) {
        const existing = previous[String(subjects[i].id)] || null;
        const tr = document.createElement("tr");
        tr.innerHTML =
          "<td>" + subjects[i].name + "</td>" +
          "<td><input type='number' min='0' class='attended-input' value='" + (existing ? existing.attended : "") + "' /></td>" +
          "<td><input type='number' min='0' class='conducted-input' value='" + (existing ? existing.conducted : "") + "' /></td>" +
          "<td><span class='readonly-chip'>" + (subjects[i].totalSemesterClasses || 0) + "</span></td>";
        subjectTableBody.appendChild(tr);
      }
    }

    function updateUserChips() {
      const label = authUser ? (authUser.fullName + " (" + authUser.email + ")") : "";
      userChip.textContent = label;
      userChipStep2.textContent = label;
      userChipStep3.textContent = label;
    }

    function setSelectedCourseAndSemester(course, semester) {
      selectedCourse = course || "";
      selectedSemester = String(semester || "");
      courseSelect.value = selectedCourse;
      semesterSelect.value = selectedSemester;
      selectedCourseLabel = courseSelect.value ? courseSelect.options[courseSelect.selectedIndex].text : "";
    }

    function buildSavedRowMap(savedRows) {
      const map = {};
      for (let i = 0; i < savedRows.length; i++) {
        map[String(savedRows[i].subjectId)] = savedRows[i];
      }
      return map;
    }

    function loadSubjectsForSelection(savedRows) {
      const savedMap = buildSavedRowMap(savedRows || []);
      selectionMeta.textContent = "Course: " + selectedCourseLabel + " | Semester: " + selectedSemester;

      return fetchData("api/subjects.php?course=" + encodeURIComponent(selectedCourse) + "&semester=" + encodeURIComponent(selectedSemester))
        .then(function (data) {
          if (!data.ok) throw new Error(data.message || "Unable to load subjects.");
          if (!data.subjects || data.subjects.length === 0) throw new Error("No subjects found.");
          renderSubjects(data.subjects, savedMap);
          showScreen("step2");
        });
    }

    function hydrateFromSession(sessionData, isFirstLogin) {
      authUser = sessionData.user || null;
      updateUserChips();

      if (isFirstLogin) {
        showScreen("step1");
        return;
      }

      if (sessionData.profile && sessionData.profile.course && sessionData.profile.semester) {
        setSelectedCourseAndSemester(sessionData.profile.course, sessionData.profile.semester);
        if ((sessionData.savedRows || []).length > 0) {
          loadSubjectsForSelection(sessionData.savedRows)
            .catch(function (err) {
              showToast(err.message);
              showScreen("step1");
            });
          return;
        }
      }

      showScreen("step1");
    }

    function bootstrapSession() {
      return loadOptions()
        .then(function () {
          return fetchData("api/session.php");
        })
        .then(function (data) {
          if (!data.ok) throw new Error(data.message || "Unable to load session.");
          if (data.loggedIn) {
            hydrateFromSession(data, false);
          } else {
            authUser = null;
            updateUserChips();
            showScreen("login");
          }
        })
        .catch(function (err) {
          showToast(err.message);
          showScreen("login");
        });
    }

    function authenticate(action, payload, button, buttonText, isFirstLogin) {
      button.disabled = true;
      button.textContent = action === "login" ? "Logging in..." : "Registering...";

      fetchData("api/auth.php?action=" + encodeURIComponent(action), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      })
        .then(function (data) {
          if (!data.ok) throw new Error(data.message || "Authentication failed.");
          return loadOptions().then(function () {
            return fetchData("api/session.php").then(function (sessionData) {
              if (!sessionData.ok) throw new Error(sessionData.message || "Unable to load session.");
              hydrateFromSession(sessionData, isFirstLogin);
            });
          }).then(function () {
            showToast(action === "login" ? "Login successful." : "Registration successful.");
          });
        })
        .catch(function (err) {
          showToast(err.message);
        })
        .finally(function () {
          button.disabled = false;
          button.textContent = buttonText;
        });
    }

    function logoutUser() {
      fetchData("api/auth.php?action=logout", {
        method: "POST"
      })
        .then(function (data) {
          if (!data.ok) throw new Error(data.message || "Unable to logout.");
          authUser = null;
          analyzedSubjects = [];
          overallResult = null;
          selectedCourse = "";
          selectedCourseLabel = "";
          selectedSemester = "";
          courseSelect.value = "";
          semesterSelect.value = "";
          subjectTableBody.innerHTML = "";
          updateUserChips();
          showScreen("login");
        })
        .catch(function (err) {
          showToast(err.message);
        });
    }

    function getRowsForSubmit() {
      const trs = subjectTableBody.querySelectorAll("tr");
      const rows = [];

      for (let i = 0; i < trs.length; i++) {
        const attended = Number(trs[i].querySelector(".attended-input").value || 0);
        const conducted = Number(trs[i].querySelector(".conducted-input").value || 0);
        rows.push({
          subjectId: String(currentSubjects[i].id),
          subjectName: String(currentSubjects[i].name),
          totalSemesterClasses: Number(currentSubjects[i].totalSemesterClasses || 0),
          attended: attended,
          conducted: conducted
        });
      }
      return rows;
    }

    function updateSwitchDropdown() {
      analysisSubjectSelect.innerHTML = "";
      const o = document.createElement("option");
      o.value = "overall";
      o.textContent = "Overall Attendance Report";
      analysisSubjectSelect.appendChild(o);

      for (let i = 0; i < analyzedSubjects.length; i++) {
        const op = document.createElement("option");
        op.value = analyzedSubjects[i].subjectId;
        op.textContent = analyzedSubjects[i].subjectName;
        analysisSubjectSelect.appendChild(op);
      }
    }

    function getSelectedResult() {
      if (analysisSubjectSelect.value === "overall") return overallResult;
      for (let i = 0; i < analyzedSubjects.length; i++) {
        if (analyzedSubjects[i].subjectId === analysisSubjectSelect.value) return analyzedSubjects[i];
      }
      return overallResult;
    }

    function drawGaugeChart(item) {
      const ctx = gaugeCanvas.getContext("2d");
      const width = gaugeCanvas.width;
      const height = gaugeCanvas.height;
      const cx = width / 2;
      const cy = height - 42;
      const radius = Math.min(width * 0.35, 145);
      const canvasBackground = themeColor("--surface-ink");
      const danger = themeColor("--danger");
      const warning = themeColor("--warning");
      const safe = themeColor("--safe");
      const heading = themeColor("--heading");
      const muted = themeColor("--muted");

      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = canvasBackground;
      ctx.fillRect(0, 0, width, height);

      function drawArc(from, to, color) {
        const start = Math.PI + (from / 100) * Math.PI;
        const end = Math.PI + (to / 100) * Math.PI;
        ctx.beginPath();
        ctx.arc(cx, cy, radius, start, end);
        ctx.lineWidth = 30;
        ctx.strokeStyle = color;
        ctx.stroke();
      }

      drawArc(0, 60, danger);
      drawArc(60, minPercent, warning);
      drawArc(minPercent, 100, safe);

      const p = clampPercent(item.percent);
      const angle = Math.PI + (p / 100) * Math.PI;
      const nx = cx + (radius - 12) * Math.cos(angle);
      const ny = cy + (radius - 12) * Math.sin(angle);

      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(nx, ny);
      ctx.lineWidth = 6;
      ctx.strokeStyle = heading;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(cx, cy, 10, 0, Math.PI * 2);
      ctx.fillStyle = heading;
      ctx.fill();

      ctx.font = "600 13px Outfit";
      ctx.fillStyle = danger;
      ctx.fillText("Danger", cx - radius - 2, cy + 28);
      ctx.fillStyle = warning;
      ctx.fillText("Warning", cx - 38, cy + 28);
      ctx.fillStyle = safe;
      ctx.fillText("Safe", cx + radius - 32, cy + 28);
      ctx.fillStyle = muted;
    }

    function drawBarChart(item, isOverall) {
      const ctx = barCanvas.getContext("2d");
      const width = barCanvas.width;
      const height = barCanvas.height;
      const rows = isOverall ? analyzedSubjects : [item];
      const canvasBackground = themeColor("--surface-ink");
      const line = themeColor("--line");
      const primary = themeColor("--primary");
      const secondary = themeColor("--secondary");
      const muted = themeColor("--muted");

      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = canvasBackground;
      ctx.fillRect(0, 0, width, height);

      const margin = { top: 25, right: 18, bottom: 56, left: 44 };
      const chartW = width - margin.left - margin.right;
      const chartH = height - margin.top - margin.bottom;
      let maxValue = 10;
      for (let i = 0; i < rows.length; i++) {
        if (rows[i].conducted > maxValue) maxValue = rows[i].conducted;
      }
      const groupWidth = chartW / rows.length;
      const barW = Math.min(30, groupWidth / 3);

      ctx.strokeStyle = line;
      for (let yLine = 0; yLine <= 5; yLine++) {
        const y = margin.top + (chartH * yLine) / 5;
        ctx.beginPath();
        ctx.moveTo(margin.left, y);
        ctx.lineTo(width - margin.right, y);
        ctx.stroke();
      }

      for (let i = 0; i < rows.length; i++) {
        const row = rows[i];
        const x = margin.left + i * groupWidth + groupWidth / 2;
        const attendedH = (row.attended / maxValue) * chartH;
        const missedH = (row.missed / maxValue) * chartH;

        ctx.fillStyle = primary;
        ctx.fillRect(x - barW - 5, margin.top + chartH - attendedH, barW, attendedH);
        ctx.fillStyle = secondary;
        ctx.fillRect(x + 5, margin.top + chartH - missedH, barW, missedH);

        ctx.fillStyle = muted;
        ctx.font = "12px Outfit";
        ctx.textAlign = "center";
        ctx.fillText(row.subjectName.slice(0, 12), x, height - 18);
      }
    }

    function drawPieChart(item) {
      const ctx = pieCanvas.getContext("2d");
      const width = pieCanvas.width;
      const height = pieCanvas.height;
      const total = item.conducted > 0 ? item.conducted : 1;
      const attendedRatio = clampPercent((item.attended / total) * 100) / 100;
      const cx = width / 2;
      const cy = height / 2 - 8;
      const radius = 95;
      const attendedAngle = attendedRatio * Math.PI * 2;
      const canvasBackground = themeColor("--surface-ink");
      const primary = themeColor("--primary");
      const secondary = themeColor("--secondary");
      const heading = themeColor("--heading");

      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = canvasBackground;
      ctx.fillRect(0, 0, width, height);

      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, radius, -Math.PI / 2, -Math.PI / 2 + attendedAngle);
      ctx.closePath();
      ctx.fillStyle = primary;
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, radius, -Math.PI / 2 + attendedAngle, -Math.PI / 2 + Math.PI * 2);
      ctx.closePath();
      ctx.fillStyle = secondary;
      ctx.fill();

      ctx.fillStyle = canvasBackground;
      ctx.beginPath();
      ctx.arc(cx, cy, 48, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = heading;
      ctx.textAlign = "center";
      ctx.font = "600 22px Outfit";
      ctx.fillText(item.percent.toFixed(0) + "%", cx, cy + 6);
    }

    function renderDashboard() {
      const item = getSelectedResult();
      if (!item) return;

      const isOverall = analysisSubjectSelect.value === "overall";
      analysisMeta.textContent = "Detailed report for " + selectedCourseLabel + " - Semester " + selectedSemester + ".";
      subjectHeading.textContent = isOverall ? "Subject: Overall Attendance Report" : ("Subject: " + item.subjectName);
      gaugeTitle.textContent = isOverall ? "Overall Attendance Meter" : (item.subjectName + " Attendance Meter");
      meterScore.textContent = item.percent.toFixed(1) + "%";

      const hint1 = item.status.className === "safe" ? "safe-hint" : (item.status.className === "warning" ? "warn-hint" : "danger-hint");
      const hint2 = item.percent < minPercent ? "danger-hint" : "safe-hint";
      const hint3 = item.missableClasses > 0 ? "safe-hint" : "warn-hint";
      const targetBlocked = item.percent < minPercent && item.targetReachable === false;
      const secondCardValue = targetBlocked ? "Not Possible" : String(item.neededClasses);
      const secondCardDesc = targetBlocked
        ? "You can't reach " + minPercent + "% because the semester class limit is already reached."
        : "Attend more classes to reach safe target.";

      quickStats.innerHTML =
        "<article class='stat-card " + hint1 + "'>" +
        "<div class='label'>Attended Classes</div>" +
        "<div class='value'>" + item.attended + " / " + item.conducted + "</div>" +
        "<p class='desc'>You have attended " + item.attended + " out of " + item.conducted + " classes.</p>" +
        "</article>" +
        "<article class='stat-card " + hint2 + "'>" +
        "<div class='label'>Classes Needed To Reach " + minPercent + "%</div>" +
        "<div class='value'>" + secondCardValue + "</div>" +
        "<p class='desc'>" + secondCardDesc + "</p>" +
        "</article>" +
        "<article class='stat-card " + hint3 + "'>" +
        "<div class='label'>Missable Classes</div>" +
        "<div class='value'>" + item.missableClasses + "</div>" +
        "<p class='desc'>Miss limit while staying above " + minPercent + "%.</p>" +
        "</article>";

      currentStats.innerHTML =
        "<div class='stats-item'><span>Status</span><strong>" + item.status.text + "</strong></div>" +
        "<div class='stats-item'><span>Attendance %</span><strong>" + item.percent.toFixed(2) + "%</strong></div>" +
        "<div class='stats-item'><span>Classes Conducted</span><strong>" + item.conducted + "</strong></div>" +
        "<div class='stats-item'><span>Classes Attended</span><strong>" + item.attended + "</strong></div>" +
        "<div class='stats-item'><span>Classes Missed</span><strong>" + item.missed + "</strong></div>" +
        "<div class='stats-item'><span>Classes Left In Semester</span><strong>" + (item.remainingSemesterClasses || 0) + "</strong></div>";

      improvementList.innerHTML = "";
      const li1 = document.createElement("li");
      if (targetBlocked) {
        li1.textContent = "You can't reach " + minPercent + "% in this semester because no classes are left to improve attendance.";
      } else if (item.percent < minPercent) {
        li1.textContent = "Attend at least " + item.neededClasses + " more class(es) to cross " + minPercent + "%.";
      } else {
        li1.textContent = "You are safe. You can miss " + item.missableClasses + " class(es) carefully.";
      }
      const li2 = document.createElement("li");
      li2.textContent = "Keep checking this dashboard every week.";
      improvementList.appendChild(li1);
      improvementList.appendChild(li2);

      drawGaugeChart(item);
      drawBarChart(item, isOverall);
      drawPieChart(item);
    }

    nextBtn.onclick = function () {
      const c = courseSelect.value.trim();
      const cLabel = courseSelect.options[courseSelect.selectedIndex].text;
      const s = semesterSelect.value.trim();
      if (!c || !s) {
        showToast("Please select course and semester.");
        return;
      }

      nextBtn.disabled = true;
      nextBtn.textContent = "Loading...";
      fetchData("api/subjects.php?course=" + encodeURIComponent(c) + "&semester=" + encodeURIComponent(s))
        .then(function (data) {
          if (!data.ok) throw new Error(data.message || "Unable to load subjects.");
          if (!data.subjects || data.subjects.length === 0) throw new Error("No subjects found.");

          selectedCourse = c;
          selectedCourseLabel = cLabel;
          selectedSemester = s;
          renderSubjects(data.subjects);
          selectionMeta.textContent = "Course: " + cLabel + " | Semester: " + s;
          showScreen("step2");
        })
        .catch(function (err) {
          showToast(err.message);
        })
        .finally(function () {
          nextBtn.disabled = false;
          nextBtn.textContent = "Next";
        });
    };

    submitAttendanceBtn.onclick = function () {
      const rows = getRowsForSubmit();
      submitAttendanceBtn.disabled = true;
      submitAttendanceBtn.textContent = "Analyzing...";

      fetchData("api/analyze.php", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          course: selectedCourse,
          semester: selectedSemester,
          rows: rows
        })
      })
        .then(function (data) {
          if (!data.ok) throw new Error(data.message || "Unable to analyze.");
          analyzedSubjects = data.results || [];
          overallResult = data.overall || null;
          updateSwitchDropdown();
          renderDashboard();
          showScreen("step3");
        })
        .catch(function (err) {
          showToast(err.message);
        })
        .finally(function () {
          submitAttendanceBtn.disabled = false;
          submitAttendanceBtn.textContent = "Submit Attendance";
        });
    };

    analysisSubjectSelect.onchange = renderDashboard;
    goToRegisterBtn.onclick = function () { showScreen("register"); };
    goToLoginBtn.onclick = function () { showScreen("login"); };
    loginForm.onsubmit = function (event) {
      event.preventDefault();
      authenticate("login", {
        email: loginEmail.value.trim(),
        password: loginPassword.value
      }, loginBtn, "Login", false);
    };
    registerForm.onsubmit = function (event) {
      event.preventDefault();
      authenticate("register", {
        fullName: registerName.value.trim(),
        email: registerEmail.value.trim(),
        password: registerPassword.value
      }, registerBtn, "Register", true);
    };
    backToStep1.onclick = function () { showScreen("step1"); };
    backToStep2.onclick = function () { showScreen("step2"); };
    logoutBtnStep1.onclick = logoutUser;
    logoutBtnStep2.onclick = logoutUser;
    logoutBtnStep3.onclick = logoutUser;

    bootstrapSession();
  