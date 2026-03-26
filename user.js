function showUserLogin() {
  document.getElementById("roleSelection").style.display = "none";
  document.getElementById("adminLogin").classList.add("hidden");
  document.getElementById("userRegister").classList.add("hidden");
  document.getElementById("userLogin").classList.remove("hidden");
}

function showRegister() {
  document.getElementById("userLogin").classList.add("hidden");
  document.getElementById("userRegister").classList.remove("hidden");
}

function showAdminLogin() {
  document.getElementById("roleSelection").style.display = "none";
  document.getElementById("userLogin").classList.add("hidden");
  document.getElementById("userRegister").classList.add("hidden");
  document.getElementById("adminLogin").classList.remove("hidden");
}
function userLogin(event) {
  event.preventDefault(); // stop reload
  const name = document.getElementById("userName").value;
  const password = document.getElementById("userPassword").value;

  // just a dummy check for demo
  if (name && password) {
    // save in localStorage
    localStorage.setItem("role", "USER");
    localStorage.setItem("username", name);
    // redirect to user dashboard
    window.location.href = "dashboard.html";
  } else {
    alert("Please enter valid details");
  }
}

function adminLogin(event) {
  event.preventDefault();
  const dept = document.getElementById("adminDept").value;
  const password = document.getElementById("adminPassword").value;

  if (dept && password) {
    localStorage.setItem("role", "ADMIN");
    localStorage.setItem("department", dept);
    window.location.href = "admin-dashboard.html";
  } else {
    alert("Enter department & password");
  }
}
