// -------------------- MENU & SIDEBAR --------------------
function toggleMenu() {
  document.getElementById("menu").classList.toggle("hidden");
}

function toggleSidebar() {
  document.querySelector(".dashboard").classList.toggle("sidebar-open");
  document.querySelector(".sidebar").classList.toggle("open");
}

function toggleMenuDropdown() {
  document.getElementById("menuDropdown").classList.toggle("hidden");
}

// -------------------- LOAD ON WINDOW --------------------
window.onload = function() {
  const dept = localStorage.getItem("adminDept");
  if (dept) {
    document.getElementById("deptName").innerText = dept.toUpperCase();
  }

  const user = localStorage.getItem("username");
  if (user) {
    document.querySelector(".profile span").textContent = user;
  }
};

// -------------------- NOTIFICATIONS --------------------
const notifBadge = document.getElementById("notifCount");
const notifDropdown = document.getElementById("notifDropdown");

// Load announcements + events from localStorage
let alerts = JSON.parse(localStorage.getItem("announcements")) || [];
let events = JSON.parse(localStorage.getItem("events")) || [];

// Combine local announcements/events
function getLocalNotifications() {
  let allLocal = [];

  alerts.forEach(a => {
    allLocal.push({
      type: "Announcement",
      title: a.title,
      content: a.content || "",
      category: a.category || "",
      department: a.department || "",
      date: a.date
    });
  });

  events.forEach(e => {
    allLocal.push({
      type: "Event",
      title: e.title,
      description: e.description || "",
      category: e.category || "",
      department: e.department || "",
      date: e.date
    });
  });

  return allLocal.sort((a, b) => new Date(b.date) - new Date(a.date));
}

// Fetch backend notifications
async function getBackendNotifications() {
  try {
    const res = await fetch("https://urbanvoice-5qvw.onrender.com/api/notifications");
    const notifications = await res.json();
    return notifications.map(n => ({
      type: "Notification",
      title: n.message,
      date: n.date
    }));
  } catch (err) {
    console.error("Error fetching backend notifications:", err);
    return [];
  }
}

// Merge all notifications and update dropdown + badge
async function updateNotifications() {
  const localNotifs = getLocalNotifications();
  const backendNotifs = await getBackendNotifications();

  // Merge all notifications
  let allItems = [...localNotifs, ...backendNotifs];
  allItems.sort((a, b) => new Date(b.date) - new Date(a.date));

  // Badge count: new backend + new local notifications
  let backendCount = backendNotifs.length;
  let localCount = localNotifs.length;
  let lastSeen = parseInt(localStorage.getItem("lastSeenTotal") || "0");
  let newLocalCount = localCount - lastSeen;
  let totalNew = backendCount + (newLocalCount > 0 ? newLocalCount : 0);
  notifBadge.innerText = totalNew > 0 ? totalNew : "0";

  // Fill dropdown (latest 5)
  notifDropdown.innerHTML = "";
  if (allItems.length === 0) {
    notifDropdown.innerHTML = "<p>No notifications</p>";
  } else {
    allItems.slice(0, 5).forEach(item => {
      let div = document.createElement("div");
      div.style.padding = "5px 8px";
      div.style.borderBottom = "1px solid #ddd";

      if (item.type === "Notification") {
        div.innerHTML = `<strong>🔔 ${item.title}</strong><br><small>${item.date ? new Date(item.date).toLocaleString() : ""}</small>`;
      } else if (item.type === "Announcement") {
        div.innerHTML = `<strong>📢 ${item.title}</strong><br>${item.category} - ${item.department}<br>${item.content}<br><small>${item.date ? new Date(item.date).toLocaleString() : ""}</small>`;
      } else if (item.type === "Event") {
        div.innerHTML = `<strong>🎉 ${item.title}</strong><br>${item.category} - ${item.department}<br>${item.description}<br><small>${item.date ? new Date(item.date).toLocaleString() : ""}</small>`;
      }

      notifDropdown.appendChild(div);
    });
  }
}

// Open dropdown and mark notifications as read
async function openNotifications() {
  notifDropdown.classList.toggle("hidden");

  if (!notifDropdown.classList.contains("hidden")) {
    // Mark backend notifications as read
    await fetch("https://urbanvoice-5qvw.onrender.com/api/notifications/read", { method: "PATCH" });

    // Update last seen for local notifications
    let allLocal = getLocalNotifications();
    localStorage.setItem("lastSeenTotal", allLocal.length);

    updateNotifications();
  }
}

// Poll every 5 seconds
setInterval(updateNotifications, 5000);
updateNotifications(); // Initial fetch
