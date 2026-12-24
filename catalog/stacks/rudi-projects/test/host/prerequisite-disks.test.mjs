import test from "node:test";
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {cpSync,existsSync,lstatSync,mkdirSync,mkdtempSync,rmSync,utimesSync,writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {execute} from "../../src/mcp.mjs";
import {open,pair} from "../projects.mjs";

// Scratch disk images, so nothing here depends on the disks of the computer running the test.
function disks(t,format,count){
  const root=mkdtempSync(join(tmpdir(),"prerequisite-disk-")),mounted=new Set();
  const attach=(image,disk)=>{execFileSync("hdiutil",["attach","-quiet","-nobrowse","-mountpoint",disk,image]);mounted.add(disk)};
  const detach=disk=>{execFileSync("hdiutil",["detach","-quiet","-force",disk]);mounted.delete(disk)};
  t.after(()=>{for(const disk of mounted)detach(disk);rmSync(root,{recursive:true,force:true})});
  const all=Array.from({length:count},(_,n)=>{
    const disk=join(root,"disk"+n),image=join(root,n+".dmg");
    mkdirSync(disk);
    execFileSync("hdiutil",["create","-quiet","-size","16m","-fs",format,"-volname","PLANS",image]);
    attach(image,disk);
    return disk;
  });
  // Put the second disk where the first one was.
  all.swap=()=>{for(const disk of [...all])detach(disk);attach(join(root,"1.dmg"),all[0])};
  return all;
}
const mac={skip:process.platform!=="darwin"};

test("a dated copy on a second disk with the same folder number is not the original",mac,t=>{
  const s=pair(t),[first,second]=disks(t,"APFS",2),old=new Date("2020-01-01");
  utimesSync(s.dir,old,old);utimesSync(s.root,old,old);
  // Both disks are filled in the same order and keep every date, down to their top folders.
  const copy=(from,to)=>execFileSync("cp",["-Rp",from+"/.",to],{stdio:"ignore"});
  copy(s.root,first);
  const plans=disk=>open(join(disk,"plans")),state=disk=>execute(plans(disk).run,"read",{id:"harbor"}).plan.tasks[0].prerequisites[0].state;
  plans(first).link("harbor",s.build,"permit",s.file1);
  copy(first,second);
  assert.equal(lstatSync(join(first,"plans")).ino,lstatSync(join(second,"plans")).ino,"The numbers must match for this to test anything");
  plans(second).change("permit",{id:s.file1,status:"Done"});
  assert.deepEqual([state(first),state(second)],["Waiting","Unavailable"]);
  // Dates on the disk itself say nothing about the plans.
  utimesSync(first,new Date("2019-01-01"),new Date("2019-01-01"));
  assert.equal(state(first),"Waiting");
});

test("a disk swapped at the same place is noticed by a session that keeps running",mac,async t=>{
  const s=pair(t),both=disks(t,"HFS+",2),[first,second]=both;
  const copy=(from,to)=>execFileSync("cp",["-Rp",from+"/.",to],{stdio:"ignore"});
  copy(s.root,first);
  const session=open(join(first,"plans")),state=()=>execute(session.run,"read",{id:"harbor"}).plan.tasks[0].prerequisites[0].state;
  session.link("harbor",s.build,"permit",s.file1);
  copy(first,second);
  open(join(second,"plans")).change("permit",{id:s.file1,status:"Done"});
  // This format keeps whole seconds. Change both top folders inside one of them.
  await new Promise(done=>setTimeout(done,1000-Date.now()%1000+20));
  for(const disk of both)writeFileSync(join(disk,"note.txt"),"Same second");
  assert.equal(state(),"Waiting");
  both.swap();
  let after;
  try{after=state()}catch(error){after=error.message} // A session may also refuse a folder that changed.
  assert.notEqual(after,"Complete");
});

test("a disk that has no ID of its own cannot hold linked projects",mac,t=>{
  const [disk]=disks(t,"ExFAT",1),s=open(disk);
  s.project("harbor");s.project("permit");
  const build=s.task("harbor","Build the dock"),grant=s.task("permit","Permit granted");
  assert.throws(()=>s.link("harbor",build,"permit",grant),/FAT, ExFAT/);
  assert.throws(()=>s.run("confirm-folder",{as:"copy"}),/FAT, ExFAT/);
  assert.equal(existsSync(join(disk,".rudi-workspace.json")),false);
  // An ID file copied in from elsewhere gets the same reason, not advice to confirm the folder.
  const other=pair(t);
  other.link("harbor",other.build,"permit",other.file1);
  cpSync(join(other.dir,".rudi-workspace.json"),join(disk,".rudi-workspace.json"));
  assert.throws(()=>s.link("harbor",build,"permit",grant),/can't be identified/);
});
