// 1. Live Clock & Calendar (Navbar + Analog Wall Clock + Calendar Widget)
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTHS_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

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
    navEl.textContent = `${DAYS[now.getDay()]} ${now.getDate()} ${MONTHS[now.getMonth()]} · ${hh}:${mm}`;
  }
  if (calWeekday) calWeekday.textContent = `${DAYS[now.getDay()].toUpperCase()} ${now.getDate()}`;
  if (calMonth) calMonth.textContent = MONTHS_LONG[now.getMonth()];
  if (dockMonth) dockMonth.textContent = MONTHS[now.getMonth()].toUpperCase();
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
  if (code === 0) return { icon: "☀️", desc: "Clear" };
  if (code <= 3) return { icon: "⛅", desc: "Partly cloudy" };
  if (code <= 48) return { icon: "🌫️", desc: "Foggy" };
  if (code <= 67) return { icon: "🌧️", desc: "Rainy" };
  if (code <= 77) return { icon: "❄️", desc: "Snowy" };
  if (code <= 82) return { icon: "🌦️", desc: "Showers" };
  return { icon: "⛈️", desc: "Thunderstorm" };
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
        const dayName = DAYS[d.getDay()];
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
    if (descEl) descEl.textContent = "Partly cloudy";
    if (weekEl) {
      const fallback = [
        ["Fri", "⛅", 14], ["Sat", "☀️", 16], ["Sun", "☀️", 17],
        ["Mon", "⛅", 15], ["Tue", "🌧️", 12], ["Wed", "⛅", 13], ["Thu", "☀️", 15]
      ];
      weekEl.innerHTML = fallback
        .map(([d, ic, t]) => `<div class="weather-day-col"><span class="weather-day-name">${d}</span><span>${ic}</span><span class="weather-day-temp">${t}°</span></div>`)
        .join("");
    }
  }
}

fetchBursaWeather();

// 3. Interactive Spotify Mini Player (Real Audio Playback)
const spotifyBtn = document.getElementById("spotify-toggle");
const spotifyBar = document.getElementById("spotify-bar");
const spotifyAudio = document.getElementById("spotify-audio");
const CLIP_START = 0;
const CLIP_END = 23.5; // abc.m4a is about 23.8 s long

if (spotifyBtn && spotifyBar && spotifyAudio) {
  spotifyBar.style.width = "0%";

  spotifyAudio.addEventListener("timeupdate", () => {
    if (spotifyAudio.currentTime >= CLIP_END) {
      spotifyAudio.pause();
      spotifyAudio.currentTime = CLIP_START;
      spotifyBtn.textContent = "▶";
      spotifyBar.style.width = "0%";
      return;
    }
    const elapsed = Math.max(0, spotifyAudio.currentTime - CLIP_START);
    const pct = Math.min(100, (elapsed / (CLIP_END - CLIP_START)) * 100);
    spotifyBar.style.width = `${pct}%`;
  });

  spotifyAudio.addEventListener("ended", () => {
    spotifyAudio.currentTime = CLIP_START;
    spotifyBtn.textContent = "▶";
    spotifyBar.style.width = "0%";
  });

  spotifyBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    if (spotifyAudio.paused) {
      if (spotifyAudio.currentTime < CLIP_START || spotifyAudio.currentTime >= CLIP_END) {
        spotifyAudio.currentTime = CLIP_START;
      }
      spotifyAudio.play();
      spotifyBtn.textContent = "❚❚";
    } else {
      spotifyAudio.pause();
      spotifyBtn.textContent = "▶";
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
    const interactive = e.target.closest("button, a");
    if (interactive && interactive !== el) return;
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

// 5. Row 6 Work Items Smooth Scroll Reveal
const workItems = document.querySelectorAll(".work-item");
if ("IntersectionObserver" in window && workItems.length) {
  const workObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-revealed");
          workObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.15 }
  );
  workItems.forEach((item) => workObserver.observe(item));
} else {
  workItems.forEach((item) => item.classList.add("is-revealed"));
}
