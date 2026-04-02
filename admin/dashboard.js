// Show department name from login
const dept = localStorage.getItem("department");
if (dept) {
  document.getElementById("deptName").innerText = dept;
}

function toggleMenu() {
  document.getElementById("menu").classList.toggle("hidden");
}

// ========== ANNOUNCEMENTS ==========

function showAlertForm() {
  document.getElementById("alertForm").classList.remove("hidden");
}

function closeAlertForm() {
  document.getElementById("alertForm").classList.add("hidden");
}

async function saveAnnouncement() {
  const title = document.getElementById("alertTitle").value.trim();
  const message = document.getElementById("alertMessage").value.trim();
  const category = document.getElementById("alertCategory").value;
  const dept = localStorage.getItem("department");

  if (!title || !message) {
    alert("⚠️ Please fill all fields");
    return;
  }

  try {
    const res = await fetch("https://urbanvoice-5qvw.onrender.com/api/announcements", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        content: message,
        department: dept || category,
      }),
    });

    const data = await res.json();
    if (res.ok) {
      alert("✅ Announcement Posted!");
      closeAlertForm();
    } else {
      alert("⚠️ " + data.error || data.message);
    }
  } catch (err) {
    alert("❌ Server not reachable. Please ensure backend is running.");
  }
}

// ========== EVENTS ==========

function showEventForm() {
  document.getElementById("eventForm").classList.remove("hidden");
}

function closeEventForm() {
  document.getElementById("eventForm").classList.add("hidden");
}

async function saveEvent() {
  const title = document.getElementById("eventTitle").value.trim();
  const description = document.getElementById("eventDescription").value.trim();
  const date = document.getElementById("eventDate").value;
  const category = document.getElementById("eventCategory").value;
  const dept = localStorage.getItem("department") || "General";

  if (!title || !description || !date) {
    alert("⚠️ Please fill all fields");
    return;
  }

  try {
    const res = await fetch("https://urbanvoice-5qvw.onrender.com/api/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        description,
        date,
        department: dept || category,
      }),
    });

    const data = await res.json();
    if (res.ok) {
      alert("✅ Event Posted!");
      closeEventForm();
    } else {
      alert("⚠️ " + data.error || data.message);
    }
  } catch (err) {
    alert("❌ Server not reachable. Please ensure backend is running.");
  }
}

// ========== SIDEBAR TOGGLE ==========
function toggleSidebar() {
  document.querySelector(".dashboard").classList.toggle("sidebar-open");
  document.querySelector(".sidebar").classList.toggle("open");
}

// ========== COMPLAINT SUMMARY (unchanged) ==========
function toggleSummaryPanel() {
  const panel = document.getElementById("summaryPanel");
  panel.classList.toggle("hidden");
  if (!panel.classList.contains("hidden")) renderSummary();
}

function buildSummary({ days = 7 } = {}) {
  const raw = JSON.parse(localStorage.getItem("complaints") || "[]");
  const now = Date.now();
  const msWindow = days * 24 * 60 * 60 * 1000;

  const filtered = raw.filter((c) => {
    if (!c || !c.date) return false;
    const t = Date.parse(c.date);
    if (isNaN(t)) return true;
    return now - t <= msWindow;
  });

  const totals = { totalComplaints: 0, byDept: {}, byTitle: {} };
  filtered.forEach((c) => {
    const cnt = Number(c.count || 1);
    totals.totalComplaints += cnt;
    const dept = c.department || "General";
    totals.byDept[dept] = (totals.byDept[dept] || 0) + cnt;
    const title = c.title || "Other";
    totals.byTitle[title] = (totals.byTitle[title] || 0) + cnt;
  });

  const topDepts = Object.entries(totals.byDept)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([k, v]) => ({ name: k, count: v }));

  const topTitles = Object.entries(totals.byTitle)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([k, v]) => ({ title: k, count: v }));

  return {
    windowDays: days,
    total: totals.totalComplaints,
    topDepts,
    topTitles,
    rawCount: filtered.length,
  };
}

function renderSummary(force = false) {
  const content = document.getElementById("summaryContent");
  if (!content) return;

  const summary = buildSummary({ days: 7 });
  const lines = [];
  lines.push(`<div class="summary-top">Last ${summary.windowDays} days — ${summary.total} reported</div>`);

  if (summary.topDepts.length) {
    lines.push('<div class="summary-stat"><div>Top departments</div><div></div></div>');
    summary.topDepts.forEach((d) => {
      lines.push(
        `<div style="display:flex;justify-content:space-between;padding:4px 0;"><span>${d.name}</span><span>${d.count}</span></div>`
      );
    });
  } else {
    lines.push('<div class="muted">No department-level complaints in this period.</div>');
  }

  if (summary.topTitles.length) {
    lines.push('<div style="margin-top:8px;font-weight:600">Top issues</div>');
    summary.topTitles.forEach((t) => {
      lines.push(
        `<div style="display:flex;justify-content:space-between;padding:4px 0;"><span>${t.title}</span><span>${t.count}</span></div>`
      );
    });
  }

  if (summary.total > 0) {
    const topDept = summary.topDepts[0];
    if (topDept && topDept.count / Math.max(1, summary.total) > 0.5) {
      lines.push(
        `<div style="margin-top:8px;font-size:13px;"><em>Notice:</em> ${topDept.name} is receiving most complaints — consider prioritizing resources there.</div>`
      );
    } else {
      lines.push(
        `<div style="margin-top:8px;font-size:13px;" class="muted">Distribution looks balanced across departments.</div>`
      );
    }
  }

  content.innerHTML = lines.join("");
}

document.addEventListener("DOMContentLoaded", () => {
  if (document.getElementById("summaryPanel")) {
    renderSummary();
  }
});
