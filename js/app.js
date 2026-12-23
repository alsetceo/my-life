const make=(tag,text,className)=>{const node=document.createElement(tag);if(text)node.textContent=text;if(className)node.className=className;return node;};
const days=["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];
const week=document.getElementById("week");
for(const day of days){const section=make("section","","day");section.append(make("h3",day),make("ul","","day-items"));week.append(section);}
async function loadDashboard(){
  const response=await fetch("./data.json",{cache:"no-cache"});
  if(!response.ok)throw new Error("Dashboard information could not be loaded.");
  const data=await response.json();
  const libraries=document.getElementById("libraries");
  for(const library of data.libraries){
    const item=make("li");
    if(library.url){const link=make("a",library.name);link.href=library.url;item.append(link);}
    else{const label=make("span",library.name,"unavailable");label.title="Library not yet published";item.append(label);}
    libraries.append(item);
  }
  const tasks=document.getElementById("tasks");
  for(const task of data.tasks.filter(task=>task.status!=="completed")){
    const item=make("li");item.append(make("div",task.title,"task-title"));
    if(task.details)item.append(make("p",task.details,"task-details"));
    tasks.append(item);
  }
  if(!tasks.children.length)tasks.append(make("li","No outstanding tasks."));
}
loadDashboard().catch(error=>{const notice=document.getElementById("error");notice.textContent=error.message;notice.hidden=false;});
