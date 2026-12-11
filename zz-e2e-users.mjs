import { createClient } from "@supabase/supabase-js";
const URL_="https://xyullxfmqjxkhddzmbcg.supabase.co", KEY="sb_publishable_vFz-NH1LcF7dXKTFfofu1g_dtutuo32";
const mk=()=>createClient(URL_,KEY,{auth:{persistSession:false,autoRefreshToken:false}});
const anon=mk(), A=mk(), B=mk();
const t=()=>performance.now(); const R=[]; const ok=(name,pass,ev)=>{R.push([name,pass?"PASS":"FAIL",ev]);console.log(pass?"PASS":"FAIL",name,"|",ev);};
const ts=Date.now(), pw="Tst-"+ts+"-pw!xQ";
const ea=`e2e-a-${ts}@example.com`, eb=`e2e-b-${ts}@example.com`;
let s=t(); const sa=await A.auth.signUp({email:ea,password:pw}); ok("signup A",!!sa.data.session,`${ea} ${((t()-s)|0)}ms err=${sa.error?.message}`);
const sb2=await B.auth.signUp({email:eb,password:pw}); ok("signup B",!!sb2.data.session,`${eb} err=${sb2.error?.message}`);
const uid=sa.data.user.id, jwtA=sa.data.session.access_token, jwtB=sb2.data.session.access_token;
let adId, takeId, path;
try{
const mkeys=await A.rpc("my_keys"); ok("my_keys free_video_available",mkeys.data?.free_video_available===true||mkeys.data?.[0]?.free_video_available===true,JSON.stringify(mkeys.data)+" "+(mkeys.error?.message??""));
// write-prompts
const brief={product:"Supabase",what:"a Postgres backend with auth and storage",character:"a grumpy raccoon engineer",joke:"he refuses to write a backend himself",language:"English",seconds:5,format:"16:9",noDialogue:true,hasScreen:false};
s=t(); const wp=await A.functions.invoke("write-prompts",{body:brief}); const wpms=(t()-s)|0;
const P=wp.data; const tl=P?.video?.timeline??[];
const allClosed=tl.length>0&&tl.every(b=>/mouth stays closed/.test(b.mouth)&&!b.line);
ok("write-prompts no-dialogue guard",!wp.error&&allClosed,`${wpms}ms title="${P?.title}" beats=${tl.length} mouths=${JSON.stringify(tl.map(b=>b.mouth))} dialogue=${JSON.stringify(P?.dialogue)} avoid=${JSON.stringify(P?.video?.avoid)} err=${wp.error?.message}`);
// insert ad
const ins=await A.from("ads").insert({title:"E2E test ad "+ts,brief,prompts:P??{},caption:P?.caption??null}).select().single();
adId=ins.data?.id; ok("insert ad",!!adId,`id=${adId} err=${ins.error?.message}`);
const png=Uint8Array.from(atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="),c=>c.charCodeAt(0));
path=`${uid}/${adId}/sheet-${Date.now()}.png`;
const up=await A.storage.from("media").upload(path,png,{contentType:"image/png"}); ok("upload PNG",!up.error,`${path} err=${up.error?.message}`);
const as=await A.from("assets").insert({ad_id:adId,kind:"sheet",path,status:"ready"}).select().single(); ok("insert asset",!!as.data,`err=${as.error?.message}`);
const tk=await A.from("assets").insert({ad_id:adId,kind:"take",path,status:"ready"}).select().single(); takeId=tk.data?.id; ok("insert test take (ready, no task)",!!takeId,`err=${tk.error?.message}`);
// visibility
const vis=async()=>{const a=await anon.from("ads").select("id").eq("id",adId); const x=await anon.from("assets").select("id").eq("ad_id",adId); const f=await anon.storage.from("media").createSignedUrl(path,60); return `ad=${a.data?.length} assets=${x.data?.length} sign=${!!f.data?.signedUrl}`;};
const v0=await vis(); ok("anon blind while private",v0==="ad=0 assets=0 sign=false",v0);
const pu=await A.from("ads").update({is_public:true}).eq("id",adId).select(); 
const v1=await vis(); ok("anon sees when public",!pu.error&&v1==="ad=1 assets=2 sign=true",v1);
// B while public: can read but not update
const bu=await B.from("ads").update({title:"pwned"}).eq("id",adId).select(); ok("B can't update A's public ad",!bu.data?.length,`rows=${bu.data?.length} err=${bu.error?.message}`);
await A.from("ads").update({is_public:false}).eq("id",adId);
const v2=await vis(); ok("anon blind after unpublish",v2==="ad=0 assets=0 sign=false",v2);
// keys
const k1=await A.rpc("set_kling_key",{p_api_key:"test-kling-key-0000abcd"}); const k2=await A.rpc("set_elevenlabs_key",{p_api_key:"test-eleven-key-0000wxyz"});
const mk2=await A.rpc("my_keys");
const k3=await A.rpc("delete_kling_key"); const k4=await A.rpc("delete_elevenlabs_key"); const mk3=await A.rpc("my_keys");
ok("key RPCs set/delete",!k1.error&&!k2.error&&!k3.error&&!k4.error,`set=${JSON.stringify(k1.data)}/${JSON.stringify(k2.data)} after-set=${JSON.stringify(mk2.data)} after-del=${JSON.stringify(mk3.data)} errs=${[k1,k2,k3,k4].map(x=>x.error?.message).join(",")}`);
const anonRpc=await anon.rpc("my_keys"); ok("anon can't call my_keys",!!anonRpc.error,anonRpc.error?.code+" "+anonRpc.error?.message);
for(const tb of ["kling_keys","elevenlabs_keys","free_videos"]){const r=await A.from(tb).select("*"); ok(`direct select ${tb} denied`,!!r.error,`${r.error?.code} ${r.error?.message} rows=${r.data?.length}`);}
// B isolation (private)
const b1=await B.from("ads").select("id").eq("id",adId); const b2=await B.from("assets").select("id").eq("ad_id",adId);
const b3=await B.from("ads").update({title:"pwned"}).eq("id",adId).select(); const b4=await B.from("assets").update({path:"x"}).eq("ad_id",adId).select();
const b5=await B.storage.from("media").download(path); const b6=await B.storage.from("media").createSignedUrl(path,60);
const b7=await B.storage.from("media").upload(path,png,{upsert:true,contentType:"image/png"}); const b8=await B.storage.from("media").remove([path]);
const b9=await B.from("ads").delete().eq("id",adId).select();
const chk=await A.from("ads").select("title").eq("id",adId).single(); const chkf=await A.storage.from("media").download(path);
ok("B can't read/update/delete A's data",b1.data?.length===0&&b2.data?.length===0&&!b3.data?.length&&!b4.data?.length&&!b9.data?.length&&chk.data?.title.startsWith("E2E"),`read ad=${b1.data?.length} assets=${b2.data?.length} upd ad=${b3.data?.length} upd asset=${b4.data?.length} del=${b9.data?.length} title-intact=${chk.data?.title}`);
ok("B can't touch A's Storage file",!!b5.error&&!!b6.error&&!!b7.error&&!b8.data?.length&&!!chkf.data,`download=${b5.error?.message??"OK!"} sign=${b6.error?.message??"OK!"} upsert=${b7.error?.message??"OK!"} remove=${b8.data?.length} A-still-has-file=${!!chkf.data}`);
// check-video
const CV=URL_+"/functions/v1/check-video";
const c1=await fetch(CV,{method:"POST",headers:{"Content-Type":"application/json"},body:"{}"}); 
const c2=await fetch(CV,{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+jwtA,apikey:KEY},body:"{}"});
const c3=await fetch(CV,{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+jwtB,apikey:KEY},body:JSON.stringify({take_id:takeId})});
const c4=await fetch(CV,{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+jwtA,apikey:KEY},body:JSON.stringify({take_id:takeId})});
const c5=await fetch(CV+"?take_id="+takeId,{method:"POST"});
ok("check-video no auth → 4xx",c1.status>=400&&c1.status<500,`${c1.status} ${await c1.text()}`);
ok("check-video A no take_id → 4xx",c2.status>=400&&c2.status<500,`${c2.status} ${await c2.text()}`);
ok("check-video B on A's take → 404",c3.status===404,`${c3.status} ${await c3.text()}`);
console.log("INFO A on own take:",c4.status,await c4.text());
console.log("INFO unauth callback ?take_id=A's take:",c5.status,await c5.text());
} finally {
// cleanup
if(path){const r=await A.storage.from("media").remove([path]); console.log("cleanup file removed:",r.data?.length,r.error?.message);}
if(adId){const r=await A.from("ads").delete().eq("id",adId).select(); console.log("cleanup ad deleted:",r.data?.length,r.error?.message);
 const x=await A.from("assets").select("id").eq("ad_id",adId); console.log("cleanup assets left:",x.data?.length);}
}
