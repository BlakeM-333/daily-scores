"use strict";
// Only exact deployment URLs are eligible. Production additionally requires a published activation date.
const RollConfig=(()=>{
 const DEV="https://jijnvzaxbxotjldxmzvh.supabase.co",PROD="https://bzxojhgtumzpdyrxvbmv.supabase.co";
 function resolve(origin,path,config,day){
  if(origin!=="https://blakem-333.github.io")return null;
  if(path==="/daily-scores-preview/")return {preview:true,url:DEV,key:"sb_publishable_ErY0t_SJ46mB_593Y01HCA_I0s927DU",storageKey:"daily-scores-dev-auth",redirect:origin+path,live:true};
  if(path!=="/daily-scores/"||!config||config.enabled!==true||config.url!==PROD||typeof config.key!=="string"||!/^sb_publishable_[A-Za-z0-9_-]+$/.test(config.key)||typeof config.launch!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(config.launch)||day<config.launch)return null;
  return {preview:false,url:PROD,key:config.key,storageKey:"daily-scores-prod-auth",redirect:origin+path,live:config.live!==false};
 }
 return {resolve};
})();
if(typeof module!=="undefined"&&module.exports)module.exports=RollConfig;
