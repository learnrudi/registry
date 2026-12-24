import {mkdirSync,mkdtempSync,readFileSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {workspace} from "../src/workspace.mjs";
import {execute} from "../src/mcp.mjs";

// Made-up plan folders shared by the prerequisite tests.
export function space(t,name="plans"){
  const root=mkdtempSync(join(tmpdir(),"prerequisites-"));
  t.after(()=>rmSync(root,{recursive:true,force:true}));
  const dir=join(root,name);
  mkdirSync(dir);
  return {root,dir,...open(dir)};
}
// Made-up projects. Each helper reads the current revision first, as an agent would.
export function open(dir,locations={}){
  const run=workspace(dir,locations);
  const saved=id=>run("read",{id});
  const send=(action,id,args)=>execute(run,action,{id,revision:saved(id).revision,...args});
  const project=(id,name=id)=>execute(run,"create",{id,name,type:"project",month:"2027-02"});
  const task=(id,name,extra={})=>send("task",id,{task:{name,start:"2027-02-08",end:"2027-02-12",...extra}}).plan.tasks.at(-1).id;
  const change=(id,task)=>send("task",id,{task});
  const link=(id,taskId,project,task,operation="add")=>send("prerequisite",id,{taskId,prerequisite:{project,task},operation});
  const file=id=>join(dir,id+".rudi.json");
  const refs=(id,taskId)=>JSON.parse(readFileSync(file(id),"utf8")).plan.tasks.find(t=>t.id===taskId).prerequisites??[];
  return {run,saved,send,project,task,change,link,file,refs};
}
export function pair(t){
  const s=space(t);
  s.project("harbor","Harbor pilot");s.project("permit","Permit review");
  return {...s,build:s.task("harbor","Build the dock"),paint:s.task("harbor","Paint the dock"),
    file1:s.task("permit","File the permit"),grant:s.task("permit","Permit granted",{kind:"decision",end:"2027-02-08"})};
}
