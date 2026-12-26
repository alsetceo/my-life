(() => {
  "use strict";
  const el = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };

  function newId() {
    return typeof crypto.randomUUID === "function" ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2);
  }


  function handle(name, {click, dragstart, dragend}) {
    const button = el("button", "drag-handle");
    button.type = "button";
    button.draggable = true;
    button.setAttribute("aria-label", "Move or edit " + name);
    button.title = "Drag to reorder or move; click to edit";
    const grip = el("span", "grip");
    grip.setAttribute("aria-hidden", "true");
    for (let i = 0; i < 6; i++) grip.append(el("i"));
    button.append(grip);
    button.addEventListener("click", click);
    button.addEventListener("dragstart", dragstart);
    button.addEventListener("dragend", dragend);
    return button;
  }

  // One versioned, serialized save queue for every editable library.
  function persistence({library, snapshot, error, notify}) {
    const auth = window.LibraryAuth;
    let revision = "", saving = false, pending = false, blocked = false;
    const request = (method, body) => auth.request("/api/" + library, method, body);
    function warnUnsaved(event) {
      if (!saving && !pending) return;
      event.preventDefault();
      event.returnValue = "";
    }
    function canEdit() { return Boolean(revision && auth.hasSession()); }
    async function load() {
      const result = await request("GET");
      if (!result.sha || !result.data?.items) throw Error("Saved data is invalid.");
      revision = result.sha;
      return result.data.items;
    }
    function changed(message) {
      pending = true;
      window.addEventListener("beforeunload", warnUnsaved);
      if (message) notify(message + ". Saving to GitHub.");
      if (!blocked) void flush();
    }
    async function flush() {
      if (saving || !pending || blocked || !auth.hasSession()) return;
      saving = true;
      try {
        while (pending) {
          pending = false;
          const result = await request("PUT", { data: { items: snapshot() }, sha: revision });
          if (!result.sha) throw Error("Save could not be verified.");
          revision = result.sha;
        }
        error("");
        notify("Changes saved to GitHub.");
      } catch (reason) {
        pending = true;
        blocked = true;
        if (reason.status === 401) {
          auth.clear();
          error("Session expired. Unsaved changes are in this tab only. Signing in again will reload the library.", true);
        } else if (reason.status === 409) {
          error("GitHub changed elsewhere. Your changes are not saved. Keep this tab open; reloading will discard unsaved changes.");
        } else {
          error("Your changes have not been saved to GitHub. Keep this tab open and retry.", false, true);
        }
        notify("Changes are not saved.");
      } finally {
        saving = false;
        if (!pending) window.removeEventListener("beforeunload", warnUnsaved);
      }
    }
    function retry() {
      blocked = false;
      error("");
      void flush();
    }
    return {load, canEdit, changed, retry};
  }
  window.LibraryLists = Object.freeze({el, newId, handle, persistence});
})();
