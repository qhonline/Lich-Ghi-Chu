(function () {
  const STORAGE_KEY = "lich_ghi_chu_notes_v1";
  const DOW_LABELS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];

  const now = new Date();
  let notesMap = loadNotes();
  let startMonday = getMonday(now);
  let expandedKey = null;

  const calendarRowsEl = document.getElementById("calendarRows");
  const rangeTitleEl = document.getElementById("rangeTitle");
  const prevBtn = document.getElementById("prevBtn");
  const nextBtn = document.getElementById("nextBtn");
  const todayBtn = document.getElementById("todayBtn");
  const menuBtn = document.getElementById("menuBtn");
  const modalBackdrop = document.getElementById("modalBackdrop");
  const closeModalBtn = document.getElementById("closeModalBtn");
  const searchInput = document.getElementById("searchInput");
  const searchResults = document.getElementById("searchResults");
  const exportBtn = document.getElementById("exportBtn");
  const importFile = document.getElementById("importFile");

  function loadNotes() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  function saveNotes() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(notesMap));
  }

  function toDateKey(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function getMonday(date) {
    const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const day = d.getDay(); // 0 = Sun, 1 = Mon...
    const diff = day === 0 ? -6 : 1 - day;
    d.setDate(d.getDate() + diff);
    return d;
  }

  function addDays(date, days) {
    const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    d.setDate(d.getDate() + days);
    return d;
  }

  function formatLunarShort(lunar) {
    const d = String(lunar.day).padStart(2, "0");
    const m = String(lunar.month).padStart(2, "0");
    if (lunar.day === 1 || lunar.day === 15) {
      return `${d}/${m}${lunar.leap ? "*" : ""}`;
    }
    return `${d}/${m}`;
  }

  function fitNotesCell(list) {
    const chips = list.querySelectorAll(".note-chip");
    if (!chips.length || list.clientHeight <= 0) return;

    let size = 16;
    const minSize = 7.5;

    const applySize = (s) => {
      const pad = s <= 10 ? "1px 3px" : "2px 4px";
      const lh = s <= 10 ? "1.15" : "1.25";
      list.style.gap = s <= 10 ? "1.5px" : "2px";
      chips.forEach((c) => {
        c.style.fontSize = s + "px";
        c.style.padding = pad;
        c.style.lineHeight = lh;
      });
    };

    applySize(size);

    while (size > minSize && list.scrollHeight > list.clientHeight) {
      size -= 0.5;
      applySize(size);
    }
  }

  function fitAllNoteCells() {
    document.querySelectorAll(".day-cell:not(.expanded) .notes-list").forEach(fitNotesCell);
  }

  function updateHeaderTitle() {
    const endDate = addDays(startMonday, 27);
    const m1 = startMonday.getMonth() + 1;
    const y1 = startMonday.getFullYear();
    const m2 = endDate.getMonth() + 1;
    const y2 = endDate.getFullYear();
    if (m1 === m2 && y1 === y2) {
      rangeTitleEl.textContent = `Tháng ${m1}, ${y1}`;
    } else if (y1 === y2) {
      rangeTitleEl.textContent = `T${m1} - T${m2}, ${y1}`;
    } else {
      rangeTitleEl.textContent = `T${m1}/${y1} - T${m2}/${y2}`;
    }
  }

  function getFourWeeks(startMon) {
    const weeks = [];
    for (let w = 0; w < 4; w++) {
      const week = [];
      for (let d = 0; d < 7; d++) {
        week.push(addDays(startMon, w * 7 + d));
      }
      weeks.push(week);
    }
    return weeks;
  }

  function render() {
    updateHeaderTitle();
    calendarRowsEl.innerHTML = "";
    const todayKey = toDateKey(new Date());
    const weeks = getFourWeeks(startMonday);

    weeks.forEach((weekDates) => {
      const weekRow = document.createElement("div");
      weekRow.className = "week-row";

      let weekHasExpanded = false;
      const weekDays = weekDates.map((dateObj, d) => {
        const key = toDateKey(dateObj);
        if (key === expandedKey) weekHasExpanded = true;
        return { dateObj, key, dowIdx: d };
      });

      if (expandedKey) {
        weekRow.classList.add(weekHasExpanded ? "has-expanded" : "has-other-expanded");
      }

      weekDays.forEach(({ dateObj, key, dowIdx }) => {
        const notes = notesMap[key] || [];
        const isExpanded = key === expandedKey;
        const isToday = key === todayKey;
        const isSunday = dowIdx === 6;
        const lunar = window.LunarCalendar.solarToLunar(
          dateObj.getDate(),
          dateObj.getMonth() + 1,
          dateObj.getFullYear()
        );
        const isLunarSpecial = lunar.day === 1 || lunar.day === 15;

        const cell = document.createElement("div");
        cell.className = [
          "day-cell",
          notes.length > 0 ? "has-notes" : "empty",
          isExpanded ? "expanded" : "",
          isToday ? "is-today" : "",
          isSunday ? "is-sunday" : "",
        ]
          .filter(Boolean)
          .join(" ");

        if (!isExpanded) {
          cell.addEventListener("click", () => {
            expandedKey = key;
            render();
            const input = cell.parentElement?.querySelector(".note-input");
            // Focus will happen after re-render
            requestAnimationFrame(() => {
              const activeInput = document.querySelector(".day-cell.expanded .note-input");
              if (activeInput) activeInput.focus();
            });
          });
        }

        // Header
        const header = document.createElement("div");
        header.className = "cell-header";

        if (isExpanded) {
          const left = document.createElement("div");
          left.className = "expanded-date-left";
          left.innerHTML = `
            <span class="dow">${DOW_LABELS[dowIdx]}</span>
            <span class="solar-num">${dateObj.getDate()}/${dateObj.getMonth() + 1}</span>
            <span class="lunar-num ${isLunarSpecial ? "special" : ""}">(${formatLunarShort(lunar)} ÂL)</span>
          `;
          const closeBtn = document.createElement("button");
          closeBtn.className = "close-btn";
          closeBtn.type = "button";
          closeBtn.textContent = "Thu gọn";
          closeBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            expandedKey = null;
            render();
          });
          header.appendChild(left);
          header.appendChild(closeBtn);
        } else {
          header.innerHTML = `
            <span class="dow">${DOW_LABELS[dowIdx]}</span>
            <span class="solar-num">${dateObj.getDate()}</span>
            <span class="lunar-num ${isLunarSpecial ? "special" : ""}">${formatLunarShort(lunar)}</span>
          `;
        }
        cell.appendChild(header);

        // Body
        if (isExpanded) {
          const body = document.createElement("div");
          body.className = "expanded-body";

          const list = document.createElement("div");
          list.className = "expanded-notes";
          if (notes.length === 0) {
            const emptyHint = document.createElement("div");
            emptyHint.style.cssText = "font-size:12px;color:var(--text-muted);padding:6px 2px;";
            emptyHint.textContent = "Chưa có ghi chú. Nhập bên dưới để thêm (tối đa ~10 dòng).";
            list.appendChild(emptyHint);
          } else {
            notes.forEach((text, idx) => {
              const item = document.createElement("div");
              item.className = "expanded-note-item";

              const span = document.createElement("span");
              span.className = "expanded-note-text";
              span.textContent = text;
              span.title = "Chạm để sửa";
              span.addEventListener("click", () => {
                const edited = prompt("Sửa ghi chú:", text);
                if (edited !== null) {
                  const trimmed = edited.trim();
                  if (trimmed) {
                    notesMap[key][idx] = trimmed;
                  } else {
                    notesMap[key].splice(idx, 1);
                    if (notesMap[key].length === 0) delete notesMap[key];
                  }
                  saveNotes();
                  render();
                }
              });

              const delBtn = document.createElement("button");
              delBtn.className = "del-note-btn";
              delBtn.type = "button";
              delBtn.textContent = "✕";
              delBtn.ariaLabel = "Xóa dòng";
              delBtn.addEventListener("click", () => {
                notesMap[key].splice(idx, 1);
                if (notesMap[key].length === 0) delete notesMap[key];
                saveNotes();
                render();
              });

              item.appendChild(span);
              item.appendChild(delBtn);
              list.appendChild(item);
            });
          }

          const inputRow = document.createElement("form");
          inputRow.className = "note-input-row";
          const input = document.createElement("input");
          input.className = "note-input";
          input.type = "text";
          input.placeholder = "Thêm dòng ghi chú...";
          const addBtn = document.createElement("button");
          addBtn.className = "add-btn";
          addBtn.type = "submit";
          addBtn.textContent = "Lưu";

          inputRow.addEventListener("submit", (e) => {
            e.preventDefault();
            const val = input.value.trim();
            if (!val) return;
            if (!notesMap[key]) notesMap[key] = [];
            notesMap[key].push(val);
            saveNotes();
            expandedKey = null;
            render();
          });

          inputRow.appendChild(input);
          inputRow.appendChild(addBtn);
          body.appendChild(list);
          body.appendChild(inputRow);
          cell.appendChild(body);
        } else if (notes.length > 0) {
          const list = document.createElement("div");
          list.className = "notes-list";
          notes.forEach((n) => {
            const chip = document.createElement("div");
            chip.className = "note-chip";
            chip.textContent = n;
            list.appendChild(chip);
          });
          cell.appendChild(list);
        }

        weekRow.appendChild(cell);
      });

      calendarRowsEl.appendChild(weekRow);
    });

    requestAnimationFrame(fitAllNoteCells);
    setTimeout(fitAllNoteCells, 240);
  }

  window.addEventListener("resize", () => requestAnimationFrame(fitAllNoteCells));

  function shiftWeeks(deltaWeeks) {
    expandedKey = null;
    startMonday = addDays(startMonday, deltaWeeks * 7);
    render();
  }

  // Navigation
  prevBtn.addEventListener("click", () => shiftWeeks(-4));
  nextBtn.addEventListener("click", () => shiftWeeks(4));

  todayBtn.addEventListener("click", () => {
    expandedKey = null;
    startMonday = getMonday(new Date());
    render();
  });

  // Swipe left/right on calendar to switch 4 weeks
  let touchStartX = 0;
  let touchStartY = 0;
  calendarRowsEl.addEventListener(
    "touchstart",
    (e) => {
      if (expandedKey) return;
      touchStartX = e.changedTouches[0].clientX;
      touchStartY = e.changedTouches[0].clientY;
    },
    { passive: true }
  );
  calendarRowsEl.addEventListener(
    "touchend",
    (e) => {
      if (expandedKey) return;
      const dx = e.changedTouches[0].clientX - touchStartX;
      const dy = e.changedTouches[0].clientY - touchStartY;
      if (Math.abs(dx) > 65 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        shiftWeeks(dx < 0 ? 4 : -4);
      }
    },
    { passive: true }
  );

  // Modal: Search & Backup
  menuBtn.addEventListener("click", () => {
    modalBackdrop.classList.remove("hidden");
    renderSearchResults("");
    searchInput.value = "";
    searchInput.focus();
  });

  closeModalBtn.addEventListener("click", () => {
    modalBackdrop.classList.add("hidden");
  });

  modalBackdrop.addEventListener("click", (e) => {
    if (e.target === modalBackdrop) modalBackdrop.classList.add("hidden");
  });

  searchInput.addEventListener("input", () => {
    renderSearchResults(searchInput.value.trim().toLowerCase());
  });

  function renderSearchResults(query) {
    searchResults.innerHTML = "";
    const keys = Object.keys(notesMap).sort();
    const matches = [];
    keys.forEach((k) => {
      const list = notesMap[k] || [];
      const filtered = query ? list.filter((t) => t.toLowerCase().includes(query)) : list;
      if (filtered.length > 0) {
        matches.push({ key: k, items: filtered });
      }
    });

    if (matches.length === 0) {
      searchResults.innerHTML = `<div style="font-size:13px;color:var(--text-muted);text-align:center;padding:12px;">Không có ghi chú nào.</div>`;
      return;
    }

    matches.forEach(({ key, items }) => {
      const [y, m, d] = key.split("-").map(Number);
      const lunar = window.LunarCalendar.solarToLunar(d, m, y);
      const div = document.createElement("div");
      div.className = "search-item";
      div.innerHTML = `
        <div style="font-weight:700;color:var(--primary);margin-bottom:2px;">${d}/${m}/${y} (${formatLunarShort(lunar)} ÂL)</div>
        <div>${items.map((x) => `• ${escapeHtml(x)}`).join("<br/>")}</div>
      `;
      div.addEventListener("click", () => {
        startMonday = getMonday(new Date(y, m - 1, d));
        expandedKey = key;
        modalBackdrop.classList.add("hidden");
        render();
      });
      searchResults.appendChild(div);
    });
  }

  function escapeHtml(str) {
    return str.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  exportBtn.addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(notesMap, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `lich-ghi-chu-${toDateKey(new Date())}.json`;
    a.click();
    URL.revokeObjectURL(url);
  });

  importFile.addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        if (typeof parsed === "object" && parsed !== null) {
          notesMap = parsed;
          saveNotes();
          render();
          modalBackdrop.classList.add("hidden");
        }
      } catch {
        alert("File không hợp lệ.");
      }
    };
    reader.readAsText(file);
    importFile.value = "";
  });

  // Register Service Worker for offline PWA
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }

  render();
})();
