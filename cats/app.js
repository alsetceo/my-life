(() => {
  "use strict";
  const auth = window.LibraryAuth;
  const {el, persistence} = window.LibraryLists;
  const names = ["Blue","Henry","Harley","Lila","Max","Rocky","Maverick","Ellie"];
  const $ = id => document.getElementById(id);
  let items = {};
  const draftTimers = new Map();
  const notify = message => { $("announcement").textContent = message; };
  const snapshot = () => Object.fromEntries(names.map(name => {
    const id = name.toLowerCase();
    return [id, {...items[id]}];
  }));

  function error(message, signIn = false, retry = false) {
    const node = $("notice");
    node.textContent = message;
    node.hidden = !message;
    if (signIn) {
      const link = el("a", "", "Sign in on My Life");
      link.href = auth.dashboard;
      node.append(" ", link);
    } else if (retry) {
      const button = el("button", "", "Retry save");
      button.type = "button";
      button.addEventListener("click", () => store.retry());
      node.append(" ", button);
    }
  }
  const store = persistence({library:"cats", snapshot, error, notify});

  function warnDraft(event) {
    if (!draftTimers.size) return;
    event.preventDefault();
    event.returnValue = "";
  }

  function saveNotes(id, textarea) {
    if (draftTimers.has(id)) clearTimeout(draftTimers.get(id));
    draftTimers.delete(id);
    if (!draftTimers.size) window.removeEventListener("beforeunload", warnDraft);
    if (textarea.value === items[id].notes) return;
    if (!store.canEdit()) {
      error("Session expired. Unsaved notes are in this tab only.", true);
      window.addEventListener("beforeunload", warnDraft);
      draftTimers.set(id, null);
      return;
    }
    items[id].notes = textarea.value;
    store.changed("Notes updated");
  }

  function statusField(id, name, key, label, options) {
    const row = el("div","cat-field");
    const fieldId = id + "-" + key;
    const title = el("label","",label);
    title.htmlFor = fieldId;
    const wrap = el("span","select-wrap");
    const select = el("select");
    select.id = fieldId;
    select.setAttribute("aria-label", name + " " + label);
    for (const [value, text] of [["","Not set"],...options]) {
      const option = el("option","",text);
      option.value = value;
      select.append(option);
    }
    select.value = items[id][key] === null ? "" : String(items[id][key]);
    select.addEventListener("change", () => {
      if (!store.canEdit()) {
        select.value = items[id][key] === null ? "" : String(items[id][key]);
        error("Session expired. Sign in again to update statuses.", true);
        return;
      }
      const value = select.value === "" ? null : select.value === "true";
      if (value === items[id][key]) return;
      items[id][key] = value;
      store.changed(name + ": " + label + " updated");
    });
    wrap.append(select);
    row.append(title,wrap);
    return row;
  }

  function card(name) {
    const id = name.toLowerCase();
    const section = el("section","list-card cat-card");
    const heading = el("h2","list-title",name);
    heading.id = "title-" + id;
    section.setAttribute("aria-labelledby",heading.id);
    const dental = el("h3","cat-subheading","Dental");
    const needed = statusField(id,name,"dentalNeeded","Cleaning needed",[["true","Needed"],["false","Not needed"]]);
    const appointment = statusField(id,name,"appointmentScheduled","Appointment",[["true","Scheduled"],["false","Not scheduled"]]);
    const noteLabel = el("label","cat-notes-label","Notes");
    noteLabel.htmlFor = id + "-notes";
    const notes = el("textarea");
    notes.id = id+"-notes";
    notes.setAttribute("aria-label",name+" notes");
    notes.rows = 4;
    notes.maxLength = 4000;
    notes.value = items[id].notes;
    notes.addEventListener("input", () => {
      if (draftTimers.has(id)) clearTimeout(draftTimers.get(id));
      window.addEventListener("beforeunload",warnDraft);
      draftTimers.set(id,setTimeout(() => saveNotes(id,notes),650));
    });
    notes.addEventListener("blur", () => saveNotes(id,notes));
    section.append(heading,dental,needed,appointment,noteLabel,notes);
    return section;
  }

  async function init() {
    if (!auth.hasSession()) { error("Sign in to access your saved library.",true); return; }
    error("Loading your library…");
    try {
      items = await store.load();
      for (const name of names) {
        const record = items[name.toLowerCase()];
        if (!record || ![null,true,false].includes(record.dentalNeeded) || ![null,true,false].includes(record.appointmentScheduled) || typeof record.notes !== "string") throw Error("Saved data is invalid.");
      }
      $("cats").replaceChildren(...names.map(card));
      error("");
    } catch(reason) { error(reason.status===401?"Sign in to access your saved library.":reason.message,reason.status===401); }
  }
  void init();
})();
