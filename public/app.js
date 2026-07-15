const state = {
  commandCounter: 0,
  buildTimer: null,
  toastTimer: null,
  deviceToastTimer: null,
  rotated: false,
  checksRunning: false,
  noteComplete: false,
  deviceFocus: false,
  phoneScreen: "notes",
  gestureStart: null,
};

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

function pad(value) {
  return String(value).padStart(2, "0");
}

function nowStamp() {
  const date = new Date();
  return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

function showToast(message, tone = "success") {
  const toast = $("#globalToast");
  toast.textContent = message;
  toast.dataset.tone = tone;
  toast.classList.add("show");
  clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
}

function showDeviceToast(message) {
  const toast = $("#deviceToast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(state.deviceToastTimer);
  state.deviceToastTimer = setTimeout(() => toast.classList.remove("show"), 1900);
}

function setPhoneScreen(screen) {
  state.phoneScreen = screen;
  const activeLayerId = screen === "notes" ? "appSurface" : `${screen}Surface`;
  $$(".screen-layer").forEach((layer) => {
    const active = layer.id === activeLayerId;
    layer.classList.toggle("active", active);
    layer.setAttribute("aria-hidden", String(!active));
  });
}

function openNotes() {
  setPhoneScreen("notes");
  showDeviceToast("Aster Notes opened");
}

function openHome() {
  setPhoneScreen("launcher");
  addConsoleLine("info", "gesture home -> launcher visible");
}

function openRecents() {
  setPhoneScreen("recents");
  addConsoleLine("info", "recents opened -> 2 tasks available");
}

function openShade() {
  if (state.phoneScreen === "shade") return;
  state.previousPhoneScreen = state.phoneScreen;
  setPhoneScreen("shade");
  addConsoleLine("info", "notification shade expanded");
}

function closeShade() {
  setPhoneScreen(state.previousPhoneScreen || "notes");
}

function openMenu() {
  state.previousPhoneScreen = state.phoneScreen;
  setPhoneScreen("menu");
}

function closeMenu() {
  setPhoneScreen(state.previousPhoneScreen || "notes");
}

function goBack() {
  if (state.phoneScreen === "shade") {
    closeShade();
    return;
  }
  if (state.phoneScreen === "menu") {
    closeMenu();
    return;
  }
  if (state.phoneScreen === "recents" || state.phoneScreen === "launcher" || state.phoneScreen === "settings") {
    openNotes();
    return;
  }
  showDeviceToast("Already at the root of Aster Notes");
}

function addConsoleLine(kind, message) {
  const output = $("#consoleOutput");
  const kindLabels = {
    info: "INFO",
    command: "CMD",
    success: "OK",
    assert: "TEST",
    pass: "PASS",
    warn: "WARN",
  };
  const line = document.createElement("div");
  line.className = "console-line";
  line.innerHTML = `<span class="console-time">${nowStamp()}</span><span class="console-kind ${kind}">${kindLabels[kind] || "INFO"}</span><span></span>`;
  line.lastElementChild.textContent = message;
  output.append(line);
  output.scrollTop = output.scrollHeight;
}

function setRunStatus(status, tone = "success") {
  const target = $("#runStatus");
  target.textContent = status;
  target.className = `small-status ${tone}`;
}

function setBuildStatus(status, tone = "success") {
  const target = $("#buildState");
  target.textContent = status;
  target.className = `small-status ${tone}`;
}

function selectPanelTab(name) {
  $$(".panel-tab").forEach((tab) => tab.classList.toggle("active", tab.dataset.panelTab === name));
  $$("[data-panel-content]").forEach((panel) => panel.classList.toggle("active", panel.dataset.panelContent === name));
}

function updateNetworkIcon() {
  $("#networkStateIcon").textContent = $("#networkToggle").checked ? "⌁" : "x";
}

function appendAssertion(title, detail, duration = "0.4s") {
  const row = document.createElement("div");
  row.className = "assertion passed";
  row.innerHTML = `<span>✓</span><span><strong></strong><small></small></span><small>${duration}</small>`;
  row.querySelector("strong").textContent = title;
  row.querySelector("small").textContent = detail;
  $("#assertionList").append(row);
}

function runChecks() {
  if (state.checksRunning) return;
  state.checksRunning = true;
  setRunStatus("RUNNING", "warning");
  $("#checkCount").textContent = "0";
  $("#runDuration").textContent = "0.0s";
  $("#assertionList").innerHTML = "";
  addConsoleLine("command", "run checks --scenario install-verification");
  const steps = [
    ["APK built successfully", "app-debug.apk · 8.4 MB", "0.6s"],
    ["Package installed", "com.aster.notes", "1.2s"],
    ["Launch activity resolved", ".MainActivity", "0.4s"],
    ["First-run UI visible", 'Text: "Good morning, Michael"', "0.8s"],
    ["Screenshot captured", "artifacts/install-001.png", "0.2s"],
  ];
  let index = 0;
  const next = () => {
    if (index >= steps.length) {
      state.checksRunning = false;
      setRunStatus("PASSED", "success");
      $("#checkCount").textContent = "14";
      $("#runDuration").textContent = "18.4s";
      addConsoleLine("pass", "14 assertions passed");
      showToast("Run complete. 14 checks passed.");
      return;
    }
    const [title, detail, duration] = steps[index];
    appendAssertion(title, detail, duration);
    $("#checkCount").textContent = String((index + 1) * 2 + 2);
    addConsoleLine(index === 4 ? "success" : "assert", `${title} -> pass`);
    index += 1;
    setTimeout(next, 360);
  };
  next();
}

function buildApk() {
  clearInterval(state.buildTimer);
  selectPanelTab("build");
  setBuildStatus("BUILDING", "warning");
  const fill = $("#buildProgressFill");
  const label = $("#buildProgressLabel");
  const steps = $$(".build-step");
  steps.forEach((step) => {
    step.classList.remove("done");
    step.querySelector("span").textContent = "·";
  });
  let progress = 0;
  addConsoleLine("command", "gradle assembleDebug");
  state.buildTimer = setInterval(() => {
    progress += 25;
    fill.style.width = `${progress}%`;
    label.textContent = `${progress}%`;
    const activeIndex = Math.min(Math.floor(progress / 25) - 1, steps.length - 1);
    steps.forEach((step, index) => {
      if (index <= activeIndex) {
        step.classList.add("done");
        step.querySelector("span").textContent = "✓";
      }
    });
    if (progress >= 100) {
      clearInterval(state.buildTimer);
      setBuildStatus("PASSED", "success");
      addConsoleLine("success", "app-debug.apk generated · 8.4 MB");
      showToast("Build passed and artifact is ready.");
    }
  }, 340);
}

function installApk() {
  addConsoleLine("command", "install --clear-data app-debug.apk");
  setRunStatus("INSTALLING", "warning");
  showDeviceToast("Installing app-debug.apk");
  setTimeout(() => {
    setRunStatus("PASSED", "success");
    addConsoleLine("success", "Package installed and launched");
    showDeviceToast("App launched in sandbox");
    showToast("Installed to Samsung SM-S938B sandbox.");
  }, 700);
}

function handleCommand(rawCommand) {
  const command = rawCommand.trim();
  if (!command) return;
  $("#commandInput").value = "";
  addConsoleLine("command", command);
  const normalized = command.toLowerCase();
  if (normalized === "build" || normalized.includes("assemble")) {
    buildApk();
    return;
  }
  if (normalized === "install" || normalized.includes("install ")) {
    installApk();
    return;
  }
  if (normalized.includes("screenshot")) {
    captureScreenshot();
    return;
  }
  if (normalized.includes("assert") || normalized.includes("check")) {
    runChecks();
    return;
  }
  if (normalized.includes("tap") && normalized.includes("add-note")) {
    $("#addNote").click();
    addConsoleLine("pass", "Selector #add-note resolved");
    return;
  }
  if (normalized.includes("reset")) {
    resetLab();
    return;
  }
  addConsoleLine("warn", `Command accepted, but no simulator adapter is mapped for "${command}"`);
  showToast("Command recorded. Add an adapter to execute it.", "warning");
}

function captureScreenshot() {
  addConsoleLine("command", "screenshot --viewport current");
  showDeviceToast("Screenshot captured");
  addConsoleLine("success", "Saved artifacts/install-001.png");
  showToast("Screenshot saved to artifacts/install-001.png.");
}

function resetLab() {
  clearInterval(state.buildTimer);
  state.rotated = false;
  state.noteComplete = false;
  state.deviceFocus = false;
  state.phoneScreen = "notes";
  setPhoneScreen("notes");
  $("#phone").classList.remove("rotated");
  $(".app-shell").classList.remove("device-focus");
  $("#toggleFullScreen").textContent = "⛶";
  $("#toggleFullScreen").title = "Focus device fullscreen";
  $("#networkToggle").checked = true;
  $("#darkToggle").checked = false;
  $("#biometricToggle").checked = false;
  $("#locationToggle").checked = true;
  document.body.classList.remove("dark-mode");
  updateNetworkIcon();
  $("#buildProgressFill").style.width = "100%";
  $("#buildProgressLabel").textContent = "100%";
  setBuildStatus("PASSED", "success");
  setRunStatus("PASSED", "success");
  $("#checkCount").textContent = "14";
  $("#runDuration").textContent = "18.4s";
  addConsoleLine("info", "Sandbox reset to clean baseline");
  showDeviceToast("Sandbox reset");
  showToast("Lab reset to a clean baseline.");
}

function openPalette() {
  $("#commandPalette").classList.remove("hidden");
  $("#paletteInput").focus();
}

function closePalette() {
  $("#commandPalette").classList.add("hidden");
}

$$(".panel-tab").forEach((tab) => tab.addEventListener("click", () => selectPanelTab(tab.dataset.panelTab)));
$$(".nav-item").forEach((item) => item.addEventListener("click", () => {
  $$(".nav-item").forEach((nav) => nav.classList.remove("active"));
  item.classList.add("active");
  if (item.dataset.nav !== "lab") showToast(`${item.textContent.trim()} view is ready for the next workspace slice.`, "warning");
}));

$("#runChecks").addEventListener("click", runChecks);
$("#buildApk").addEventListener("click", buildApk);
$("#resetLab").addEventListener("click", resetLab);
$("#refreshRuns").addEventListener("click", () => showToast("Recent runs refreshed."));
$("#refreshFiles").addEventListener("click", () => showToast("Project files are in sync."));
$("#loadScenario").addEventListener("click", () => showToast("Scenario library opened. Install verification remains selected."));
$("#shareSession").addEventListener("click", () => showToast("Share link copied for this sandbox session."));
$("#viewAssertions").addEventListener("click", () => showToast("Showing the complete assertion trace in the console."));
$("#changeDevice").addEventListener("click", () => showToast("AADB profile is locked to Samsung SM-S938B."));
$("#takeScreenshot").addEventListener("click", captureScreenshot);
$("#toggleFullScreen").addEventListener("click", async () => {
  state.deviceFocus = !state.deviceFocus;
  $(".app-shell").classList.toggle("device-focus", state.deviceFocus);
  const button = $("#toggleFullScreen");
  button.textContent = state.deviceFocus ? "×" : "⛶";
  button.title = state.deviceFocus ? "Exit device fullscreen" : "Focus device fullscreen";
  if (state.deviceFocus && document.documentElement.requestFullscreen) {
    try {
      await document.documentElement.requestFullscreen();
    } catch {
      // Browser policies can deny fullscreen; the in-app focus layout still works.
    }
  } else if (!state.deviceFocus && document.fullscreenElement && document.exitFullscreen) {
    try {
      await document.exitFullscreen();
    } catch {
      // The layout toggle remains usable if browser fullscreen is unavailable.
    }
  }
  addConsoleLine("info", state.deviceFocus ? "device focus mode enabled" : "device focus mode disabled");
});
$("#rotateDevice").addEventListener("click", () => {
  state.rotated = !state.rotated;
  $("#phone").classList.toggle("rotated", state.rotated);
  showToast(state.rotated ? "Device rotated to landscape." : "Device returned to portrait.");
});
$("#networkToggle").addEventListener("change", () => {
  updateNetworkIcon();
  addConsoleLine("info", `network ${$("#networkToggle").checked ? "enabled" : "disabled"}`);
  showDeviceToast($("#networkToggle").checked ? "Network enabled" : "Network disabled");
});
$("#darkToggle").addEventListener("change", () => {
  document.body.classList.toggle("dark-mode", $("#darkToggle").checked);
  addConsoleLine("info", `system theme set to ${$("#darkToggle").checked ? "dark" : "light"}`);
});
$("#biometricToggle").addEventListener("change", () => {
  showDeviceToast($("#biometricToggle").checked ? "Biometric sensor available" : "Biometric sensor disabled");
});
$("#locationToggle").addEventListener("change", () => showDeviceToast($("#locationToggle").checked ? "Mock location active" : "Location disabled"));
$("#completeNote").addEventListener("click", () => {
  if (state.noteComplete) return;
  state.noteComplete = true;
  $("#completeNote").textContent = "Completed";
  $(".note-progress span").style.width = "100%";
  $(".note-card-foot span").textContent = "3 of 3 complete";
  showDeviceToast("Note marked complete");
  addConsoleLine("pass", 'tap #complete-note -> note state updated');
});
$("#addNote").addEventListener("click", () => {
  showDeviceToast("New note flow opened");
  addConsoleLine("assert", 'tap #add-note -> "New note" flow visible');
});
$("#appMenu").addEventListener("click", () => {
  showDeviceToast("App menu opened");
  openMenu();
});
$("#statusBar").addEventListener("click", openShade);
$("#deviceBack").addEventListener("click", goBack);
$("#deviceHome").addEventListener("click", openHome);
$("#deviceRecents").addEventListener("click", openRecents);
$("#devicePower").addEventListener("click", () => showDeviceToast("Power button simulated"));
$("#deviceVolume").addEventListener("click", () => showDeviceToast("Volume event simulated"));
$("#gestureBar").addEventListener("click", openHome);
$("#settingsBack").addEventListener("click", goBack);
$("#closeShade").addEventListener("click", closeShade);
$("#resumeNotes").addEventListener("click", openNotes);
$("#clearRecents").addEventListener("click", () => {
  showDeviceToast("Recent tasks cleared");
  openHome();
});
$("#menuClose").addEventListener("click", closeMenu);
$("#menuNewNote").addEventListener("click", () => {
  closeMenu();
  $("#addNote").click();
});
$("#menuComplete").addEventListener("click", () => {
  closeMenu();
  $("#completeNote").click();
});
$("#openAllApps").addEventListener("click", () => showDeviceToast("All apps drawer opened"));
$("#launcherWeather").addEventListener("click", () => showDeviceToast("Weather details opened"));
$$("[data-launch-app]").forEach((button) => button.addEventListener("click", () => {
  const app = button.dataset.launchApp;
  if (app === "notes") openNotes();
  if (app === "settings") {
    setPhoneScreen("settings");
    addConsoleLine("info", "launcher -> settings opened");
  }
  if (app !== "notes" && app !== "settings") showDeviceToast(`${button.textContent.trim()} simulated`);
}));
$("#settingsNetwork").addEventListener("click", () => {
  $("#networkToggle").click();
  showDeviceToast("Network setting updated");
});
$("#settingsDisplay").addEventListener("click", () => {
  $("#darkToggle").click();
  showDeviceToast("Display theme updated");
});
$("#settingsBiometrics").addEventListener("click", () => {
  $("#biometricToggle").click();
  showDeviceToast("Biometric setting updated");
});
$("#settingsLocation").addEventListener("click", () => {
  $("#locationToggle").click();
  showDeviceToast("Location setting updated");
});
$("#phoneScreen").addEventListener("pointerdown", (event) => {
  state.gestureStart = { x: event.clientX, y: event.clientY };
});
$("#phoneScreen").addEventListener("pointerup", (event) => {
  if (!state.gestureStart) return;
  const start = state.gestureStart;
  const deltaX = event.clientX - start.x;
  const deltaY = event.clientY - start.y;
  state.gestureStart = null;
  if (Math.abs(deltaY) < 48 || Math.abs(deltaY) < Math.abs(deltaX)) return;
  if (deltaY < 0) openRecents();
  else if (start.y < 75 || event.clientY < 130) openShade();
  else openHome();
});

$("#commandForm").addEventListener("submit", (event) => {
  event.preventDefault();
  handleCommand($("#commandInput").value);
});
$$("[data-command]").forEach((button) => button.addEventListener("click", () => handleCommand(button.dataset.command)));

$("#openPalette").addEventListener("click", openPalette);
$("#closePalette").addEventListener("click", closePalette);
$("#paletteBackdrop").addEventListener("click", closePalette);
$$("[data-palette-action]").forEach((button) => button.addEventListener("click", () => {
  const action = button.dataset.paletteAction;
  closePalette();
  if (action === "build") buildApk();
  if (action === "install") installApk();
  if (action === "screenshot") captureScreenshot();
  if (action === "reset") resetLab();
}));

document.addEventListener("keydown", (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    openPalette();
  }
  if (event.key === "Escape") closePalette();
});
