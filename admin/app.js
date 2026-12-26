(() => {
  "use strict";
  const auth = window.LibraryAuth;
  const {el, newId, handle, persistence} = window.LibraryLists;
  const $ = id => document.getElementById(id);
  const sections = [
    {id:"monthly", title:"Monthly subscriptions", fields:[["charge","Charge date"],["amount","Amount"]]},
    {id:"yearly", title:"Yearly subscriptions", fields:[["expiry","Expiration / renewal"],["charge","Charge date"],["amount","Amount"]]},
    {id:"recurring", title:"Recurring purchases", fields:[["frequency","Frequency"],["charge","Next order"],["amount","Amount"],["autoship","Autoship"]]}
  ];
  let items = Object.fromEntries(sections.map(({id}) => [id, []])), editing = null, dragged = null;
  let suppressClickUntil = 0;
  const money = new Intl.NumberFormat("en-US", {style:"currency",currency:"USD"});
  const copy = () => Object.fromEntries(sections.map(({id}) => [id,items[id].map(item => ({...item}))]));
  const notify = message => { $("announcement").textContent = message; };
  function error(message, signIn = false, retry = false) {
    for (const id of ["notice","dialog-notice"]) {
      const node = $(id);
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
        node.append(" ",button);
      }
    }
  }
  const store = persistence({library:"admin",snapshot:copy,error,notify});
  function commit(next,message) {
    if (!store.canEdit()) return false;
    items = next;
    render();
    store.changed(message);
    return true;
  }
  function getSection(id) { return sections.find(section => section.id === id); }
  function find(category,id,data=items) { return data[category].findIndex(item => item.id===id); }
  function clearDrag() {
    document.querySelectorAll(".dragging,.drop-before,.drop-after").forEach(row => row.classList.remove("dragging","drop-before","drop-after"));
  }
  function endDrag() { dragged = null; suppressClickUntil=Date.now()+200; clearDrag(); }
  function move(category,id,index) {
    const next = copy();
    const from = find(category,id,next);
    if (from<0 || index<0 || index>=next[category].length || from===index) return false;
    const [item] = next[category].splice(from,1);
    next[category].splice(index,0,item);
    return commit(next,"Item reordered");
  }
  function makeRow(section,item) {
    const row = el("tr");
    row.dataset.id=item.id;
    const name = el("td","name-cell"), group = el("div","item-cell");
    const dragButton = handle(item.name,{
      click: () => { if(Date.now()>=suppressClickUntil) openEditor(section.id,item.id); },
      dragstart: event => {
        dragged={category:section.id,id:item.id};
        event.dataTransfer.effectAllowed="move";
        event.dataTransfer.setData("text/plain",item.id);
        if(event.dataTransfer.setDragImage) event.dataTransfer.setDragImage(row,12,16);
        row.classList.add("dragging");
      },dragend:endDrag
    });
    const label=el("button","item-label",item.name);
    label.type="button";
    label.addEventListener("click",() => openEditor(section.id,item.id));
    group.append(dragButton,label); name.append(group); row.append(name);
    for(const [key] of section.fields) {
      const cell=el("td",key==="amount"?"amount":"");
      if(key==="autoship") {
        const tag=el("button","tag "+(item.autoship?"autoship":"manual"),item.autoship?"Autoship":"Manual");
        tag.type="button";
        tag.setAttribute("aria-label",item.name+": "+tag.textContent+". Click to switch.");
        tag.addEventListener("click",() => {
          const next=copy(), index=find(section.id,item.id,next);
          if(index<0) return;
          next[section.id][index].autoship=!item.autoship;
          commit(next,"Autoship updated");
        });
        cell.append(tag);
      } else cell.textContent=key==="amount"?(item.amount===null?"—":money.format(item.amount)):(item[key]||"—");
      row.append(cell);
    }
    row.addEventListener("dragover",event => {
      if(!dragged||dragged.category!==section.id||dragged.id===item.id) return;
      event.preventDefault();
      event.dataTransfer.dropEffect="move";
      document.querySelectorAll(".drop-before,.drop-after").forEach(node=>node.classList.remove("drop-before","drop-after"));
      const bounds=row.getBoundingClientRect();
      row.classList.add(event.clientY>bounds.top+bounds.height/2?"drop-after":"drop-before");
    });
    row.addEventListener("drop",event => {
      if(!dragged||dragged.category!==section.id||dragged.id===item.id) return;
      event.preventDefault();
      const from=find(section.id,dragged.id), to=find(section.id,item.id);
      const bounds=row.getBoundingClientRect(), after=event.clientY>bounds.top+bounds.height/2;
      move(section.id,dragged.id,to+(after?1:0)-(from<to?1:0));
      endDrag();
    });
    return row;
  }
  function makeSection(section) {
    const panel=el("section","admin-section");
    const heading=el("h2","",section.title);
    heading.id="title-"+section.id; panel.setAttribute("aria-labelledby",heading.id);
    const scroll=el("div","table-scroll"), table=el("table");
    const head=el("thead"), header=el("tr");
    for(const [key,label] of [["name","Item"],...section.fields]) {
      const cell=el("th",key==="amount"?"amount":key==="name"?"name-cell":"",label);
      cell.scope="col"; header.append(cell);
    }
    head.append(header);
    const body=el("tbody");
    if(section.id!=="recurring") {
      const row=el("tr","total");
      const label=el("td","","Total"); label.colSpan=section.fields.length;
      const amounts=items[section.id].filter(item=>item.amount!==null);
      row.append(label,el("td","amount",amounts.length?money.format(amounts.reduce((sum,item)=>sum+item.amount,0)):"—"));
      body.append(row);
    }
    for(const item of items[section.id]) body.append(makeRow(section,item));
    table.append(head,body); scroll.append(table);
    const add=el("button","add-button","+ Add item"); add.type="button";
    add.setAttribute("aria-label","Add item to "+section.title);
    add.addEventListener("click",()=>openEditor(section.id,null));
    const footer=el("div","add-form");footer.append(add);
    panel.append(heading,scroll,footer);return panel;
  }
  function render() { $("sections").replaceChildren(...sections.map(makeSection)); }
  function openEditor(category,id) {
    const section=getSection(category), item=id?items[category][find(category,id)]:null;
    if(id&&!item) return;
    editing={category,id};
    $("menu-title").textContent=item?"Edit item":"Add item";
    $("edit-name").value=item?.name||"";
    const fields=$("edit-fields");fields.replaceChildren();
    for(const [key,label] of section.fields) {
      const input=el("input");
      input.id="edit-"+key;
      if(key==="autoship") {
        const select=el("select"); select.id=input.id;
        for(const [value,text] of [["false","Manual"],["true","Autoship"]]) {
          const option=el("option","",text);option.value=value;select.append(option);
        }
        select.value=String(Boolean(item?.autoship));
        const lbl=el("label","",label);lbl.htmlFor=select.id;
        const wrap=el("span","select-wrap");wrap.append(select);fields.append(lbl,wrap);
      } else {
        if(key==="amount") {
          input.type="number";input.min="0";input.max="100000000";input.step="0.01";
        } else { input.maxLength=100; }
        input.value=item?.[key]??"";
        const lbl=el("label","",label);lbl.htmlFor=input.id;fields.append(lbl,input);
      }
    }
    $("delete-item").hidden=!item;
    $("move-actions").hidden=!item;
    updateMoveButtons();
    $("item-menu").showModal();$("edit-name").focus();
  }
  function updateMoveButtons() {
    const index=editing?.id?find(editing.category,editing.id):-1;
    $("move-up").disabled=index<=0;
    $("move-down").disabled=index<0||index>=items[editing.category].length-1;
  }
  $("close-menu").addEventListener("click",()=>$("item-menu").close());
  $("item-menu").addEventListener("close",()=>{editing=null;});
  $("move-up").addEventListener("click",()=>{ if(editing?.id && move(editing.category,editing.id,find(editing.category,editing.id)-1))updateMoveButtons(); });
  $("move-down").addEventListener("click",()=>{ if(editing?.id && move(editing.category,editing.id,find(editing.category,editing.id)+1))updateMoveButtons(); });
  $("delete-item").addEventListener("click",()=>{
    if(!editing?.id) return;
    const next=copy(), index=find(editing.category,editing.id,next);
    if(index>=0){next[editing.category].splice(index,1);if(commit(next,"Item removed"))$("item-menu").close();}
  });
  $("item-editor").addEventListener("submit",event=>{
    event.preventDefault();
    if(!editing)return;
    const name=$("edit-name").value.trim();if(!name)return;
    const section=getSection(editing.category), next=copy();
    const item={id:editing.id||newId(),name};
    for(const [key] of section.fields){
      const value=$("edit-"+key).value.trim();
      item[key]=key==="amount"?(value===""?null:Number(value)):key==="autoship"?value==="true":value;
    }
    if(editing.id) {
      const index=find(section.id,editing.id,next);if(index<0)return;next[section.id][index]=item;
    } else next[section.id].push(item);
    if(commit(next,"Item saved"))$("item-menu").close();
  });
  async function init(){
    if(!auth.hasSession()){error("Sign in to access your saved library.",true);return;}
    error("Loading your library…");
    try{
      const loaded=await store.load();
      for(const {id} of sections)if(!Array.isArray(loaded[id]))throw Error("Saved data is invalid.");
      items=loaded;error("");render();
    }catch(reason){error(reason.status===401?"Sign in to access your saved library.":reason.message,reason.status===401);}
  }
  void init();
})();
