import test from "node:test";
import assert from "node:assert/strict";
import {once} from "node:events";
import {page} from "../../src/shell.mjs";
import {serve} from "../../src/serve.mjs";
import {id,fixture} from "../fixture.mjs";

test("loopback checks are scoped, GET only, private and separate from viewers",async t=>{
  const {run}=fixture(t);
  let url;
  const server=serve(run,id,value=>{url=value});
  server.unref();
  t.after(()=>server.close());
  await once(server,"listening");
  const response=await fetch(url+"/task-manager");
  assert.equal(response.headers.get("cache-control"),"no-store");
  const report=await response.json();
  assert.equal(report.id,id);
  assert.doesNotMatch(JSON.stringify(report),/private-marker/);
  assert.equal((await fetch(url+"/task-manager",{method:"POST"})).status,405);
  assert.equal((await fetch(url+"/task-manager?other=1")).status,404);
  assert.equal((await fetch(url+"/other/task-manager")).status,404);
  for(const mode of [{reviewed:{}},{connected:true}]){
    assert.doesNotMatch(page(mode),/function openManager|function taskReport|managerControls/);
  }
});
