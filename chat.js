(function () {
  var WEBHOOK = "https://hook.eu1.make.com/oawsznv2tgh27yt1bqd9osfhbhgvexe2";
  var STORAGE_KEY = "uchis-vsluh-user-id";

  var widget = document.getElementById("chat-widget");
  var toggle = document.getElementById("chat-toggle");
  var closeBtn = document.getElementById("chat-close");
  var form = document.getElementById("chat-form");
  var input = document.getElementById("chat-input");
  var log = document.getElementById("chat-log");
  var sendBtn = document.getElementById("chat-send");

  function getUserId() {
    try {
      var id = localStorage.getItem(STORAGE_KEY);
      if (!id) {
        id = (crypto.randomUUID && crypto.randomUUID()) ||
          ("u-" + Math.random().toString(36).slice(2) + Date.now().toString(36));
        localStorage.setItem(STORAGE_KEY, id);
      }
      return id;
    } catch (e) {
      return "anon-" + Date.now().toString(36);
    }
  }

  function parseReply(raw) {
    var text = String(raw || "").replace(/^\uFEFF/, "").trim();
    if (!text) return "";
    try {
      var data;
      try {
        data = JSON.parse(text);
      } catch (e1) {
        data = JSON.parse(text.replace(/\r?\n/g, "\\n").replace(/\t/g, " "));
      }
      var value = (data && (data.reply || data.answer)) || (typeof data === "string" ? data : "");
      value = String(value).replace(/\s+[—–]\s+/g, ", ").trim();
      return value || text;
    } catch (e) {
      var m = text.match(/"reply"\s*:\s*"([\s\S]*?)"\s*,\s*"answer"/);
      if (m) return m[1].replace(/\s+[—–]\s+/g, ", ").trim();
      return text;
    }
  }

  function openChat() {
    widget.classList.add("is-open");
    toggle.setAttribute("aria-expanded", "true");
    if (input) input.focus();
  }

  function closeChat() {
    widget.classList.remove("is-open");
    toggle.setAttribute("aria-expanded", "false");
    toggle.focus();
  }

  function appendMessage(role, text) {
    var el = document.createElement("div");
    el.className = "chat-msg " + (role === "user" ? "is-user" : "is-bot");
    var label = document.createElement("strong");
    label.textContent = role === "user" ? "Вы" : "ИИ-менеджер";
    var body = document.createElement("span");
    body.textContent = text;
    el.appendChild(label);
    el.appendChild(body);
    log.appendChild(el);
    log.scrollTop = log.scrollHeight;
    return el;
  }

  function showTyping() {
    var el = document.createElement("div");
    el.className = "chat-msg is-bot is-typing";
    el.setAttribute("aria-label", "ИИ-менеджер печатает");
    var label = document.createElement("strong");
    label.textContent = "ИИ-менеджер";
    var dots = document.createElement("span");
    dots.className = "dots";
    dots.setAttribute("aria-hidden", "true");
    dots.innerHTML = "<i></i><i></i><i></i>";
    el.appendChild(label);
    el.appendChild(dots);
    log.appendChild(el);
    log.scrollTop = log.scrollHeight;
    return el;
  }

  function send(text) {
    var ctrl = new AbortController();
    var timer = setTimeout(function () { ctrl.abort(); }, 60000);
    return fetch(WEBHOOK, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query: text, userId: getUserId(), userid: getUserId() }),
      signal: ctrl.signal
    }).then(function (res) {
      return res.text().then(function (raw) {
        var reply = parseReply(raw);
        if (!reply) throw new Error("empty");
        return reply;
      });
    }).catch(function (err) {
      if (err && err.name === "AbortError") {
        return "Ответ не успел прийти за минуту. Попробуйте ещё раз.";
      }
      return "Не удалось получить ответ. Проверьте соединение и попробуйте ещё раз.";
    }).finally(function () {
      clearTimeout(timer);
    });
  }

  if (toggle) {
    toggle.addEventListener("click", function () {
      if (widget.classList.contains("is-open")) closeChat();
      else openChat();
    });
  }
  if (closeBtn) closeBtn.addEventListener("click", closeChat);

  document.querySelectorAll("[data-open-chat]").forEach(function (el) {
    el.addEventListener("click", function (e) {
      e.preventDefault();
      openChat();
    });
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && widget.classList.contains("is-open")) closeChat();
  });

  if (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var text = (input.value || "").trim();
      if (!text) return;
      input.value = "";
      appendMessage("user", text);
      var typing = showTyping();
      sendBtn.disabled = true;
      input.disabled = true;
      send(text).then(function (reply) {
        typing.remove();
        appendMessage("bot", reply);
        sendBtn.disabled = false;
        input.disabled = false;
        input.focus();
      });
    });

    input.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        form.requestSubmit();
      }
    });
  }

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var reveals = document.querySelectorAll(".reveal");
  var schemes = document.querySelectorAll(".scheme");
  if (!reduce && "IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        if (entry.target.classList.contains("scheme")) entry.target.classList.add("is-on");
        io.unobserve(entry.target);
      });
    }, { threshold: 0.18, rootMargin: "0px 0px -8% 0px" });
    reveals.forEach(function (el) { io.observe(el); });
    schemes.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add("is-visible"); });
    schemes.forEach(function (el) { el.classList.add("is-on"); });
  }
})();
