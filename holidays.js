// Builds a switch for each holiday that's shown in holidays.config.js and
// mounts/unmounts that holiday's decorations. Only shown holidays are loaded.

const MODULES = {
  halloween: () => import("./halloween.js"),
  christmas: () => import("./christmas.js"),
};

const root = document.documentElement;
const prefs = window.holidayPrefs;
let holidays = {};
let activeId = null;

function swapText(id, toHoliday) {
  const attr = `${id}Text`;
  document.querySelectorAll(`[data-${id}-text]`).forEach((el) => {
    if (el.dataset.defaultText === undefined) {
      el.dataset.defaultText = el.textContent.trim();
    }
    el.textContent = toHoliday ? el.dataset[attr] : el.dataset.defaultText;
  });
}

function activate(id) {
  if (activeId) {
    holidays[activeId].unmount();
    swapText(activeId, false);
  }

  activeId = id && holidays[id] ? id : null;
  if (activeId) {
    root.dataset.theme = activeId;
    holidays[activeId].mount();
    swapText(activeId, true);
  } else {
    delete root.dataset.theme;
  }

  document.querySelectorAll("[data-holiday-toggle]").forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.holidayToggle === activeId));
  });
}

function buildToggle(id, holiday, controls) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = `holiday-toggle holiday-toggle--${id}`;
  button.dataset.holidayToggle = id;
  button.setAttribute("aria-pressed", "false");
  button.innerHTML = `
    <span class="holiday-toggle__icon" aria-hidden="true">${holiday.icon}</span>
    <span class="holiday-toggle__label">${holiday.label}</span>
    <span class="holiday-toggle__switch" aria-hidden="true"></span>
  `;
  button.addEventListener("click", () => {
    const turningOn = activeId !== id;
    prefs.set(id, turningOn);
    if (turningOn) {
      Object.keys(holidays).forEach((other) => {
        if (other !== id && prefs.isOn(other)) prefs.set(other, false);
      });
    }
    activate(turningOn ? id : null);
  });
  controls.append(button);
}

async function init() {
  const ids = prefs.shown().filter((id) => MODULES[id]);
  if (!ids.length) return;

  const loaded = await Promise.all(ids.map((id) => MODULES[id]()));
  holidays = Object.fromEntries(ids.map((id, i) => [id, loaded[i].default]));

  const controls = document.getElementById("holiday-controls");
  ids.forEach((id) => buildToggle(id, holidays[id], controls));
  activate(root.dataset.theme);
}

init();
