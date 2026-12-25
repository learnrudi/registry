import assert from "node:assert/strict";
import {mkdtempSync,readFileSync,readdirSync,rmSync,statSync,writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {createPlan,encodePlan,validatePlan} from "../src/plan.mjs";
import {workspace} from "../src/workspace.mjs";

export const id="harbor-pilot";

// A generic plan with every status, a parent, chained dependencies and supervised agents.
export function samplePlan(){
  const plan=createPlan("Harbor pilot","2026-12");
  const [owner,builder,tester]=["Avery Lane","Build agent","Test agent"];
  plan.team=[
    {type:"human",name:owner,role:"Project lead",access:{role:"owner",tabs:{overview:"edit",team:"edit",gantt:"edit",tasks:"edit",analytics:"edit"}}},
    {type:"agent",name:builder,role:"Engineering",supervisor:owner,context:"",permissions:"Prepare changes for review."},
    {type:"agent",name:tester,role:"Testing",supervisor:owner,context:"",permissions:"Prepare changes for review."}
  ];
  plan.sections=["Editor","Pilot"];
  const task=(id,section,name,assignee,start,end,status,extra={})=>plan.tasks.push({id,name,
    group:plan.sections[section],lead:plan.team.find(m=>m.name===assignee).role,assignee,
    start,end,status,kind:"work",needs:[],notes:"",...extra});
  task("first",0,"Build the editor",builder,"2026-12-18","2026-12-18","Done");
  task("editor",0,"Review the editor",owner,"2026-12-21","2026-12-23","In progress");
  task("roles",0,"Separate roles",builder,"2026-12-21","2026-12-21","Done",{parentId:"editor"});
  task("devices",0,"Test a phone",tester,"2026-12-22","2026-12-23","Planned",{parentId:"editor"});
  task("pin",0,"Adopt the package",builder,"2026-12-28","2026-12-30","Planned",{needs:["editor"]});
  task("pilot",1,"Confirm the scope",owner,"2027-01-04","2027-01-04","Blocked",{kind:"decision"});
  task("setup",1,"Set up",builder,"2027-01-05","2027-01-15","Planned",{needs:["pilot"]});
  task("data",1,"Prepare storage",builder,"2027-01-05","2027-01-08","Planned",{parentId:"setup",needs:["pilot"]});
  task("access",1,"Check access",builder,"2027-01-11","2027-01-15","Planned",{parentId:"setup",needs:["data"]});
  task("isolation",1,"Test isolation",tester,"2027-01-18","2027-01-22","Planned",{needs:["setup"]});
  task("release",1,"Review the pilot",owner,"2027-01-25","2027-01-25","Planned",{kind:"decision",needs:["isolation"]});
  plan.deliverables=[
    {id:"core",name:"Editor",owner:builder,due:"2026-12-20",status:"Accepted",criteria:""},
    {id:"editor",name:"Responsive editor",owner:builder,due:"2026-12-23",status:"In review",criteria:""},
    {id:"pilot",name:"Pilot decision",owner,due:"2027-01-25",status:"Planned",criteria:""}
  ];
  return validatePlan(plan);
}

// A saved copy that must be unchanged when the test ends.
export function fixture(t){
  const dir=mkdtempSync(join(tmpdir(),"manager-"));
  const path=join(dir,id+".rudi.json");
  const plan=samplePlan();
  plan.tasks[0].notes="private-marker";
  plan.team[1].context="private-marker";
  plan.deliverables[0].notes="private-marker";
  writeFileSync(path,encodePlan(plan,id));
  const run=workspace(dir,{});
  const before=statSync(path).mtimeMs;
  const contents=readFileSync(path);
  t.after(()=>{
    try{
      assert.deepEqual(readdirSync(dir),[id+".rudi.json"]);
      assert.equal(statSync(path).mtimeMs,before);
      assert.deepEqual(readFileSync(path),contents);
    }finally{rmSync(dir,{recursive:true,force:true})}
  });
  return {dir,run};
}
