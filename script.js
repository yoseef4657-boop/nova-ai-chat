const chat = document.getElementById("chat");
const welcome = document.getElementById("welcome");
const composer = document.getElementById("composer");
const input = document.getElementById("messageInput");
const sidebar = document.getElementById("sidebar");
const sidebarBackdrop = document.getElementById("sidebarBackdrop");
const menuButton = document.getElementById("menuButton");
const sidebarClose = document.getElementById("sidebarClose");
const newChat = document.getElementById("newChat");

const responses = [
  "بالتأكيد. أقدر تساعدك في هذا. لنقسم الفكرة إلى خطوات واضحة ونختار أنسب طريقة للبدء.",
  "هذه نقطة جيدة. سأجمع لك الأساسيات أولًا، ثم أضيف اقتراحات عملية يمكنك تنفيذها مباشرة.",
  "يمكننا تنفيذه بهذه الطريقة: حدّد الهدف، اختر الجمهور المناسب، ثم اجعل التنفيذ بسيطًا وقابلًا للقياس."
];

function autoResize() {
  input.style.height = "auto";
  input.style.height = `${Math.min(input.scrollHeight, 120)}px`;
}

function addMessage(text, role) {
  welcome?.remove();
  const row = document.createElement("div");
  row.className = `message-row ${role}`;
  const bubble = document.createElement("div");
  bubble.className = "message";
  bubble.textContent = text;
  row.appendChild(bubble);
  chat.appendChild(row);
  chat.scrollTop = chat.scrollHeight;
}

function addTyping() {
  const row = document.createElement("div");
  row.className = "message-row assistant";
  row.id = "typing";
  row.innerHTML = '<div class="message typing"><span></span><span></span><span></span></div>';
  chat.appendChild(row);
  chat.scrollTop = chat.scrollHeight;
}

function sendMessage(text) {
  const clean = text.trim();
  if (!clean) return;
  addMessage(clean, "user");
  input.value = "";
  autoResize();
  addTyping();

  setTimeout(() => {
    document.getElementById("typing")?.remove();
    const index = Math.floor(Math.random() * responses.length);
    addMessage(responses[index], "assistant");
  }, 900);
}

composer.addEventListener("submit", (event) => {
  event.preventDefault();
  sendMessage(input.value);
});

input.addEventListener("input", autoResize);
input.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    sendMessage(input.value);
  }
});

document.querySelectorAll(".suggestion").forEach((button) => {
  button.addEventListener("click", () => sendMessage(button.dataset.prompt));
});

function setSidebar(open) {
  sidebar.classList.toggle("open", open);
  sidebarBackdrop.classList.toggle("open", open);
}

menuButton.addEventListener("click", () => setSidebar(true));
sidebarClose.addEventListener("click", () => setSidebar(false));
sidebarBackdrop.addEventListener("click", () => setSidebar(false));

newChat.addEventListener("click", () => {
  chat.innerHTML = "";
  chat.appendChild(welcome);
  setSidebar(false);
  input.focus();
});

document.addEventListener("keydown", (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    input.focus();
  }
});
