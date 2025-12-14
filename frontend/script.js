function autoGrow(textarea) {
  textarea.style.height = "auto";
  textarea.style.height = textarea.scrollHeight + "px";
}

const threadId =
  Date.now().toString(36) + Math.random().toString(36).substring(0, 8);

const loading = document.createElement("div");
loading.className = "my-4 animate-pulse";
loading.textContent = "Thinking...";

async function sendMessage() {
  const input = document.getElementById("userInput");
  const text = input.value.trim();
  if (!text) return;

  const chatBox = document.getElementById("chatBox");

  const userMsg = document.createElement("div");
  userMsg.className =
    "bg-blue-600 text-white p-3 rounded-lg max-w-fit self-end ml-auto";
  userMsg.textContent = text;
  chatBox.appendChild(userMsg);

  input.value = "";
  input.style.height = "auto";

  chatBox.appendChild(loading);

  const botResponse = await callServer(text);

  console.log("Assistant Message: ", botResponse);

  const botMsg = document.createElement("div");
  botMsg.className = "bg-gray-700 p-3 rounded-lg max-w-fit";
  botMsg.textContent = botResponse;
  // botMsg.textContent = "Assistant: " + text;
  loading.remove();
  chatBox.appendChild(botMsg);
  chatBox.scrollTop = chatBox.scrollHeight;

  // chatBox.scrollTop = chatBox.scrollHeight;
}

async function callServer(inputText) {
  const response = await fetch("http://localhost:3001/chat", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ threadId, message: inputText }),
  });

  const result = await response.json();

  return result.msg;
}
