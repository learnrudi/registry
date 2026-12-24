import test from "node:test";
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {page} from "../src/shell.mjs";
import {createPlan,validatePlan,bounds,encodePlan,decodePlan,removeTask,shiftDates,editSection} from "../src/plan.mjs";

const base=createPlan("Roadmap","2027-01");
const task={id:"parent",name:"Planning",start:"2027-01-01",end:"2027-01-31",status:"Planned",
  kind:"work",assignee:"Ari",lead:"Design",group:"Design",notes:"",needs:[]};

test("assembled modules parse in all three modes and include a shared schedule",()=>{
  for(const mode of [{},{connected:true},{reviewed:{}}]){
    const html=page(mode);
    const source=html.split('<script type="module">')[1].split("</script>")[0];
    execFileSync(process.execPath,["--input-type=module","--check"],{input:source});
    for(const fn of ["cloudGrid","taskFilters","applyFilters","documentTable"])assert.ok(source.includes("function "+fn+"("));
  }
});
test("duration is independent from zoom and validates the inclusive finish",()=>{
  assert.deepEqual(bounds(base),["2027-01-01","2027-03-31"]);
  const endDate="2034-12-31";
  const long=validatePlan({...base,endDate,tasks:[{...task,end:endDate}]});
  assert.deepEqual(bounds(decodePlan(encodePlan(long,"v1")).plan),["2027-01-01",endDate]);
  assert.equal(shiftDates(long,task,"end",10000)[1],endDate);
  for(const endDate of ["2026-12-31","2028-02-30","2034-11-30",null])
    assert.throws(()=>validatePlan({...long,endDate}));
});
test("deletion promotes children and removes links without mutating the undo snapshot",()=>{
  const comments=[{at:"2027-01-01T12:00:00Z",text:"Please review."}];
  const plan=validatePlan({...base,tasks:[{...task,comments},{...task,id:"sub",parentId:task.id,needs:[task.id]}]});
  const next=removeTask(plan,task.id);
  assert.equal(next.tasks.length,1);
  assert.equal(next.tasks[0].parentId,undefined);
  assert.deepEqual(next.tasks[0].needs,[]);
  assert.deepEqual(plan.tasks[0].comments,comments);
  assert.throws(()=>removeTask(next,task.id));
  assert.throws(()=>validatePlan({...base,tasks:[{...task,comments:[{}]}]}));
});
test("profiles and link types survive editing, invalid levels and unsafe URLs are rejected",()=>{
  const person={name:"Ari",type:"human",role:"Design",access:{role:"viewer",tabs:{tasks:"view",team:"hidden"}}};
  const doc={id:"web",title:"Policy",type:"Decision",folder:"Decisions",url:"https://example.org/policy"};
  const library={folders:["Decisions"],items:[doc]};
  const saved=decodePlan(encodePlan({...base,team:[person],library},"v1")).plan;
  assert.deepEqual(saved.team,[person]);
  assert.deepEqual(saved.library,library);
  for(const level of ["edit","admin"])assert.throws(()=>validatePlan({...saved,
    team:[{...person,access:{role:"viewer",tabs:{tasks:level}}}]}));
  assert.throws(()=>validatePlan({...saved,team:[{...person,type:"agent"}]}));
  assert.throws(()=>validatePlan({...saved,library:{...library,items:[{...doc,url:"javascript:void(0)"}]}}));
});

test("library sections follow renames without changing identically named folders",()=>{
  const link={id:"one",title:"Outline",url:"https://example.org/outline",section:"Design"};
  const file={id:"two",title:"Draft",folder:"Design",filename:"draft.txt",data:"YWJj"};
  const library={folders:["Design"],items:[link,file]};
  const original=validatePlan({...base,library,tasks:[task]});
  const next=editSection(original,"Creative","Design");
  assert.equal(next.library.items[0].section,"Creative");
  assert.deepEqual(next.library.items[1],file);
  assert.equal(original.library.items[0].section,"Design");
  assert.throws(()=>validatePlan({...base,library}),/section/);
  assert.throws(()=>validatePlan({...original,library:{...library,items:[{...link,folder:"Design"}]}}),/section/);
});
