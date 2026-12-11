/**
 * Magnolia Bark Clinic (Wound Consultants) — Accessible Multi-Page Script
 *
 * Sections:
 *  0. Shared screen-reader announcer
 *  1. Text-size controls (saved only when the visitor chooses one)
 *  2. Accessible Services dropdown menu
 *  3. Accessible mobile navigation drawer
 *  4. Services filter tabs + ?category= deep links
 *  5. Appointment form: validation + real submission
 *  6. Privacy notice + live "what's stored on my device" checker
 *
 * Every section checks that its HTML exists first, so this one file is safe
 * to load on every page of the site.
 */

(function () {
  "use strict";

  /* ------------------------------------------------------------------------
     0. Shared: screen-reader announcer
     Writes a message into the hidden live region so screen readers speak it.
     Clearing first makes a repeated message get read again.
     ------------------------------------------------------------------------ */
  const announcer = document.getElementById("a11y-announcer");

  function announce(message) {
    if (!announcer) return;
    announcer.textContent = "";
    window.setTimeout(function () {
      announcer.textContent = message;
    }, 30);
  }

  /* ------------------------------------------------------------------------
     1. Text size controls
     The size is saved ONLY when the visitor clicks a size button. The old
     version wrote to localStorage on every page load, even if nobody had
     chosen anything.
     ------------------------------------------------------------------------ */
  const FONT_STORAGE_KEY = "mb_font_scale";
  const VALID_SCALES = ["1", "1.12", "1.25"];
  const SCALE_NAMES = {
    "1": "Standard (100%)",
    "1.12": "Large (112%)",
    "1.25": "Extra large (125%)"
  };
  const fontButtons = document.querySelectorAll("[data-font-size]");

  // Updates the page and the buttons. Does NOT save anything.
  function setFontScaleUI(scale) {
    const normalized = VALID_SCALES.includes(scale) ? scale : "1";
    document.documentElement.setAttribute("data-font-scale", normalized);
    fontButtons.forEach(function (btn) {
      const isMatch = btn.getAttribute("data-font-size") === normalized;
      btn.setAttribute("aria-pressed", isMatch ? "true" : "false");
    });
    return normalized;
  }

  // Called when the visitor clicks a size button: update, save, announce.
  function chooseFontScale(scale) {
    const normalized = setFontScaleUI(scale);
    try {
      window.localStorage.setItem(FONT_STORAGE_KEY, normalized);
    } catch (e) {
      // Storage blocked (private browsing): the size still applies for this page.
    }
    announce(SCALE_NAMES[normalized] + " text size enabled.");
  }

  // On load, sync the buttons to whatever the early <head> script already applied.
  setFontScaleUI(document.documentElement.getAttribute("data-font-scale") || "1");

  fontButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      chooseFontScale(btn.getAttribute("data-font-size"));
    });
  });

  /* ------------------------------------------------------------------------
     2. Accessible Services dropdown menu
     Click, hover (desktop), arrow keys, Escape, outside click, focus-out.
     ------------------------------------------------------------------------ */
  const dropdownWrapper = document.querySelector(".primary-nav__item--dropdown");
  const dropdownToggle = document.querySelector(".nav-dropdown__toggle");
  const dropdownMenu = document.getElementById("services-dropdown-menu");

  // One function flips both what sighted users see (hidden) and what screen
  // readers hear (aria-expanded), so the two never disagree.
  function setDropdownOpen(isOpen, shouldAnnounce) {
    if (!dropdownToggle || !dropdownMenu) return;
    dropdownToggle.setAttribute("aria-expanded", isOpen ? "true" : "false");
    dropdownMenu.hidden = !isOpen;
    if (shouldAnnounce) {
      announce(isOpen ? "Clinical services submenu expanded." : "Clinical services submenu collapsed.");
    }
  }

  if (dropdownWrapper && dropdownToggle && dropdownMenu) {
    // Click the arrow button to toggle
    dropdownToggle.addEventListener("click", function (event) {
      event.stopPropagation();
      const isExpanded = dropdownToggle.getAttribute("aria-expanded") === "true";
      setDropdownOpen(!isExpanded, true);
    });

    // Hover opens/closes on desktop widths only
    dropdownWrapper.addEventListener("mouseenter", function () {
      if (window.innerWidth > 860) setDropdownOpen(true, false);
    });
    dropdownWrapper.addEventListener("mouseleave", function () {
      if (window.innerWidth > 860) setDropdownOpen(false, false);
    });

    // Arrow keys move through menu links; Escape closes and returns focus
    dropdownMenu.addEventListener("keydown", function (event) {
      const items = Array.from(dropdownMenu.querySelectorAll("a"));
      const currentIndex = items.indexOf(document.activeElement);

      if (event.key === "ArrowDown") {
        event.preventDefault();
        items[(currentIndex + 1) % items.length].focus();
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        items[(currentIndex - 1 + items.length) % items.length].focus();
      } else if (event.key === "Escape") {
        event.preventDefault();
        setDropdownOpen(false, true);
        dropdownToggle.focus();
      }
    });

    // ArrowDown on the toggle opens the menu and focuses the first link
    dropdownToggle.addEventListener("keydown", function (event) {
      if (event.key === "ArrowDown") {
        event.preventDefault();
        setDropdownOpen(true, true);
        const firstItem = dropdownMenu.querySelector("a");
        if (firstItem) firstItem.focus();
      } else if (event.key === "Escape") {
        setDropdownOpen(false, true);
      }
    });

    // Click anywhere outside closes it
    document.addEventListener("click", function (event) {
      if (!dropdownWrapper.contains(event.target) && !dropdownMenu.hidden) {
        setDropdownOpen(false, false);
      }
    });

    // Tabbing out of the dropdown closes it (tiny delay so focus has settled)
    dropdownWrapper.addEventListener("focusout", function () {
      window.setTimeout(function () {
        if (!dropdownWrapper.contains(document.activeElement) && !dropdownMenu.hidden) {
          setDropdownOpen(false, false);
        }
      }, 10);
    });
  }

  /* ------------------------------------------------------------------------
     3. Mobile navigation drawer
     ------------------------------------------------------------------------ */
  const menuToggle = document.getElementById("mobile-menu-toggle");
  const primaryNav = document.getElementById("primary-nav");

  if (menuToggle && primaryNav) {
    menuToggle.addEventListener("click", function () {
      const nextState = menuToggle.getAttribute("aria-expanded") !== "true";
      menuToggle.setAttribute("aria-expanded", nextState ? "true" : "false");
      primaryNav.classList.toggle("is-open", nextState);
      announce(nextState ? "Navigation menu expanded." : "Navigation menu collapsed.");
    });

    // Escape closes the dropdown first (if open), otherwise the mobile menu
    document.addEventListener("keydown", function (event) {
      if (event.key !== "Escape") return;

      if (dropdownMenu && !dropdownMenu.hidden) {
        setDropdownOpen(false, true);
        if (dropdownToggle) dropdownToggle.focus();
        return;
      }
      if (primaryNav.classList.contains("is-open")) {
        menuToggle.setAttribute("aria-expanded", "false");
        primaryNav.classList.remove("is-open");
        menuToggle.focus();
        announce("Navigation menu closed.");
      }
    });
  }

  /* ------------------------------------------------------------------------
     4. Services page: filter tabs + deep links
     Supports services.html?category=wound  and  services.html#wound
     ------------------------------------------------------------------------ */
  const serviceTabs = document.querySelectorAll('[role="tab"][data-category]');
  const serviceCards = document.querySelectorAll("[data-service-category]");

  if (serviceTabs.length > 0 && serviceCards.length > 0) {

    // Select a tab, show matching cards, optionally move focus / announce
    function selectServiceCategory(category, moveFocus, shouldAnnounce) {
      let matchedTab = null;

      // Mark the chosen tab selected. tabindex 0 = in the Tab order; -1 = reached
      // with arrow keys only (the standard tabs pattern).
      serviceTabs.forEach(function (tab) {
        const isSelected = tab.getAttribute("data-category") === category;
        tab.setAttribute("aria-selected", isSelected ? "true" : "false");
        tab.setAttribute("tabindex", isSelected ? "0" : "-1");
        if (isSelected) matchedTab = tab;
      });

      // Unknown category: fall back to "all"
      if (!matchedTab) {
        category = "all";
        serviceTabs.forEach(function (tab) {
          const isAll = tab.getAttribute("data-category") === "all";
          tab.setAttribute("aria-selected", isAll ? "true" : "false");
          tab.setAttribute("tabindex", isAll ? "0" : "-1");
          if (isAll) matchedTab = tab;
        });
      }

      // Show/hide cards
      let visibleCount = 0;
      serviceCards.forEach(function (card) {
        const show = category === "all" || card.getAttribute("data-service-category") === category;
        card.hidden = !show;
        if (show) visibleCount++;
      });

      if (moveFocus && matchedTab) matchedTab.focus();

      if (shouldAnnounce && matchedTab) {
        announce(
          "Showing " + visibleCount + " clinical service" + (visibleCount === 1 ? "" : "s") +
          " under " + matchedTab.textContent.trim() + "."
        );
      }
    }

    serviceTabs.forEach(function (tab, index) {
      tab.addEventListener("click", function () {
        selectServiceCategory(tab.getAttribute("data-category"), false, true);
      });

      // Arrow keys wrap around; Home/End jump to the first/last tab
      tab.addEventListener("keydown", function (event) {
        let nextIndex = null;
        if (event.key === "ArrowRight") nextIndex = (index + 1) % serviceTabs.length;
        else if (event.key === "ArrowLeft") nextIndex = (index - 1 + serviceTabs.length) % serviceTabs.length;
        else if (event.key === "Home") nextIndex = 0;
        else if (event.key === "End") nextIndex = serviceTabs.length - 1;

        if (nextIndex !== null) {
          event.preventDefault();
          selectServiceCategory(serviceTabs[nextIndex].getAttribute("data-category"), true, true);
        }
      });
    });

    // Open the right tab from the URL (?category=... wins over #...)
    const params = new URLSearchParams(window.location.search);
    const queryCat = params.get("category");
    const hashCat = window.location.hash ? window.location.hash.replace("#", "") : "";
    const validCategories = ["all", "wound", "primary", "cognitive", "ostomy", "home"];

    if (queryCat && validCategories.includes(queryCat)) {
      selectServiceCategory(queryCat, false, false);
    } else if (hashCat && validCategories.includes(hashCat)) {
      selectServiceCategory(hashCat, false, false);
    }
  }

  /* ------------------------------------------------------------------------
     5. Appointment & referral form: validation + real submission
     Matches the phone-only form: full name, phone, service, care setting.
     Insurance and notes are optional, so they have no validation rules.
     ------------------------------------------------------------------------ */
  const appointmentForm = document.getElementById("appointment-form");

  if (appointmentForm) {

    // ---- CONFIG (change these) ---------------------------------------------
    // Must point at a HIPAA-appropriate endpoint. This form collects a name,
    // a phone number, a care need and insurance details.
    const FORM_ENDPOINT = "https://REPLACE-WITH-YOUR-ENDPOINT";
    const REQUEST_TIMEOUT_MS = 15000; // give up after 15 seconds

    // ---- Elements ----------------------------------------------------------
    const errorSummary = document.getElementById("form-error-summary");
    const errorList = document.getElementById("form-error-list");
    const successBanner = document.getElementById("form-success-banner");
    const submitError = document.getElementById("form-submit-error");
    const submitBtn = document.getElementById("form-submit-btn");

    // Pre-select the service from ?service=wound (links from the services page)
    const preselect = new URLSearchParams(window.location.search).get("service");
    const serviceSelect = document.getElementById("service-needed");
    if (preselect && serviceSelect) serviceSelect.value = preselect;

    // ---- Validation rules --------------------------------------------------
    // One object per field. To add a field, add one object.
    //   id       : the input (also where the error-summary link sends focus)
    //   errorId  : <span> that shows the inline message
    //   message  : inline text beside the field
    //   summary  : shorter text in the top error summary
    //   valid(v) : returns true when the value is OK
    const rules = [
      {
        id: "full-name", errorId: "error-full-name",
        message: "Please enter the patient or referrer full name.",
        summary: "Full Name is required.",
        valid: function (v) { return v.trim() !== ""; }
      },
      {
        id: "phone", errorId: "error-phone",
        message: "Please enter a valid 10-digit telephone number.",
        summary: "Valid 10-digit Phone Number is required.",
        // Strip everything that isn't a digit, then need 10 or more
        valid: function (v) { return v.replace(/\D/g, "").length >= 10; }
      },
      {
        id: "service-needed", errorId: "error-service-needed",
        message: "Please select a primary clinical service.",
        summary: "Primary Service Needed is required.",
        valid: function (v) { return v !== ""; }
      },
      {
        id: "care-setting", errorId: "error-care-setting",
        message: "Please select In-Clinic or Home-Based Care.",
        summary: "Preferred Care Setting is required.",
        valid: function (v) { return v !== ""; }
      }
    ];

    // Show or clear one field's inline error + aria-invalid
    function setFieldError(inputId, errorId, message) {
      const input = document.getElementById(inputId);
      const errorEl = document.getElementById(errorId);
      if (!input || !errorEl) return;

      if (message) {
        input.setAttribute("aria-invalid", "true");
        errorEl.textContent = message;
      } else {
        input.removeAttribute("aria-invalid");
        errorEl.textContent = "";
      }
    }

    // Run every rule; returns the list of problems (empty = form is valid)
    function validateForm() {
      const errors = [];
      rules.forEach(function (rule) {
        const input = document.getElementById(rule.id);
        if (!input) return;

        if (rule.valid(input.value)) {
          setFieldError(rule.id, rule.errorId, "");
        } else {
          setFieldError(rule.id, rule.errorId, rule.message);
          errors.push({ id: rule.id, text: rule.summary });
        }
      });
      return errors;
    }

    // Build the top error summary: each item is a link that focuses its field
    function showErrorSummary(errors) {
      errorList.innerHTML = "";
      errors.forEach(function (err) {
        const li = document.createElement("li");
        const link = document.createElement("a");
        link.href = "#" + err.id;
        link.textContent = err.text;
        link.addEventListener("click", function (e) {
          e.preventDefault();
          document.getElementById(err.id).focus();
        });
        li.appendChild(link);
        errorList.appendChild(li);
      });

      errorSummary.hidden = false;
      errorSummary.focus();
      announce(
        "Form submission has " + errors.length + " validation error" +
        (errors.length === 1 ? "" : "s") + ". Please review the error summary."
      );
    }

    // Disable the button and show "Sending…" while the request is in flight
    function setSending(isSending) {
      appointmentForm.setAttribute("aria-busy", isSending ? "true" : "false");
      if (!submitBtn) return;

      submitBtn.disabled = isSending;
      if (isSending) {
        submitBtn.dataset.label = submitBtn.textContent;
        submitBtn.textContent = "Sending…";
      } else if (submitBtn.dataset.label) {
        submitBtn.textContent = submitBtn.dataset.label;
      }
    }

    // fetch() with a timeout so a dead connection can't hang the form forever
    function postWithTimeout(url, body) {
      const controller = new AbortController();
      const timer = window.setTimeout(function () { controller.abort(); }, REQUEST_TIMEOUT_MS);

      return fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(body),
        signal: controller.signal
      }).finally(function () {
        window.clearTimeout(timer);
      });
    }

    // ---- Submit handler ----------------------------------------------------
    appointmentForm.addEventListener("submit", async function (event) {
      event.preventDefault();
      if (submitBtn && submitBtn.disabled) return; // ignore double-clicks

      successBanner.hidden = true;
      submitError.hidden = true;

      // 1) Validate
      const errors = validateForm();
      if (errors.length > 0) {
        showErrorSummary(errors);
        return;
      }
      errorSummary.hidden = true;

      // 2) Collect every named field (this is why each input needs name="...")
      const data = Object.fromEntries(new FormData(appointmentForm).entries());

      // 3) Honeypot: bots fill the hidden field. Pretend success, send nothing.
      if (data.website) {
        successBanner.hidden = false;
        appointmentForm.reset();
        return;
      }
      delete data.website;

      data.submittedAt = new Date().toISOString();
      data.sourcePage = window.location.pathname;

      // 4) Send
      setSending(true);
      announce("Sending your request. Please wait.");

      try {
        // Safety net: while the endpoint is still the placeholder, nothing can be
        // delivered, so show the failure banner instead of a false success message.
        if (FORM_ENDPOINT.indexOf("REPLACE-WITH") !== -1) {
          throw new Error("FORM_ENDPOINT has not been set in JS/app.js");
        }

        const response = await postWithTimeout(FORM_ENDPOINT, data);
        if (!response.ok) throw new Error("Server responded " + response.status);

        successBanner.hidden = false;
        successBanner.focus();
        announce("Your appointment request has been submitted. Our Algiers clinic coordinator will call you within one business day.");
        appointmentForm.reset(); // only after the server confirmed success
      } catch (err) {
        // Keep the form filled in so nothing the visitor typed is lost
        if (window.console) console.error("Appointment form not sent:", err);
        submitError.hidden = false;
        submitError.focus();
        announce("We could not send your request. Your information is still in the form. Please try again or call the clinic.");
      } finally {
        setSending(false);
      }
    });
  }

  /* ------------------------------------------------------------------------
     6. Privacy notice + live storage checker
     - Shows a short notice on a first visit (only if the browser can store
       the "seen it" flag; if storage is blocked there is nothing to disclose).
     - The "what's stored" list is read from the real device (cookies,
       localStorage, sessionStorage), so it stays honest if something is
       added later. Every count shown is measured, never hard-coded.
     - "Clear everything" removes it all and resets the text size.
     ------------------------------------------------------------------------ */
  const privacyNotice = document.getElementById("privacy-notice");

  if (privacyNotice) {
    const ACK_KEY = "mb_privacy_ack";

    const ackBtn = document.getElementById("privacy-ack-btn");
    const detailsToggle = document.getElementById("privacy-details-toggle");
    const detailsPanel = document.getElementById("privacy-details");
    const statusEl = document.getElementById("privacy-storage-status");
    const itemsList = document.getElementById("privacy-items-list");
    const clearBtn = document.getElementById("privacy-clear-btn");
    const openers = document.querySelectorAll("[data-privacy-open]");

    let lastOpener = null; // the button that reopened the notice, so focus can return to it

    // Plain-English descriptions for the items this site knows about
    const ITEM_DESCRIPTIONS = {
      mb_font_scale: function (value) {
        return "Your text-size choice: " + (SCALE_NAMES[value] || value) + ".";
      },
      mb_privacy_ack: function () {
        return "A note that you've seen this notice, so it isn't shown on every page.";
      }
    };

    // Can this browser store things at all? (Private modes may block it.)
    function storageWorks() {
      try {
        window.localStorage.setItem("mb_storage_test", "1");
        window.localStorage.removeItem("mb_storage_test");
        return true;
      } catch (e) {
        return false;
      }
    }

    function hasAcknowledged() {
      try {
        return window.localStorage.getItem(ACK_KEY) === "1";
      } catch (e) {
        return false;
      }
    }

    // All keys in one kind of storage (localStorage or sessionStorage)
    function readKeys(store) {
      const keys = [];
      try {
        for (let i = 0; i < store.length; i++) keys.push(store.key(i));
      } catch (e) {
        // Storage blocked: report nothing
      }
      return keys.sort();
    }

    // Cookie NAMES only, never values. Cookies the server marks private
    // (HttpOnly) can't be seen by page scripts, which the notice says.
    function readCookieNames() {
      if (!document.cookie) return [];
      return document.cookie
        .split(";")
        .map(function (part) { return part.split("=")[0].trim(); })
        .filter(Boolean);
    }

    function addListItem(text) {
      const li = document.createElement("li");
      li.textContent = text; // textContent, never innerHTML: stored values are untrusted
      itemsList.appendChild(li);
    }

    function plural(count, word) {
      return count + " " + word + (count === 1 ? "" : "s");
    }

    // Rebuild the report from the device's current state
    function renderStorageReport() {
      const working = storageWorks();
      const cookies = readCookieNames();
      const localKeys = readKeys(window.localStorage);
      const sessionKeys = readKeys(window.sessionStorage);
      const storedCount = localKeys.length + sessionKeys.length;

      statusEl.textContent =
        (working
          ? "Browser storage is available."
          : "Browser storage is blocked in this browser, so this site cannot save anything.") +
        " Found " + plural(cookies.length, "cookie") + " and " + plural(storedCount, "saved item") + ".";

      itemsList.innerHTML = "";

      cookies.forEach(function (name) {
        addListItem("Cookie: " + name);
      });

      localKeys.forEach(function (key) {
        let value = "";
        try { value = window.localStorage.getItem(key); } catch (e) {}
        const describe = ITEM_DESCRIPTIONS[key];
        addListItem(describe ? describe(value) : "Saved item: " + key);
      });

      sessionKeys.forEach(function (key) {
        addListItem("Session item (cleared when you close the tab): " + key);
      });

      const nothingStored = cookies.length === 0 && storedCount === 0;
      if (nothingStored) addListItem("Nothing is saved on this device by this site.");

      // Only offer "Clear" when there is something to clear
      if (clearBtn) clearBtn.hidden = nothingStored;
    }

    function setDetailsOpen(isOpen) {
      detailsToggle.setAttribute("aria-expanded", isOpen ? "true" : "false");
      detailsPanel.hidden = !isOpen;
      if (isOpen) renderStorageReport();
    }

    // Show the notice (from a footer/form button). Focus moves into it so
    // keyboard and screen-reader users land on it.
    function openNotice(opener) {
      lastOpener = opener || null;
      privacyNotice.hidden = false;
      setDetailsOpen(true);
      privacyNotice.focus();
    }

    // Hide the notice and send focus back to where it came from.
    // rememberChoice = true  ("Got it"): don't show it again on later visits
    // rememberChoice = false (Escape):   just close it for now
    function closeNotice(rememberChoice) {
      if (rememberChoice) {
        try {
          window.localStorage.setItem(ACK_KEY, "1");
        } catch (e) {
          // Storage blocked: the notice will simply show again next visit
        }
      }
      privacyNotice.hidden = true;
      setDetailsOpen(false);

      if (lastOpener) {
        lastOpener.focus();
        lastOpener = null;
      }
    }

    // Remove everything this site saved, and put the text size back to normal
    function clearSavedData() {
      readKeys(window.localStorage).forEach(function (key) {
        try { window.localStorage.removeItem(key); } catch (e) {}
      });
      readKeys(window.sessionStorage).forEach(function (key) {
        try { window.sessionStorage.removeItem(key); } catch (e) {}
      });
      readCookieNames().forEach(function (name) {
        document.cookie = name + "=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/";
      });

      // UI only. The old code called the saving function here, which wrote
      // "mb_font_scale" straight back into storage right after clearing it.
      setFontScaleUI("1");
      renderStorageReport();
      announce("Saved preferences cleared. Text size reset to standard.");
    }

    ackBtn.addEventListener("click", function () { closeNotice(true); });

    detailsToggle.addEventListener("click", function () {
      setDetailsOpen(detailsToggle.getAttribute("aria-expanded") !== "true");
    });

    if (clearBtn) clearBtn.addEventListener("click", clearSavedData);

    openers.forEach(function (btn) {
      btn.addEventListener("click", function () { openNotice(btn); });
    });

    // Escape closes the notice while focus is inside it
    privacyNotice.addEventListener("keydown", function (event) {
      if (event.key === "Escape") {
        event.preventDefault();
        closeNotice(false);
      }
    });

    // First visit: show the notice, but only if we can remember the visitor's answer
    if (storageWorks() && !hasAcknowledged()) {
      privacyNotice.hidden = false;
    }
  }
})();