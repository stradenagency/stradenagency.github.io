/* The growth call page, /start (HQ 652.23.2.1 row N-01, HQ 652.48; Jamal, 7 Dec 2026). Four questions, then the
   calendar. No new backend: the answers save as a contact_form submission through lead-client.js
   (lead-capture/LEAD-EVENT-CONTRACT.md v1.3), with the message starting "Growth call application:". The saved lead's
   booking key goes to /booking in this tab's sessionStorage (HQ 652.1's handoff, never in the URL), so the booked call
   lands on the lead. If the answers can't be saved, the visitor still goes on to the calendar. */
(function () {
  const form = document.getElementById("growthForm");
  if (!form) return;
  const $ = id => document.getElementById(id);
  const BOOKING_CONTEXT_KEY = "stradenBookingContextV1";
  const leadForm = window.StradenLeads ? window.StradenLeads.startForm() : null;
  let sent = false;

  const label = id => { const select = $(id); return select.options[select.selectedIndex] ? select.options[select.selectedIndex].text : ""; };

  function firstProblem(data) {
    if (!data.get("business_type")) return ["gc-business_type", "Choose your type of business."];
    if (!data.get("size")) return ["gc-size", "Choose how many people work in the business."];
    if (!data.get("function")) return ["gc-function", "Choose the function that hurts most."];
    if (!String(data.get("name") || "").trim()) return ["gc-name", "Enter your name."];
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(data.get("email") || "").trim())) return ["gc-email", "Enter a valid work email."];
    if (!String(data.get("company") || "").trim()) return ["gc-company", "Enter your company name."];
    const phone = String(data.get("phone") || "").trim();
    if (phone && (!/^[0-9+().\-\s]{7,32}$/.test(phone) || !/\d{7}/.test(phone.replace(/\D/g, "")))) return ["gc-phone", "Enter a phone number we can reach you on, or leave it blank."];
    return null;
  }

  function track(outcome) {
    const payload = { event: "growth_call_application", outcome };
    try { (window.dataLayer = window.dataLayer || []).push(payload); } catch (error) { /* no analytics */ }
    try { window.dispatchEvent(new CustomEvent("straden:track", { detail: payload })); } catch (error) { /* old browser */ }
  }

  function toCalendar(bookingKey) {
    if (bookingKey) {
      try {
        sessionStorage.setItem(BOOKING_CONTEXT_KEY, JSON.stringify({ bookingKey, source: window.StradenLeads ? window.StradenLeads.attribution() : {} }));
      } catch (error) { /* booking still works without the key */ }
    }
    window.location.assign("/booking");
  }

  form.addEventListener("submit", async function (event) {
    event.preventDefault();
    if (sent) return;
    const data = new FormData(form);
    const error = $("gcError");
    form.querySelectorAll("[aria-invalid]").forEach(field => field.removeAttribute("aria-invalid"));
    const problem = firstProblem(data);
    if (problem) {
      error.textContent = problem[1];
      const field = $(problem[0]);
      field.setAttribute("aria-invalid", "true");
      field.focus();
      return;
    }
    error.textContent = "";
    sent = true;
    const button = $("gcSubmit");
    const status = $("gcStatus");
    button.disabled = true;
    status.textContent = "Saving your answers…";
    const message = [
      "Growth call application:",
      `Type of business: ${label("gc-business_type")}`,
      `People in the business: ${label("gc-size")}`,
      `Function that hurts most: ${label("gc-function")}`
    ].join("\n");
    const phone = String(data.get("phone") || "").trim();
    const contact = { name: String(data.get("name")).trim(), email: String(data.get("email")).trim(), company: String(data.get("company")).trim() };
    if (phone) contact.phone = phone;
    const outcome = leadForm
      ? await window.StradenLeads.submit(leadForm, { source: "contact_form", contact, message, website: String(data.get("website") || "") })
      : { saved: false, reason: "no_client" };
    track(outcome.saved ? "saved" : "unsaved");
    if (outcome.saved) {
      status.textContent = "Thanks. Opening the calendar…";
      return toCalendar(outcome.bookingKey);
    }
    status.textContent = "We couldn't save your answers just now. Opening the calendar anyway; we'll ask on the call.";
    setTimeout(() => toCalendar(null), 1800);
  });
})();
