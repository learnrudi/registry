import test from "node:test";
import assert from "node:assert/strict";
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {createPlan,encodePlan,decodePlan,bounds} from "../src/plan.mjs";
import {workspace} from "../src/workspace.mjs";
import {execute} from "../src/mcp.mjs";
import {build} from "../src/package.mjs";

// Every writer before configurable finish dates accepted only this envelope,
// then saved the plan again without endDate.
const olderWriterOpens=raw=>JSON.parse(raw).version===1;

function folder(t){
  const dir=mkdtempSync(join(tmpdir(),"years-"));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  return {run:workspace(dir,{}),file:id=>join(dir,id+".rudi.json")};
}

test("a saved finish date cannot be dropped by an older writer",t=>{
  const {run,file}=folder(t);
  const created=run("create",{id:"harbor",name:"Harbor pilot",type:"project",month:"2026-12"});
  assert.equal(olderWriterOpens(readFileSync(file("harbor"),"utf8")),true,"Three-month plans keep the original format");
  run("brief",{id:"harbor",revision:created.revision,endDate:"2029-02-28"});
  const raw=readFileSync(file("harbor"),"utf8");
  assert.equal(olderWriterOpens(raw),false);
  assert.equal(run("read",{id:"harbor"}).plan.endDate,"2029-02-28");

  // Files saved before this format change still open.
  const earlier=raw.replace('"version":2','"version":1');
  assert.equal(decodePlan(earlier).plan.endDate,"2029-02-28");
  // A tool that keeps the envelope but loses the finish is caught as well.
  const lost=JSON.parse(raw);
  delete lost.plan.endDate;
  writeFileSync(file("harbor"),JSON.stringify(lost));
  assert.throws(()=>run("read",{id:"harbor"}),/finish date/);
  assert.throws(()=>decodePlan(raw.replace('"version":2','"version":6')),/Unrecognized/);
});

test("a three-month file from an earlier release opens and saves byte for byte",t=>{
  // Written by the December 21 release, before finish dates were configurable.
  const raw='{"version":1,"edition":"spring","plan":{"name":"Spring launch","month":"2026-12","type":"project","objective":"","strategy":"","target":"","team":[],"tasks":[{"id":"a","kind":"work","start":"2026-12-07","end":"2027-02-28","status":"Planned","needs":[],"notes":"","name":"Draft","group":"Plan","assignee":"","lead":""}],"deliverables":[]}}';
  const {run,file}=folder(t);
  writeFileSync(file("spring"),raw);
  const {plan,revision}=run("read",{id:"spring"});
  assert.equal(Object.hasOwn(plan,"endDate"),false);
  assert.deepEqual(bounds(plan),["2026-12-01","2027-02-28"]);
  run("brief",{id:"spring",revision,name:plan.name});
  assert.equal(readFileSync(file("spring"),"utf8"),raw);
});

// Shared CLI and MCP commands, from December 2026 through February 2029.
function harbor(t,endDate="2029-02-28"){
  const {run,file}=folder(t);
  const send=(action,args)=>execute(run,action,{id:"harbor",...args});
  let {revision}=send("create",{name:"Harbor pilot",type:"project",month:"2026-12",endDate});
  const add=(name,start,end,extra={})=>{
    const saved=send("task",{revision,task:{name,start,end,...extra}});
    revision=saved.revision;
    return saved.plan.tasks.at(-1).id;
  };
  const release=add("Build","2026-12-01","2027-09-30");
  const leap=add("Leap day review","2028-02-29","2028-02-29",{kind:"decision",needs:[release]});
  const secret=add("PRIVATE budget","2028-03-01","2028-04-30",{needs:[leap]});
  const accept=add("Accept",endDate,endDate,{kind:"decision",needs:[leap,secret]});
  return {send,file,revision,ids:{release,leap,secret,accept}};
}

test("27 months keep every date, link and ID after saving and reopening",t=>{
  const {send,revision,ids}=harbor(t);
  const {plan}=send("read");
  assert.deepEqual(bounds(plan),["2026-12-01","2029-02-28"]);
  assert.deepEqual(plan.tasks.map(({id,start,end,needs})=>[id,start,end,needs]),[
    [ids.release,"2026-12-01","2027-09-30",[]],[ids.leap,"2028-02-29","2028-02-29",[ids.release]],
    [ids.secret,"2028-03-01","2028-04-30",[ids.leap]],[ids.accept,"2029-02-28","2029-02-28",[ids.leap,ids.secret]]]);
  const copy=decodePlan(encodePlan(plan,"copy")).plan;
  assert.deepEqual(copy,plan);
  const renamed=send("brief",{revision,objective:"Serve six sites"});
  assert.deepEqual(renamed.plan.tasks,plan.tasks);
  assert.equal(renamed.plan.endDate,"2029-02-28");
});

test("dates that would exclude work are refused and leave the file alone",t=>{
  const {send,file,revision}=harbor(t);
  const before=readFileSync(file("harbor"),"utf8");
  for(const change of [{endDate:"2029-02-27"},{endDate:"2027-02-28"},{month:"2027-01"},{endDate:"2026-11-30"},
    {endDate:"2029-02-29"},{endDate:""}])
    assert.throws(()=>send("brief",{revision,...change}),undefined,JSON.stringify(change));
  for(const task of [{start:"2027-02-29"},{start:"2029-03-01"},{start:"2026-11-30"}])
    assert.throws(()=>send("task",{revision,task:{name:"Outside",...task}}),/Keep all task dates between/);
  assert.equal(readFileSync(file("harbor"),"utf8"),before);
  const longer=send("brief",{revision,endDate:"2034-12-31"});
  assert.throws(()=>send("brief",{revision,endDate:"2030-12-31"}),/Read again/);
  assert.equal(send("brief",{revision:longer.revision,endDate:"2029-02-28"}).plan.tasks.length,4);
});

test("a role refuses a finish date instead of ignoring it",t=>{
  const {run}=folder(t);
  const role={id:"desk",name:"Front desk",type:"role",month:"2026-12"};
  assert.throws(()=>run("create",{...role,endDate:"2029-02-28"}),/Operations continue/);
  const {revision}=run("create",role);
  assert.throws(()=>run("brief",{id:"desk",revision,endDate:"2029-02-28"}),/Operations continue/);
  assert.equal(run("read",{id:"desk"}).revision,revision);
});

test("reviewed exports cover the final month and omit unselected work and its links",t=>{
  for(const endDate of ["2029-02-28","2034-12-31"]){
    const {send,ids}=harbor(t,endDate);
    const activities=[ids.release,ids.leap,ids.accept].map(id=>({id,kind:id===ids.release?"work":"decision",
      title:"Reviewed",group:"Plan",team:"Crew"}));
    const html=build({snapshot:encodePlan(send("read").plan,"harbor"),
      profile:{client:"Example",title:"Harbor",period:"Program",updated:"2026-12-23",activities}});
    const data=JSON.parse(html.split('id="schedule-data">')[1].split("</script>")[0]);
    assert.deepEqual([data.first,data.last],["2026-12-01",endDate]);
    assert.equal(data.rows.at(-1).end,endDate);
    assert.deepEqual(data.rows.at(-1).needs,[ids.leap]);
    assert.ok(!html.includes("PRIVATE")&&!html.includes(ids.secret)&&!html.includes("2028-04-30"));
  }
});
