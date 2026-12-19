import test from "node:test";
import assert from "node:assert/strict";
import {existsSync,readFileSync} from "node:fs";
import {spawnSync} from "node:child_process";
import {fileURLToPath} from "node:url";

test("the installed command advertises the exact Projects tool set without a plan folder",()=>{
  const root=fileURLToPath(new URL("../",import.meta.url));
  const read=name=>JSON.parse(readFileSync(new URL("../"+name,import.meta.url),"utf8"));
  assert.ok(existsSync(root+"manifest.json"),"Missing Projects catalog entry");
  const {mcp,provides,version}=read("manifest.json");
  assert.equal(version,read("package.json").version);
  const input=["initialize","tools/list"].map((method,id)=>JSON.stringify({jsonrpc:"2.0",id:id+1,method})).join("\n")+"\n";
  const result=spawnSync(mcp.command,mcp.args,{cwd:root,encoding:"utf8",input,env:{PATH:process.env.PATH}});
  assert.equal(result.status,0,result.stderr);
  const [hello,listing]=result.stdout.trim().split("\n").map(row=>JSON.parse(row).result);
  assert.equal(hello.serverInfo.version,version);
  assert.deepEqual(listing.tools.map(tool=>tool.name).sort(),[...provides.tools].sort());
});
