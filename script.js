const chat = document.getElementById("chat");
const welcome = document.getElementById("welcome");
const composer = document.getElementById("composer");
const input = document.getElementById("messageInput");
const sidebar = document.getElementById("sidebar");
const sidebarBackdrop = document.getElementById("sidebarBackdrop");
const menuButton = document.getElementById("menuButton");
const sidebarClose = document.getElementById("sidebarClose");
const newChat = document.getElementById("newChat");
const keyDialog = document.getElementById("keyDialog");
const keyForm = document.getElementById("keyForm");
const apiKeyInput = document.getElementById("apiKeyInput");
const keyDialogStatus = document.getElementById("keyDialogStatus");
const apiKeyButton = document.getElementById("apiKeyButton");
const sendButton = document.getElementById("sendButton");

const apiKeyStorageKey = "nova-gemini-api-key";
const systemInstruction = "أنت NOVA، مساعد ذكي ودود. أجب بلغة المستخدم، وبالعربية الواضحة عندما يكتب بالعربية. قدّم إجابات مفيدة ودقيقة، واذكر بوضوح عندما لا تعرف.";
const conversation = [];
let apiKey = "";
let isSending = false;
let currentRequest;

try {
  apiKey = localStorage.getItem(apiKeyStorageKey) || "";
} catch {
  apiKeyButton.title = "تعذّر الوصول إلى التخزين المحلي";
}

function autoResize() {
  input.style.height = "auto";
  input.style.height = `${Math.min(input.scrollHeight, 120)}px`;
}

function addMessage(text, role, isError = false) {
  welcome?.remove();
  const row = document.createElement("div");
  row.className = `message-row ${role}`;
  const bubble = document.createElement("div");
  bubble.className = `message${isError ? " message-error" : ""}`;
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

function openKeyDialog() {
  apiKeyInput.value = "";
  apiKeyInput.placeholder = apiKey ? "أدخل مفتاحًا جديدًا لاستبدال المحفوظ" : "AIza...";
  keyDialogStatus.textContent = apiKey ? "يوجد مفتاح محفوظ في هذا المتصفح." : "";
  document.getElementById("removeApiKey").hidden = !apiKey;
  keyDialog.showModal();
  apiKeyInput.focus();
}

function setSending(sending) {
  isSending = sending;
  sendButton.disabled = sending;
  sendButton.setAttribute("aria-label", sending ? "جارٍ الإرسال" : "إرسال");
}

async function sendMessage(text) {
  const clean = text.trim();
  if (!clean || isSending) return;

  if (!apiKey) {
    keyDialogStatus.textContent = "";
    openKeyDialog();
    return;
  }

  addMessage(clean, "user");
  conversation.push({ role: "user", parts: [{ text: clean }] });
  input.value = "";
  autoResize();
  addTyping();
  setSending(true);
  currentRequest = new AbortController();

  try {
    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey
        },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemInstruction }] },
          contents: conversation,
          generationConfig: { temperature: 0.7 }
        }),
        signal: currentRequest.signal
      }
    );

    const result = await response.json();
    if (!response.ok) {
      const message = result.error?.message || `طلب Gemini لم ينجح (HTTP ${response.status}).`;
      throw new Error(message);
    }

    const answer = result.candidates?.[0]?.content?.parts
      ?.map((part) => part.text || "")
      .join("")
      .trim();

    if (!answer) {
      throw new Error("لم يرجع Gemini نصًا. جرّب إرسال السؤال مرة أخرى.");
    }

    conversation.push({ role: "model", parts: [{ text: answer }] });
    addMessage(answer, "assistant");
  } catch (error) {
    if (error.name !== "AbortError") {
      conversation.pop();
      addMessage(`تعذّر الحصول على رد من Gemini: ${error.message}`, "assistant", true);
    }
  } finally {
    document.getElementById("typing")?.remove();
    setSending(false);
    currentRequest = undefined;
    input.focus();
  }
}

composer.addEventListener("submit", (event) => {
  event.preventDefault();
  void sendMessage(input.value);
});

input.addEventListener("input", autoResize);
input.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    void sendMessage(input.value);
  }
});

document.querySelectorAll(".suggestion").forEach((button) => {
  button.addEventListener("click", () => void sendMessage(button.dataset.prompt));
});

function setSidebar(open) {
  sidebar.classList.toggle("open", open);
  sidebarBackdrop.classList.toggle("open", open);
}

menuButton.addEventListener("click", () => setSidebar(true));
sidebarClose.addEventListener("click", () => setSidebar(false));
sidebarBackdrop.addEventListener("click", () => setSidebar(false));
apiKeyButton.addEventListener("click", openKeyDialog);
document.getElementById("closeKeyDialog").addEventListener("click", () => keyDialog.close());

keyForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const newKey = apiKeyInput.value.trim();
  if (!newKey) {
    keyDialogStatus.textContent = "أدخل مفتاح API أولًا.";
    return;
  }

  try {
    localStorage.setItem(apiKeyStorageKey, newKey);
    apiKey = newKey;
    keyDialog.close();
    if (input.value.trim()) void sendMessage(input.value);
  } catch {
    keyDialogStatus.textContent = "تعذّر حفظ المفتاح في المتصفح. تحقق من إعدادات التخزين ثم أعد المحاولة.";
  }
});

document.getElementById("removeApiKey").addEventListener("click", () => {
  try {
    localStorage.removeItem(apiKeyStorageKey);
    apiKey = "";
    keyDialogStatus.textContent = "تم حذف المفتاح من هذا المتصفح.";
    document.getElementById("removeApiKey").hidden = true;
  } catch {
    keyDialogStatus.textContent = "تعذّر حذف المفتاح المحفوظ من المتصفح.";
  }
});

newChat.addEventListener("click", () => {
  currentRequest?.abort();
  conversation.length = 0;
  chat.innerHTML = "";
  chat.appendChild(welcome);
  setSending(false);
  setSidebar(false);
  input.focus();
});

document.addEventListener("keydown", (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    input.focus();
  }
});
