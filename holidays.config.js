// ============================================================
//  HOLIDAY SWITCHBOARD — edit these to change what's on the site
//
//  show:        true  = the holiday's switch appears on the site
//               false = hidden (the code stays in the repo for next year)
//  onByDefault: true  = starts switched ON for anyone who hasn't
//                       flipped the switch yet this year
//
//  Preview any holiday (even hidden ones) without changing this file:
//    https://jbfleesny.github.io/?holiday=halloween
// ============================================================
window.HOLIDAYS = {
  halloween: { show: false, onByDefault: true },
  christmas: { show: true, onByDefault: true },
};

// ---- Nothing below here needs editing. ----
// Loaded as a regular (blocking) script in <head> so the theme is set
// before the first paint and the default blue theme never flashes.
(function () {
  var config = window.HOLIDAYS;
  var preview = new URLSearchParams(location.search).get("holiday");
  var year = new Date().getFullYear();

  function storageKey(id) {
    return id + "Mode:" + year;
  }

  function isOn(id) {
    var stored = null;
    try {
      stored = localStorage.getItem(storageKey(id));
    } catch (e) {}
    return stored === "on" || (stored === null && Boolean(config[id].onByDefault));
  }

  function shown() {
    return Object.keys(config).filter(function (id) {
      return config[id].show || id === preview;
    });
  }

  function resolveTheme() {
    if (preview && config[preview]) return preview;
    var ids = shown();
    for (var i = 0; i < ids.length; i++) {
      if (isOn(ids[i])) return ids[i];
    }
    return null;
  }

  window.holidayPrefs = {
    shown: shown,
    isOn: isOn,
    set: function (id, on) {
      try {
        localStorage.setItem(storageKey(id), on ? "on" : "off");
      } catch (e) {}
    },
  };

  var theme = resolveTheme();
  if (theme) document.documentElement.dataset.theme = theme;
})();
