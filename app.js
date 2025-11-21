// ============================================
// Chat UI Controller Module (Updated)
// ============================================

class DOMRefs {
  static form = document.getElementById("questionForm");
  static input = document.getElementById("questionInput");
  static submitBtn = document.getElementById("submitBtn");
  static btnIcon = this.submitBtn.querySelector(".button-icon");
  static spinner = this.submitBtn.querySelector(".loading-spinner");
  static messages = document.getElementById("chatMessages");
  static introScreen = document.getElementById("welcomeScreen");
}

class ChatBubble {
  constructor(content, sender) {
    this.content = content;
    this.sender = sender;
    this.timestamp = new Date();
  }

  getElement() {
    const bubble = document.createElement("div");
    bubble.className = `message message-${this.sender}`;
    bubble.innerHTML = `
      <div>
        <div class="message-label">${this.getLabel()}</div>
        <div class="message-content">${this.escape()}</div>
      </div>
    `;
    return bubble;
  }

  getLabel() {
    return this.sender === "user" ? "You" : "AI CHATBOT";
  }

  escape() {
    const div = document.createElement("div");
    div.textContent = this.content;
    return div.innerHTML.replace(/\n/g, "<br>");
  }
}

class TypingDots {
  static create() {
    const typingDiv = document.createElement("div");
    typingDiv.className = "message message-ai";
    typingDiv.id = "typingIndicator";
    typingDiv.innerHTML = `
      <div>
        <div class="message-label">AI CHATBOT</div>
        <div class="message-content">
          <div class="typing-indicator">
            <div class="typing-dot"></div>
            <div class="typing-dot"></div>
            <div class="typing-dot"></div>
          </div>
        </div>
      </div>
    `;
    return typingDiv;
  }

  static remove() {
    const typing = document.getElementById("typingIndicator");
    if (typing) typing.remove();
  }
}

class ErrorNotice {
  constructor(message) {
    this.message = message;
    this.duration = 5000;
  }

  create() {
    const errorDiv = document.createElement("div");
    errorDiv.className = "error-message";
    errorDiv.textContent = this.message;
    return errorDiv;
  }

  show(container) {
    const errorElement = this.create();
    container.appendChild(errorElement);
    setTimeout(() => errorElement.remove(), this.duration);
  }
}

class ChatUI {
  constructor() {
    this.dom = DOMRefs;
    this.history = [];
    this.apiUrl = "/api/ask";
    this.init();
  }

  init() {
    this.bindEvents();
    this.focusInput();
  }

  bindEvents() {
    this.dom.input.addEventListener("input", (e) => this.resizeInput(e));
    this.dom.form.addEventListener("submit", (e) => this.handleSubmit(e));
    this.dom.input.addEventListener("keydown", (e) => this.handleKey(e));
    window.addEventListener("load", () => this.focusInput());
  }

  resizeInput(event) {
    event.target.style.height = "auto";
    event.target.style.height = event.target.scrollHeight + "px";
  }

  handleKey(event) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      this.dom.form.dispatchEvent(new Event("submit"));
    }
  }

  focusInput() {
    this.dom.input.focus();
  }

  async handleSubmit(event) {
    event.preventDefault();
    const question = this.dom.input.value.trim();
    if (!question) return;

    this.hideIntro();
    this.addMessage(new ChatBubble(question, "user"));
    this.clearInput();
    this.setLoading(true);
    this.dom.messages.appendChild(TypingDots.create());

    try {
      const answer = await this.fetchAnswer(question);
      this.handleResponse(question, answer);
    } catch (err) {
      this.showError(err);
    } finally {
      this.setLoading(false);
      TypingDots.remove();
    }
  }

  async fetchAnswer(question) {
    const response = await fetch(this.apiUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question })
    });

    if (!response.ok) {
      const data = await response.json();
      throw new Error(data.error || "Failed to get answer");
    }

    return await response.json();
  }

  handleResponse(question, data) {
    this.addMessage(new ChatBubble(data.answer, "ai"));
    this.history.push({
      question,
      answer: data.answer,
      timestamp: new Date()
    });
  }

  showError(error) {
    console.error("Error:", error);
    const notice = new ErrorNotice(
      "Unable to connect to the server. Please check if backend is running."
    );
    notice.show(this.dom.messages);
  }

  addMessage(bubble) {
    this.dom.messages.appendChild(bubble.getElement());
    this.scrollDown();
  }

  clearInput() {
    this.dom.input.value = "";
    this.dom.input.style.height = "auto";
  }

  setLoading(isLoading) {
    this.dom.submitBtn.disabled = isLoading;
    this.dom.input.disabled = isLoading;

    if (isLoading) {
      this.dom.btnIcon.style.display = "none";
      this.dom.spinner.style.display = "block";
    } else {
      this.dom.btnIcon.style.display = "block";
      this.dom.spinner.style.display = "none";
    }
  }

  hideIntro() {
    if (this.dom.introScreen) {
      this.dom.introScreen.style.display = "none";
    }
  }

  scrollDown() {
    const chatBody = document.querySelector(".chat-body");
    setTimeout(() => {
      chatBody.scrollTop = chatBody.scrollHeight;
    }, 100);
  }
}

// Initialize
document.addEventListener("DOMContentLoaded", () => {
  new ChatUI();
});