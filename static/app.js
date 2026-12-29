// Calls your Flask API and returns { ok, status, data }. It never throws, so one place handles every error.
async function api(method, url, body) {
  const options = { method, headers: {} };
  if (body !== undefined) {
    options.headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(body);
  }
  try {
    const res = await fetch(url, options);
    const data = await res.json().catch(() => null);
    return { ok: res.ok, status: res.status, data };
  } catch (err) {
    return { ok: false, status: 0, data: { error: "Cannot reach the server. Is it running?" } };
  }
}

// Picks a readable message from an error reply such as {"error": "..."} or {"errors": {"name": "..."}}.
function errorText(data) {
  if (data && typeof data.error === "string") return data.error;
  if (data && data.errors && typeof data.errors === "object") return Object.values(data.errors).join(" ");
  return "Something went wrong. Please try again.";
}

// Team Availability page: fetches members, renders cards, and keeps the UI
// in sync with whatever the server actually saved.
const grid = document.getElementById("members");
const message = document.getElementById("message");
let members = [];

function updateCount() {
  const availableCount = members.filter((m) => m.available).length;
  document.getElementById("available-count").textContent = availableCount;
  document.getElementById("total-count").textContent = members.length;
}

function makeCard(member) {
  const card = document.createElement("article");
  card.className = "card " + (member.available ? "on" : "off");

  const name = document.createElement("h2");
  name.textContent = member.name;
  card.appendChild(name);

  const role = document.createElement("p");
  role.textContent = member.role;
  card.appendChild(role);

  const label = document.createElement("label");
  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.setAttribute("role", "switch");
  checkbox.checked = member.available;
  checkbox.addEventListener("change", () => toggle(member.id, checkbox, card));
  label.appendChild(checkbox);
  label.appendChild(document.createTextNode("Available"));
  card.appendChild(label);

  return card;
}

function render() {
  grid.replaceChildren(...members.map(makeCard));
  updateCount();
}

async function toggle(id, checkbox, card) {
  const wanted = checkbox.checked;
  checkbox.disabled = true;           // no second click while this one is being saved
  card.classList.add("pending");
  message.textContent = "";

  const result = await api("PATCH", `/members/${id}`, { available: wanted });

  if (result.ok) {
    const index = members.findIndex((m) => m.id === id);
    if (index !== -1) members[index] = result.data;
    card.className = "card " + (result.data.available ? "on" : "off");
    checkbox.checked = result.data.available;
    updateCount();
  } else {
    checkbox.checked = !wanted;       // switch it back: the server never confirmed this value
    card.className = "card " + (!wanted ? "on" : "off");
    message.textContent = errorText(result.data);
    message.className = "error";
  }

  card.classList.remove("pending");
  checkbox.disabled = false;
}

async function loadMembers() {
  const result = await api("GET", "/members");
  if (result.ok && Array.isArray(result.data)) {
    members = result.data;
    render();
  } else {
    message.textContent = errorText(result.data);
    message.className = "error";
  }
}

loadMembers();
