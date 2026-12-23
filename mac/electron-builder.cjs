const {appId,version}=require('./package.json')
module.exports={
 appId:process.env.TOKITSUZURI_APP_ID||'local.tokitsuzuri.preview',
 productName:'時綴',
 asar:true,
 directories:{output:'dist',buildResources:'build'},
 files:['app/**/*','package.json','MP4-Muxer-LICENSE.txt'],
 mac:{
  target:['dir'],category:'public.app-category.video',
  icon:'build/icon.icns',hardenedRuntime:true,notarize:false,
  entitlements:'build/permissions.plist',entitlementsInherit:'build/permissions.plist',
  ...(process.env.TOKITSUZURI_SIGN==='yes'?{}:{identity:'-'})
 },
 forceCodeSigning:process.env.TOKITSUZURI_SIGN==='yes'
}
