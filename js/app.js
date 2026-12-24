const make=(tag,text,className)=>{const node=document.createElement(tag);if(text)node.textContent=text;if(className)node.className=className;return node;};
const days=["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];
function formatTime(minutes){
  const hour=Math.floor(minutes/60),minute=minutes%60;
  return (hour%12||12)+(minute?":"+String(minute).padStart(2,"0"):"")+" "+(hour<12?"AM":"PM");
}
function renderWeek(schedule){
  const week=document.getElementById("week");
  const start=schedule.startHour*60,end=schedule.endHour*60;
  if(!Number.isInteger(start)||!Number.isInteger(end)||start<0||end>1440||end<=start)throw new Error("Invalid weekly schedule hours.");
  const duration=end-start, height=`calc(var(--hour-height) * ${duration/60})`;
  week.append(make("div","","week-corner"));
  for(const day of days)week.append(make("h3",day,"day-heading"));
  const gutter=make("div","","time-gutter");gutter.style.height=height;
  for(let t=start;t<end;t+=60){
    const label=make("span",formatTime(t),"time-label");
    label.style.top=(t-start)/duration*100+"%";gutter.append(label);
  }
  week.append(gutter);
  const columns=days.map(day=>{
    const column=make("div","","day-column");column.style.height=height;column.setAttribute("aria-label",day);week.append(column);return column;
  });
  for(const block of schedule.blocks){
    const dayIndex=days.indexOf(block.day);
    if(dayIndex<0||!Number.isInteger(block.start)||!Number.isInteger(block.end)||block.start>=block.end||block.start<0||block.end>1440)continue;
    const from=Math.max(start,block.start),to=Math.min(end,block.end);
    if(to<=from)continue;
    const node=make("div","","time-block");
    if(from>start&&schedule.blocks.some(other=>other.day===block.day&&other.end===from&&Number.isInteger(other.start)&&other.start>=0&&other.start<from))node.classList.add("has-previous");
    if(to<end&&schedule.blocks.some(other=>other.day===block.day&&other.start===to&&Number.isInteger(other.end)&&other.end<=1440&&other.end>to))node.classList.add("has-next");
    node.style.top=(from-start)/duration*100+"%";
    node.style.bottom=(end-to)/duration*100+"%";
    const color=schedule.palette.includes(block.color)?block.color:schedule.palette[0];
    node.style.setProperty("--event-color",color);
    node.append(make("span",block.title,"block-title"));
    if(to-from>=45){node.append(make("span",formatTime(block.start)+" – "+formatTime(block.end),"block-time"));}
    if(to-from<45)node.classList.add("short-block");
    node.title=block.title+" · "+formatTime(block.start)+" – "+formatTime(block.end);
    node.setAttribute("aria-label",block.title+", "+formatTime(block.start)+" to "+formatTime(block.end));
    columns[dayIndex].append(node);
  }
}
async function loadDashboard(){
  const response=await fetch("./data.json",{cache:"no-cache"});
  if(!response.ok)throw new Error("Dashboard information could not be loaded.");
  const data=await response.json();
  renderWeek(data.weeklySchedule);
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
