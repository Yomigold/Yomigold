// Flowgenix landing — waitlist form handling
(function () {
  "use strict";

  document.getElementById("year").textContent = new Date().getFullYear();

  var form = document.getElementById("waitlist");
  var input = document.getElementById("email");
  var note = document.getElementById("formNote");
  var btn = document.getElementById("submitBtn");
  var toast = document.getElementById("toast");
  var countEl = document.getElementById("count");

  var DEFAULT_NOTE = note.textContent;
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  function showToast(msg, kind) {
    toast.textContent = msg;
    toast.className = "toast show " + (kind || "");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(function () {
      toast.className = "toast";
    }, 4200);
  }

  function setNote(msg, kind) {
    note.textContent = msg;
    note.className = "form-note" + (kind ? " " + kind : "");
  }

  // Pull the live waitlist count if the API is available; fail silently otherwise.
  fetch("/api/waitlist")
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (data) {
      if (data && typeof data.count === "number" && data.count > 0) {
        countEl.textContent = data.count.toLocaleString() + "+";
      }
    })
    .catch(function () {});

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var email = input.value.trim();

    if (!EMAIL_RE.test(email)) {
      setNote("Please enter a valid email address.", "error");
      input.focus();
      return;
    }

    btn.disabled = true;
    var original = btn.textContent;
    btn.textContent = "Joining…";
    setNote(DEFAULT_NOTE);

    fetch("/api/waitlist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: email, source: "landing" })
    })
      .then(function (res) {
        return res.json().then(function (body) {
          return { ok: res.ok, status: res.status, body: body };
        });
      })
      .then(function (r) {
        if (r.ok) {
          form.reset();
          if (r.body && r.body.alreadyJoined) {
            setNote("You're already on the list — we'll be in touch soon. 🎉", "success");
            showToast("You're already on the waitlist!", "ok");
          } else {
            setNote("You're in! Check your inbox — we'll reach out with your invite. 🎉", "success");
            showToast("Welcome to Flowgenix. You're on the list!", "ok");
            if (r.body && typeof r.body.count === "number") {
              countEl.textContent = r.body.count.toLocaleString() + "+";
            }
          }
        } else {
          var msg = (r.body && r.body.error) || "Something went wrong. Please try again.";
          setNote(msg, "error");
          showToast(msg, "err");
        }
      })
      .catch(function () {
        setNote("Network error — please try again in a moment.", "error");
        showToast("Network error — please try again.", "err");
      })
      .finally(function () {
        btn.disabled = false;
        btn.textContent = original;
      });
  });
})();
