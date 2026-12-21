// View state belongs to this editor only. Section folds and parent folds are independent.
const collapsedTasks=new Set();
const branches=new Map();
const bulkFold=get("toggleSubtasks");

function syncFolds() {
  let anyOpen=false;
  for(const [id,{list,control,task}] of branches){
    const closed=collapsedTasks.has(id);
    list.hidden=closed;
    control.setAttribute("aria-expanded",String(!closed));
    const label=(closed?"Expand":"Collapse")+" subtasks for "+task.name;
    control.setAttribute("aria-label",label);
    control.title=label;
    if(!closed)anyOpen=true;
  }
  bulkFold.hidden=!branches.size;
  bulkFold.textContent=anyOpen?"Collapse subtasks":"Expand subtasks";
}
bulkFold.onclick=()=>{
  const collapse=[...branches.keys()].some(id=>!collapsedTasks.has(id));
  collapsedTasks.clear();
  if(collapse)for(const id of branches.keys())collapsedTasks.add(id);
  syncFolds();
};

function addChevron(fold) {
  const arrow = document.createElementNS("http://www.w3.org/2000/svg","svg");
  arrow.setAttribute("viewBox","0 0 24 24");
  arrow.setAttribute("aria-hidden","true");
  const path = document.createElementNS(arrow.namespaceURI,"path");
  path.setAttribute("d","m6 9 6 6 6-6");
  arrow.append(path);
  fold.append(arrow);
}
function renderBranch(body,task,children) {
  const line=add(body,"div","taskLine parentTask");
  const control=button(line,"taskFold","Subtasks for "+task.name,()=>{
    if(collapsedTasks.has(task.id))collapsedTasks.delete(task.id);else collapsedTasks.add(task.id);
    syncFolds();
  });
  addChevron(control);
  renderTask(line,task);
  const count=children.filter(child=>child.status==="Done").length;
  const progress=add(line.querySelector(".name"),"span","childCount",count+" / "+children.length);
  progress.title=count+" of "+children.length+" subtasks done";
  progress.id="progress-"+task.id;
  control.setAttribute("aria-describedby",progress.id);
  const list=add(body,"div","subtasks");
  list.id="children-"+task.id;
  list.setAttribute("role","group");
  list.setAttribute("aria-label","Subtasks of "+task.name);
  control.setAttribute("aria-controls",list.id);
  branches.set(task.id,{list,control,task});
  for(const child of children)renderTask(add(list,"div","taskLine subtask"),child);
  const create=button(list,"addSubtask","Add subtask to "+task.name,()=>showTask(null,task.assignee,task.group,task));
  create.setAttribute("aria-haspopup","dialog");
  create.textContent="＋ Add subtask";
}
function renderTask(line,t) {
  const milestone=singleDay(t);
  const css={work:"",decision:"gate",estimate:"ship",meeting:"session"}[t.kind];
  const row=add(line,"button","columns job "+css);
  row.type="button";
  row.dataset.task=t.id;
  const name=add(row,"span","name");
  const flag=add(name,"span","clash","!");
  const statusMark=add(name,"span","statusMark");
  if (milestone) add(name,"i","symbol");
  const title=add(name,"span","taskTitle");
  const slot=add(row,"span","lead");
  const lead=add(slot,"span","assigneeLabel");
  const lane=add(row,"span","track");
  lane.append(grid.cloneNode(true));
  const bar=add(lane,"i","mark "+t.kind+(milestone?" symbol":""));
  bar.title=milestone?"Drag to move the date":"Drag to move · Pull either edge to resize";
  if (!milestone) {
    for (const edge of ["start","end"]) {
      const grip=add(bar,"i","grip");
      grip.dataset.edge=edge;
      grip.title=edge==="start"?"Drag to change start":"Drag to change finish";
    }
  }
  const when=add(lane,"span","when");
  add(row,"span","listOnly teamCell",t.lead);
  const owner=add(row,"span","listOnly personCell");
  const from=add(row,"span","listOnly fromCell");
  const to=add(row,"span","listOnly endCell");
  const badge=add(add(row,"span","listOnly statusCell"),"span","badge");
  const parts={row,title,lane,bar,when,lead,flag,owner,from,to,badge,statusMark};
  rows.set(t.id,parts);
  updateRow(t);
  enableDragging(t,parts);
}
function renderGroup(g,index,children) {
  const section = add(get("rows"),"section","group");
  section.style.setProperty("--tone",g.ink);
  section.style.setProperty("--tint",g.tint);
  const heading = add(section,"h3","phaseHeading");
  const fold = button(heading,"fold",g.name,()=>{
    body.hidden = !body.hidden;
    if (body.hidden) folded.add(g.name); else folded.delete(g.name);
    fold.setAttribute("aria-expanded",String(!body.hidden));
  });
  const body = add(section,"div");
  body.id = "phase-"+index;
  body.hidden=folded.has(g.name);
  fold.setAttribute("aria-expanded",String(!body.hidden));
  fold.setAttribute("aria-controls",body.id);
  // Keep an explicit phase number, including zero, instead of adding a second one.
  if (!/^(?:phase\s+)?\d+\s*(?:[·:–—-]|$)/i.test(g.name))
    add(fold,"span","seq",String(index+1).padStart(2,"0"));
  add(fold,"span","",g.name);
  addChevron(fold);
  const rename=button(heading,"phaseRename","Rename section "+g.name,()=>showSection(g.name));
  rename.title="Rename section";
  rename.textContent="Rename";
  const create=button(heading,"phaseAdd","Add task to "+g.name,()=>showTask(null,"",g.name));
  create.textContent="+ Add task";
  create.setAttribute("aria-haspopup","dialog");
  const roots=tasks.filter(t=>!t.parentId && t.group===g.name);
  for(const root of roots){
    if(children.has(root.id))renderBranch(body,root,children.get(root.id));
    else renderTask(add(body,"div","taskLine"),root);
  }
  if(!roots.length)add(body,"p","emptySection","No tasks yet. Choose + Add task to get started.");
}
function render() {
  paintBrand();
  tasks=plan.tasks;
  rows.clear();
  branches.clear();
  get("rows").replaceChildren();
  grid=calendarGrid();
  const pristine=pristinePlan();
  get("title").textContent=pristine?"Projects":plan.name;
  get("projectSettings").title=plan.name+" · Edit project name and timeline";
  document.title=pristine?"RUDI Projects":plan.name+" · RUDI Projects";
  const phases=sectionNames(plan);
  get("chart").style.setProperty("--phases",phases.length);
  get("chart").style.setProperty("--count",Math.max(tasks.length,1));
  const children=new Map();
  for(const t of tasks)if(t.parentId){
    if(!children.has(t.parentId))children.set(t.parentId,[]);
    children.get(t.parentId).push(t);
  }
  phases.forEach((name,i)=>{
    const [ink,tint]=palette[i%palette.length];
    renderGroup({name,ink,tint},i,children);
  });
  syncFolds();
  get("empty").hidden=Boolean(phases.length);
  get("welcome").textContent=pristine?"What are you planning?":"Add your first work item";
  get("intro").textContent=pristine?"Choose a starting point. Add your team and set the timeline.":
    "Start with a section in the toolbar, or add your first task and name its phase.";
  get("startProject").textContent=pristine?"New project":"Add work item";
  get("startProject").onclick=pristine?()=>showProject("project"):()=>showTask();
  const assigned=tasks.filter(t=>t.assignee).length;
  const done=tasks.filter(t=>t.status==="Done").length;
  const issues=tasks.filter(t=>scheduleIssues(t).length).length;
  get("progress").textContent=assigned+" of "+tasks.length+" assigned · "+done+" done"+(issues?" · "+issues+" with date conflicts":"");
  arrangeTabs();
  drawOverview();drawTeam();selectSection(section);
}
get("projectSettings").onclick=()=>showProject();
get("startCampaign").onclick=()=>showProject("campaign");
get("newPlan").onclick=()=>{const link=new URL(location.href);link.search="?draft="+crypto.randomUUID();window.open(link,"_blank","noopener")};
get("exportPlan").onclick=exportPlan;
get("customizeTabs").onclick=customizeTabs;
get("workspaceSettings").onclick=workspaceSettings;
for(const tab of get("workspaceTabs").querySelectorAll("button"))tab.onclick=()=>selectSection(tab.id.slice(0,-3));
get("addSection").onclick=()=>showSection();
get("addTask").addEventListener("click",()=>showTask());
get("saveCopy").addEventListener("click",saveCopy);
get("undo").addEventListener("click",()=>lastUndo?.());
window.addEventListener("beforeunload",event=>{
  if (unsaved) { event.preventDefault(); event.returnValue=true; }
});
const more = get("moreActions");
function closeCommands() {
  more.open = false;
  more.querySelector("summary").focus({preventScroll:true});
}
more.addEventListener("keydown", event => {
  if (event.key === "Escape" && more.open) closeCommands();
});
document.addEventListener("click", event => {
  if (!more.open) return;
  if (!more.contains(event.target)) more.open = false;
  else if (event.target.closest("button")) closeCommands();
});
more.addEventListener("focusout", event => {
  if (event.relatedTarget && !more.contains(event.relatedTarget)) more.open = false;
});
get("print").addEventListener("click",()=>window.print());
panel.addEventListener("click",event=>{
  if (event.target !== panel) return;
  const r = panel.getBoundingClientRect();
  if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) panel.close();
});

let section="overview";
const pristinePlan=()=>plan.name==="Untitled project"&&!plan.tasks.length&&!plan.sections?.length&&!plan.team.length&&!plan.links?.length&&!plan.objective;
function selectSection(name){
  const allowed=viewKeys();
  if(!allowed.includes(name))name="overview";
  const switching=section!==name;
  section=name;
  const start=pristinePlan();
  get("workspaceTabs").hidden=start;
  more.hidden=start;
  get("overview").hidden=start||name!=="overview";
  get("team").hidden=start||name!=="team";
  get("schedule").hidden=!start&&!["gantt","list"].includes(name);
  for(const tab of get("workspaceTabs").querySelectorAll("button")){
    const key=tab.id.slice(0,-3);
    tab.hidden=!allowed.includes(key);
    tab.setAttribute("aria-pressed",String(key===name));
  }
  const records=get("records");
  records.hidden=start||["overview","team","gantt","list"].includes(name);
  if(!records.hidden){
    records.setAttribute("aria-label",get(name+"Tab").textContent);
    recordView(name);
    if(switching)records.scrollTop=0;
  }
  if(!start&&["list","gantt"].includes(name)){
    setView(name==="list");
    if(switching)get("chart").scrollTop=0;
  }
  get("startCampaign").hidden=!start;
  get("addTask").hidden=start;
  get("addSection").hidden=start;
  get("progress").hidden=start;
  get("newPlan").hidden=start||!!shared;
  get("exportPlan").hidden=start;
  get("saveCopy").hidden=start;
  get("print").hidden=start;
  get("period").hidden=start;
}
function action(parent,label,fn,cls="textAction"){
  const control=button(parent,cls,label,fn);
  control.textContent=label;
  return control;
}
function showMember(member,type){
  const agent=type==="agent";
  showPanel(plan.name,(member?"Edit ":"Add ")+(agent?"agent":"human"),agent?"Describe the assignment. This does not authorize tool access.":"Add a person who can own tasks or supervise agents.",palette[0][0]);
  const {field,finish}=editor();
  const inputs={};
  inputs.name=field("Name","text",member?.name??"",{required:true,max:100});
  inputs.role=field("Role","text",member?.role??"",{max:120});
  if(agent){
    for(const [key,label] of [["skills","Skills"],["connectors","Connectors"],["context","Context references"],["permissions","Permissions and approval rules"]])
      inputs[key]=field(label,"text",member?.[key]??"",{wide:true,max:600});
    const humans=plan.team.filter(m=>m.type==="human").map(m=>[m.name,m.name]);
    inputs.supervisor=field("Human supervisor","select",member?.supervisor??"",{choices:[["","Unassigned"],...humans],wide:true});
  }
  finish("Save member",()=>{
    const next={type};
    for(const [key,el] of Object.entries(inputs))next[key]=el.value;
    commit(putMember(plan,next,member?.name));
  },agent?"Reference connector names only. Never enter credentials.":"");
  inputs.name.focus();
}
function drawTeam(){
  const root=get("team");
  const expanded=new Set([...root.querySelectorAll("details[open]")].map(el=>el.dataset.name));
  root.replaceChildren();
  add(root,"div","caption",plan.name);
  add(root,"h2","","Team");
  const controls=add(root,"div","controls");
  action(controls,"Add human",()=>showMember(null,"human"),"primary");
  action(controls,"Add agent",()=>showMember(null,"agent"),"secondary");
  add(root,"p","helper","Assignments describe responsibility. Agents need a connected host to run.");
  const members=new Map(plan.team.map(m=>[m.name,m]));
  for(const task of tasks)for(const name of task.assignee.split(",").map(v=>v.trim()))
    if(!members.has(name))members.set(name,{name,type:"unlinked"});
  for(const m of members.values()){
    const list=memberTasks(plan,m.name);
    const row=add(root,"details","member");
    row.dataset.name=m.name;
    row.open=expanded.has(m.name);
    const head=add(row,"summary");
    add(head,"small","caption",m.type==="unlinked"?"Task":m.type);
    const title=add(head,"span");
    add(title,"b","",m.name||"Unassigned");
    if(m.role)add(title,"small","",m.role);
    const active=list.filter(t=>t.status==="In progress").length;
    const blocked=list.filter(t=>t.status==="Blocked").length;
    add(head,"small","memberStatus",[list.length+(list.length===1?" task":" tasks"),
      active?active+" in progress":"",blocked?blocked+" blocked":""].filter(Boolean).join(" · "));
    const info=add(row,"div","memberInfo");
    if(m.type==="agent"){
      for(const key of ["skills","connectors","context","permissions","supervisor"]){
        const line=add(info,"p");
        add(line,"b","",key[0].toUpperCase()+key.slice(1)+" · ");
        line.append(m[key]||"Not specified");
      }
    }
    if(m.type!=="unlinked")action(info,"Edit profile",()=>showMember(m,m.type));
    action(info,"Add task",()=>showTask(null,m.name));
    for(const t of list)action(info,t.name+" · "+t.status,()=>showTask(t),"workLink");
  }
}
function drawOverview(){
  const root=get("overview");
  root.replaceChildren();
  const hero=add(root,"div","hero");
  const intro=add(hero,"div");
  if(plan.objective)add(intro,"p","",plan.objective);
  action(intro,"Edit brief",()=>showProject(),"textAction");
  action(intro,"Customize tabs",customizeTabs);
  const progress=add(hero,"div");
  const done=tasks.filter(t=>t.status==="Done").length;
  add(progress,"h2","completion",done+" of "+tasks.length+" tasks complete");
  const bar=add(progress,"progress");
  bar.max=Math.max(tasks.length,1);bar.value=done;bar.setAttribute("aria-label","Completed tasks");
  const next=tasks.filter(t=>!["Done","Blocked"].includes(t.status)&&t.needs.every(id=>tasks.some(d=>d.id===id&&d.status==="Done"))).sort((a,b)=>a.start.localeCompare(b.start))[0];
  if(next)action(progress,"Next · "+next.name+" →",()=>showTask(next));
  else if(tasks.length>done)add(progress,"p","","Check blocked tasks and dependencies.");
  drawMetrics(root);
  if(shared&&plan.type==="campaign"&&document.body.dataset.materials){
    const links=add(root,"nav","controls");
    links.setAttribute("aria-label","Campaign materials");
    links.style.flexWrap="wrap";
    for(const file of document.body.dataset.materials.split(",")){
      if(file.endsWith(".html")&&plan.prospects.length)continue;
      const link=add(links,"a","textAction",file==="Campaign.md"?"Brief":file.split(".")[0]);
      link.href=location.pathname+"/"+encodeURIComponent(file);
      link.target="_blank";
      link.rel="noopener noreferrer";
    }
  }
  const body=add(root,"div","brief");
  const details=add(body,"div");
  add(details,"h3","",plan.type==="campaign"?"Audience and approach":"Scope and approach");
  add(details,"p","",plan.strategy||"Add your approach in the brief.");
  if(plan.target){add(details,"h3","","Success measure");add(details,"p","",plan.target)}
  drawLinks(details);
  const group=add(body,"div");
  add(group,"h3","","Team");
  for(const m of plan.team)action(group,m.name+" · "+m.type+" · "+memberTasks(plan,m.name).length,()=>selectSection("team"),"workLink");
  action(group,plan.team.length?"Manage team →":"Build your team →",()=>selectSection("team"));
}
function exportPlan(){
  const id=plan.name.toLowerCase().replace(/[^a-z0-9]+/g,"-").slice(0,64).replace(/^-|-$/g,"")||"plan";
  const link=add(document.body,"a");
  link.href=URL.createObjectURL(new Blob([encodePlan(plan,id)],{type:"application/json"}));
  link.download=id+".rudi.json";
  link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),60000);
}
