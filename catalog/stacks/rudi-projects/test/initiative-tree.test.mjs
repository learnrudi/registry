import test from "node:test";
import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {mkdtempSync,mkdirSync,readFileSync,renameSync,rmSync,writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {workspace} from "../src/workspace.mjs";

test("the packaged CLI and MCP use one edition across both layouts",t=>{
  const root=mkdtempSync(join(tmpdir(),"initiative-"));
  t.after(()=>rmSync(root,{recursive:true,force:true}));
  const id="sample",flat=join(root,id+".rudi.json"),folder=join(root,id);
  const legacy=workspace(root,{});
  const {revision}=legacy("create",{id,name:"Sample",type:"project",month:"2027-01"});
  mkdirSync(folder);
  const file=join(folder,"initiative.rudi.json");
  renameSync(flat,file);
  const cli=(command,input,flags=["--direct"])=>spawnSync(process.execPath,
    ["src/projects.mjs",command,"--initiative-tree",...flags,"--dir",root],
    {encoding:"utf8",input:JSON.stringify(input)+"\n"});
  assert.match(cli("list",{},["--registered"]).stderr,/requires --direct/);
  assert.deepEqual(JSON.parse(cli("list",{}).stdout),[{id,name:"Sample",type:"project",revision}]);
  assert.throws(()=>legacy("create",{id,name:"Second",month:"2027-01"}),/Nested/);
  const args={id,revision,name:"Edited"};
  const result=cli("mcp",{jsonrpc:"2.0",id:1,method:"tools/call",
    params:{name:"projects_brief",arguments:args}});
  const saved=JSON.parse(JSON.parse(result.stdout).result.content[0].text);
  assert.notEqual(saved.revision,revision);
  assert.equal(JSON.parse(cli("read",{id}).stdout).revision,saved.revision);
  assert.match(cli("brief",args).stderr,/changed/);
  writeFileSync(flat,readFileSync(file));
  assert.match(cli("read",{id}).stderr,/Duplicate/);
  renameSync(flat,flat+".conflict");
  renameSync(file,flat);
  assert.equal(legacy("read",{id}).plan.name,"Edited");
  assert.equal(legacy("read",{id}).revision,saved.revision);
});
