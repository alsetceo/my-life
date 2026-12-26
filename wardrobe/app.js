(() => {
  "use strict";
  const auth = window.LibraryAuth;
  const {el, newId, persistence} = window.LibraryLists;
  const $ = id => document.getElementById(id);
  const categories = ["Tops","Bottoms","Dresses & jumpsuits","Outerwear","Shoes","Bags","Accessories","Loungewear & sleepwear","Activewear","Underwear"];
  const groups = ["inventory","outfits","missing"];
  let items, editing;
  function error(message, signIn = false, retry = false) {
    const node = $("notice");
    node.textContent = message;
    node.hidden = !message;
    if (signIn) {
      const link = el("a","","Sign in on My Life"); link.href = auth.dashboard;
      node.append(" ",link);
    } else if (retry) {
      const button = el("button","","Retry save"); button.type = "button";
      button.addEventListener("click", () => store.retry()); node.append(" ",button);
    }
  }
  const notify = message => { $("announcement").textContent = message; };
  const store = persistence({library:"wardrobe", snapshot:()=>items, error, notify});
  function addButton(group) { return $("add-"+group); }
  function thumb(item) {
    const frame = el("div","wardrobe-thumb");
    if (item.image) {
      const img = el("img"); img.src = item.image; img.alt = item.name; img.loading = "lazy"; img.referrerPolicy = "no-referrer";
      img.addEventListener("error", () => { frame.replaceChildren(el("span","","Image unavailable")); });
      frame.append(img);
    } else frame.append(el("span","","No image"));
    if (item.backImage) {
      const inset = el("img","wardrobe-back-image"); inset.src=item.backImage; inset.alt=item.name+" (back)"; inset.loading="lazy"; inset.referrerPolicy="no-referrer";
      inset.addEventListener("error",()=>inset.remove()); frame.append(inset);
    }
    return frame;
  }
  function tile(group, item) {
    const button = el("button", "wardrobe-tile"); button.type = "button";
    button.setAttribute("aria-label","Edit "+item.name);
    if (group === "inventory") {
      button.append(thumb(item),el("span","wardrobe-name",item.name));
      if (item.color) button.append(el("span","wardrobe-meta",item.color));
    } else if (group === "outfits") {
      const photos = el("div","wardrobe-outfit-pieces");
      for (const id of item.pieces) {
        const piece = items.inventory.find(x=>x.id===id);
        if (piece) {
          const mini = el("div","wardrobe-mini"); mini.append(thumb(piece),el("span","",piece.name)); photos.append(mini);
        }
      }
      button.append(el("span","wardrobe-name",item.name));
      if (item.occasion) button.append(el("span","wardrobe-meta",item.occasion));
      button.append(photos);
    } else {
      button.append(el("span","wardrobe-name",item.name));
      if (item.note) button.append(el("span","wardrobe-meta",item.note));
    }
    button.addEventListener("click",()=>edit(group,item));
    return button;
  }
  function render() {
    const inventory = $("inventory"); inventory.replaceChildren();
    if (!items.inventory.length) inventory.append(el("p","wardrobe-empty","No items yet."));
    for (const category of categories) {
      const owned = items.inventory.filter(item=>item.category===category);
      if (!owned.length) continue;
      const group = el("section","wardrobe-category");
      const grid = el("div","wardrobe-grid");
      for (const item of owned) grid.append(tile("inventory",item));
      group.append(el("h3","",category),grid); inventory.append(group);
    }
    for (const group of ["outfits","missing"]) {
      const node = $(group); node.replaceChildren();
      if (!items[group].length) node.append(el("p","wardrobe-empty",group==="outfits"?"No outfits yet.":"No missing basics yet."));
      else for (const item of items[group]) node.append(tile(group,item));
    }
    addButton("outfits").disabled = !items.inventory.length;
    addButton("outfits").title = items.inventory.length?"":"Add wardrobe items first";
  }
  function dialogError(message) {
    const node = $("dialog-notice"); node.textContent = message; node.hidden = !message;
  }
  function edit(group,item = null) {
    if (!store.canEdit()) { error("Sign in again to make changes.",true); return; }
    editing = {group,id:item?.id};
    $("menu-title").textContent = (item?"Edit ":"Add ") + (group==="outfits"?"outfit":"item");
    $("edit-name").value = item?.name || "";
    $("edit-note").value = item?.note || "";
    $("inventory-fields").hidden = group!=="inventory";
    $("outfit-fields").hidden = group!=="outfits";
    $("edit-image").disabled = group!=="inventory";
    $("edit-back-image").disabled = group!=="inventory";
    $("edit-category").value = item?.category || categories[0];
    $("edit-color").value = item?.color || "";
    $("edit-image").value = item?.image || "";
    $("edit-back-image").value = item?.backImage || "";
    $("edit-occasion").value = item?.occasion || "";
    const pieces = $("edit-pieces"); pieces.replaceChildren();
    if (group==="outfits") for (const piece of items.inventory) {
      const label = el("label","wardrobe-piece");
      const checkbox = el("input"); checkbox.type = "checkbox"; checkbox.value = piece.id; checkbox.checked = Boolean(item?.pieces.includes(piece.id));
      label.append(checkbox,thumb(piece),el("span","",piece.name)); pieces.append(label);
    }
    $("delete-item").hidden = !item;
    dialogError(""); $("item-menu").showModal(); $("edit-name").focus();
  }
  function finish(message) {
    $("item-menu").close(); render(); store.changed(message);
  }
  function save(event) {
    event.preventDefault();
    if (!store.canEdit() || !editing) { dialogError("Sign in again to save."); return; }
    const {group,id} = editing;
    const name = $("edit-name").value.trim();
    if (!name) { dialogError("Enter a name."); return; }
    const item = {id:id || newId(),name,note:$("edit-note").value.trim()};
    if (group==="inventory") {
      const image = $("edit-image").value.trim();
      if (image && !/^https:\/\/[^\s]+$/i.test(image)) { dialogError("Use an HTTPS image URL."); return; }
      const backImage = $("edit-back-image").value.trim();
      if (backImage && !/^https:\/\/[^\s]+$/i.test(backImage)) { dialogError("Use an HTTPS back image URL."); return; }
      Object.assign(item,{category:$("edit-category").value,color:$("edit-color").value.trim(),image});
      if (backImage) item.backImage=backImage;
    } else if (group==="outfits") {
      item.occasion = $("edit-occasion").value.trim();
      item.pieces = Array.from($("edit-pieces").querySelectorAll("input:checked"),box=>box.value);
      if (!item.pieces.length) { dialogError("Select at least one wardrobe piece."); return; }
    }
    const index = items[group].findIndex(x=>x.id===id);
    if (index<0) items[group].push(item); else items[group][index]=item;
    finish("Wardrobe updated");
  }
  function remove() {
    if (!store.canEdit() || !editing?.id) return;
    const {group,id} = editing;
    if (group==="inventory" && items.outfits.some(x=>x.pieces.includes(id))) {
      dialogError("Remove this piece from its outfits before deleting it."); return;
    }
    items[group] = items[group].filter(x=>x.id!==id);
    finish("Item removed");
  }
  async function init() {
    if (!auth.hasSession()) { error("Sign in to access your saved library.",true); return; }
    error("Loading your library…");
    try {
      items = await store.load();
      if (!items || !groups.every(group=>Array.isArray(items[group]))) throw Error("Saved data is invalid.");
      for (const category of categories) { const option = el("option","",category); option.value=category; $("edit-category").append(option); }
      for (const group of groups) addButton(group).addEventListener("click",()=>edit(group));
      $("item-editor").addEventListener("submit",save);
      $("close-menu").addEventListener("click",()=>$("item-menu").close());
      $("delete-item").addEventListener("click",remove);
      render(); $("wardrobe").hidden=false; error("");
    } catch(reason) { error(reason.status===401?"Sign in to access your saved library.":reason.message,reason.status===401); }
  }
  void init();
})();
