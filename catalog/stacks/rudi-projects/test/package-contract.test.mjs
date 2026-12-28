import test from "node:test";
import assert from "node:assert/strict";
import {cpSync,existsSync,mkdtempSync,readFileSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {spawnSync} from "node:child_process";
import {fileURLToPath} from "node:url";

test("the installed command advertises the exact Projects tool set without a plan folder",t=>{
  const root=fileURLToPath(new URL("../",import.meta.url));
  const read=name=>JSON.parse(readFileSync(new URL("../"+name,import.meta.url),"utf8"));
  assert.ok(existsSync(root+"manifest.json"),"Missing Projects catalog entry");
  const {mcp,provides,version}=read("manifest.json");
  assert.equal(version,read("package.json").version);
  const input=["initialize","tools/list"].map((method,id)=>JSON.stringify({jsonrpc:"2.0",id:id+1,method})).join("\n")+"\n";
  const home=mkdtempSync(join(tmpdir(),"projects-home-"));
  t.after(()=>rmSync(home,{recursive:true,force:true}));
  // RUDI's remote catalog installer fetches source trees and selected root metadata.
  const cwd=join(home,"installed");
  for (const entry of ["manifest.json","package.json","src"]) {
    cpSync(join(root,entry),join(cwd,entry),{recursive:true});
  }
  const result=spawnSync(mcp.command,mcp.args,{cwd,encoding:"utf8",input,env:{PATH:process.env.PATH,HOME:home,USERPROFILE:home}});
  assert.equal(result.status,0,result.stderr);
  const page=spawnSync(process.execPath,["src/package.mjs"],{cwd,encoding:"utf8"});
  assert.equal(page.status,0,page.stderr);
  assert.match(readFileSync(join(cwd,"index.html"),"utf8"),/data:image\/svg\+xml;base64,[A-Za-z0-9+/]{50}/);
  const html=readFileSync(join(cwd,"index.html"),"utf8");
  assert.match(html,/function libraryGroups\(/);
  assert.match(html,/function taskDocumentButton\(/);
  assert.match(html,/Show detailed rows/);
  assert.match(html,/function libraryCard\(/);
  assert.match(html,/function libraryTable\(/);
  assert.match(html,/member\.teamGroup/);
  const portfolio=spawnSync(process.execPath,["--input-type=module","-e",`
    import {localPortfolio} from "./src/portfolio.mjs";
    const open=localPortfolio((_,{id})=>({plan:{name:id,sections:[],tasks:[]}}),["a","b"]);
    open("/portfolio",id=>"/plan/"+id)({headers:{}},{setHeader(){},end:html=>process.stdout.write(html)});
  `],{cwd,encoding:"utf8",maxBuffer:4*1024*1024});
  assert.equal(portfolio.status,0,portfolio.stderr);
  assert.match(portfolio.stdout,/Blocked or waiting/);
  assert.match(portfolio.stdout,/Open source/);
  assert.match(portfolio.stdout,/Pending decision/);
  assert.match(portfolio.stdout,/open same-day handoff/);
  assert.match(portfolio.stdout,/"path":"\/plan\/b"/);
  assert.doesNotMatch(portfolio.stdout,/~PORTFOLIO_DATA~/);
  const [hello,listing]=result.stdout.trim().split("\n").map(row=>JSON.parse(row).result);
  assert.equal(hello.serverInfo.version,version);
  assert.deepEqual(listing.tools.map(tool=>tool.name).sort(),[...provides.tools].sort());
});
