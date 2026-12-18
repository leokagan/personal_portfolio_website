// 1. Live Clock & Calendar (Navbar + Analog Wall Clock + Calendar Widget)
const TR_DAYS = ["Paz", "Pzt", "Sal", "Çar", "Per", "Cum", "Cmt"];
const TR_MONTHS = ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"];
const TR_MONTHS_LONG = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];

function updateDateTime() {
  const now = new Date();
  const navEl = document.getElementById("nav-datetime");
  const calWeekday = document.getElementById("cal-weekday");
  const calMonth = document.getElementById("cal-month");
  const hourHand = document.getElementById("clock-hour");
  const minuteHand = document.getElementById("clock-minute");
  const secondHand = document.getElementById("clock-second");
  const dockMonth = document.getElementById("dock-cal-month");
  const dockDay = document.getElementById("dock-cal-day");

  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");

  if (navEl) {
    navEl.textContent = `${now.getDate()} ${TR_MONTHS[now.getMonth()]} ${TR_DAYS[now.getDay()]} · ${hh}:${mm}`;
  }
  if (calWeekday) calWeekday.textContent = `${TR_DAYS[now.getDay()].toLocaleUpperCase("tr-TR")} ${now.getDate()}`;
  if (calMonth) calMonth.textContent = TR_MONTHS_LONG[now.getMonth()];
  if (dockMonth) dockMonth.textContent = TR_MONTHS[now.getMonth()].toLocaleUpperCase("tr-TR");
  if (dockDay) dockDay.textContent = String(now.getDate());

  const seconds = now.getSeconds();
  const minutes = now.getMinutes();
  const hours = now.getHours() % 12;

  const secDeg = seconds * 6;
  const minDeg = minutes * 6 + seconds * 0.1;
  const hourDeg = hours * 30 + minutes * 0.5;

  if (secondHand) secondHand.style.transform = `rotate(${secDeg}deg)`;
  if (minuteHand) minuteHand.style.transform = `rotate(${minDeg}deg)`;
  if (hourHand) hourHand.style.transform = `rotate(${hourDeg}deg)`;
}

function renderMonthlyCalendar() {
  const grid = document.getElementById("cal-grid-dates");
  if (!grid) return;
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const today = now.getDate();

  const firstDay = new Date(year, month, 1).getDay();
  const startOffset = (firstDay + 6) % 7; // Monday = 0
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  grid.innerHTML = "";
  for (let i = 0; i < startOffset; i++) {
    grid.appendChild(document.createElement("span"));
  }
  for (let d = 1; d <= daysInMonth; d++) {
    const cell = document.createElement("span");
    cell.textContent = d;
    if (d === today) cell.classList.add("is-today");
    grid.appendChild(cell);
  }
}

renderMonthlyCalendar();
updateDateTime();
setInterval(updateDateTime, 1000);

// 2. Live Bursa Weather (Open-Meteo API)
function mapWeatherCode(code) {
  if (code === 0) return { icon: "☀️", desc: "Açık" };
  if (code <= 3) return { icon: "⛅", desc: "Parçalı bulutlu" };
  if (code <= 48) return { icon: "🌫️", desc: "Sisli" };
  if (code <= 67) return { icon: "🌧️", desc: "Yağmurlu" };
  if (code <= 77) return { icon: "❄️", desc: "Karlı" };
  if (code <= 82) return { icon: "🌦️", desc: "Sağanak" };
  return { icon: "⛈️", desc: "Fırtına" };
}

async function fetchBursaWeather() {
  const tempEl = document.getElementById("weather-temp");
  const iconEl = document.getElementById("weather-icon");
  const descEl = document.getElementById("weather-desc");
  const weekEl = document.getElementById("weather-week");

  try {
    const res = await fetch(
      "https://api.open-meteo.com/v1/forecast?latitude=40.1885&longitude=29.0610&current_weather=true&daily=temperature_2m_max,weathercode&timezone=auto"
    );
    if (!res.ok) throw new Error("Weather fetch failed");
    const data = await res.json();
    const current = data.current_weather;
    const mapped = mapWeatherCode(current.weathercode);

    if (tempEl) tempEl.textContent = `${Math.round(current.temperature)}°`;
    if (iconEl) iconEl.textContent = mapped.icon;
    if (descEl) descEl.textContent = mapped.desc;

    if (weekEl && data.daily) {
      weekEl.innerHTML = "";
      data.daily.time.slice(0, 7).forEach((dateStr, i) => {
        const d = new Date(`${dateStr}T12:00:00`);
        const dayName = TR_DAYS[d.getDay()];
        const dayIcon = mapWeatherCode(data.daily.weathercode[i]).icon;
        const dayTemp = Math.round(data.daily.temperature_2m_max[i]);

        const col = document.createElement("div");
        col.className = "weather-day-col";
        col.innerHTML = `<span class="weather-day-name">${dayName}</span><span>${dayIcon}</span><span class="weather-day-temp">${dayTemp}°</span>`;
        weekEl.appendChild(col);
      });
    }
  } catch {
    if (tempEl) tempEl.textContent = "14°";
    if (iconEl) iconEl.textContent = "⛅";
    if (descEl) descEl.textContent = "Parçalı bulutlu";
    if (weekEl) {
      const fallback = [
        ["Cum", "⛅", 14], ["Cmt", "☀️", 16], ["Paz", "☀️", 17],
        ["Pzt", "⛅", 15], ["Sal", "🌧️", 12], ["Çar", "⛅", 13], ["Per", "☀️", 15]
      ];
      weekEl.innerHTML = fallback
        .map(([d, ic, t]) => `<div class="weather-day-col"><span class="weather-day-name">${d}</span><span>${ic}</span><span class="weather-day-temp">${t}°</span></div>`)
        .join("");
    }
  }
}

fetchBursaWeather();

// 3. Interactive Spotify Mini Player (with Web Audio API playback)
const spotifyBtn = document.getElementById("spotify-toggle");
const spotifyBar = document.getElementById("spotify-bar");
let isPlaying = false;
let progress = 38;
let spotifyTimer = null;
let audioCtx = null;
let noteTimer = null;

function playBeatStep(step) {
  if (!audioCtx) return;
  const now = audioCtx.currentTime;
  const notes = [261.63, 329.63, 392.0, 523.25];
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(notes[step % notes.length], now);
  gain.gain.setValueAtTime(0.08, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start(now);
  osc.stop(now + 0.36);
}

if (spotifyBtn && spotifyBar) {
  spotifyBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    isPlaying = !isPlaying;
    spotifyBtn.textContent = isPlaying ? "❚❚" : "▶";

    if (isPlaying) {
      if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      }
      if (audioCtx.state === "suspended") {
        audioCtx.resume();
      }
      let step = 0;
      playBeatStep(step++);
      noteTimer = setInterval(() => playBeatStep(step++), 450);
      spotifyTimer = setInterval(() => {
        progress = progress >= 100 ? 0 : progress + 1.5;
        spotifyBar.style.width = `${progress}%`;
      }, 400);
    } else {
      clearInterval(spotifyTimer);
      clearInterval(noteTimer);
    }
  });
}

// 4. Draggable Widgets & Folders inside Desktop Stage
const stage = document.getElementById("desktop-stage");
const draggables = document.querySelectorAll("[data-draggable]");
const desktopLayout = window.matchMedia("(min-width: 1101px)");
let topZ = 20;

function clearDragStyles() {
  draggables.forEach((el) => {
    el.style.left = "";
    el.style.top = "";
    el.style.right = "";
    el.style.zIndex = "";
    el.classList.remove("is-dragging");
  });
}

desktopLayout.addEventListener("change", () => {
  if (!desktopLayout.matches) clearDragStyles();
});

draggables.forEach((el) => {
  let startX = 0;
  let startY = 0;
  let origLeft = 0;
  let origTop = 0;
  let dragging = false;
  let hasMoved = false;

  el.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button")) return;
    if (!desktopLayout.matches) return;
    dragging = true;
    hasMoved = false;
    topZ += 1;
    el.style.zIndex = topZ;
    el.classList.add("is-dragging");
    el.setPointerCapture(e.pointerId);

    origLeft = el.offsetLeft;
    origTop = el.offsetTop;
    el.style.right = "auto";
    el.style.left = `${origLeft}px`;
    el.style.top = `${origTop}px`;

    startX = e.clientX;
    startY = e.clientY;
  });

  el.addEventListener("pointermove", (e) => {
    if (!dragging || !stage) return;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
      hasMoved = true;
    }

    const maxLeft = stage.clientWidth - el.offsetWidth - 8;
    const maxTop = stage.clientHeight - el.offsetHeight - 8;

    const nextLeft = Math.max(8, Math.min(origLeft + dx, maxLeft));
    const nextTop = Math.max(8, Math.min(origTop + dy, maxTop));

    el.style.left = `${nextLeft}px`;
    el.style.top = `${nextTop}px`;
  });

  const stopDrag = () => {
    if (!dragging) return;
    dragging = false;
    el.classList.remove("is-dragging");
  };

  el.addEventListener("pointerup", stopDrag);
  el.addEventListener("pointercancel", stopDrag);
  el.addEventListener("click", (e) => {
    if (hasMoved) {
      e.preventDefault();
      hasMoved = false;
    }
  });
});

// 5. Scroll-Triggered Stacked Folders (Row 5)
const foldersSection = document.getElementById("folders-stack");
const stackFolders = document.querySelectorAll(".stack-folder");

function updateFolderStack() {
  if (!foldersSection || stackFolders.length === 0) return;

  const rect = foldersSection.getBoundingClientRect();
  const scrollable = foldersSection.offsetHeight - window.innerHeight;
  if (scrollable <= 0) return;

  const progress = Math.max(0, Math.min(1, -rect.top / scrollable));

  stackFolders.forEach((folder, idx) => {
    const threshold = idx * 0.22;
    if (progress >= threshold) {
      folder.classList.add("is-visible");
    } else {
      folder.classList.remove("is-visible");
    }
  });
}

window.addEventListener("scroll", updateFolderStack, { passive: true });
window.addEventListener("resize", updateFolderStack);
updateFolderStack();
