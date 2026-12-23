const {app,BrowserWindow,Menu,session,protocol,dialog}=require('electron')
const path=require('node:path')
const fs=require('node:fs')
const {execFile}=require('node:child_process')
const origin='tokitsuzuri://editor/'
protocol.registerSchemesAsPrivileged([{scheme:'tokitsuzuri',privileges:{standard:true,secure:true,supportFetchAPI:true,stream:true}}])
app.enableSandbox()
app.setName('時綴')
let win=null
function fonts(){
 return new Promise(resolve=>{
  if(process.platform!=='darwin')return resolve([])
  const script="ObjC.import('AppKit'); JSON.stringify(ObjC.deepUnwrap($.NSFontManager.sharedFontManager.availableFontFamilies))"
  execFile('/usr/bin/osascript',['-l','JavaScript','-e',script],{timeout:10000},(err,out)=>{
   try{resolve(JSON.parse(out).filter(n=>typeof n==='string'&&!n.startsWith('.')).sort((a,b)=>a.localeCompare(b,'ja')))}catch{resolve([])}
  })
 })
}
function windowForEditor(){
 if(win){win.show();return}
 win=new BrowserWindow({width:1360,height:870,minWidth:960,minHeight:660,title:'時綴',show:false,
  webPreferences:{sandbox:true,contextIsolation:true,nodeIntegration:false,webSecurity:true,webviewTag:false,devTools:!app.isPackaged}})
 win.webContents.on('will-navigate',(event,url)=>{if(url!==origin)event.preventDefault()})
 win.webContents.setWindowOpenHandler(()=>({action:'deny'}))
 win.once('ready-to-show',()=>win.show())
 win.on('closed',()=>{win=null})
 if(process.argv.includes('--tokitsuzuri-check')){
  setTimeout(()=>app.exit(1),45000)
  win.webContents.once('did-finish-load',async()=>{
   const ok=await win.webContents.executeJavaScript("typeof editSlides==='function' && typeof encodeMovie==='function' && !!document.getElementById('setup')")
   console.log('Editor check',ok);app.exit(ok?0:1)
  })
 }
 win.loadURL(origin).catch(e=>dialog.showErrorBox('時綴',e.message))
}
app.whenReady().then(async()=>{
 const ses=session.defaultSession
 ses.setPermissionRequestHandler((wc,p,done)=>done(false))
 ses.on('will-download',(e,item,wc)=>{
  const file=path.basename(item.getFilename())
  if(!win||wc!==win.webContents||!item.getURL().startsWith('blob:')||!/[.](mp4|tktz)$/i.test(file)){e.preventDefault();return}
  item.setSaveDialogOptions({defaultPath:path.join(app.getPath('downloads'),file),filters:[{name:'時綴',extensions:[file.split('.').pop()]}]})
  item.once('done',(_,state)=>{if(state==='interrupted')dialog.showErrorBox('時綴','保存できませんでした。保存先と空き容量をご確認ください。')})
 })
 const names=await fonts()
 const html=fs.readFileSync(path.join(__dirname,'index.html'),'utf8').replace('/*LOCAL_FONTS*/[]',()=>JSON.stringify(names).replaceAll('<','\\u003c'))
 protocol.handle('tokitsuzuri',request=>request.url===origin?new Response(html,{headers:{
  'Content-Type':'text/html; charset=utf-8',
  'Content-Security-Policy':"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; media-src blob:; connect-src blob:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'"
 }}):new Response('',{status:404}))
 if(process.platform==='darwin'){
  Menu.setApplicationMenu(Menu.buildFromTemplate([{role:'appMenu'},{label:'編集',submenu:['undo','redo','cut','copy','paste','selectAll'].map(role=>({role}))},{role:'windowMenu'}]))
 }else Menu.setApplicationMenu(null)
 windowForEditor()
 app.on('activate',windowForEditor)
})
app.on('window-all-closed',()=>{if(process.platform!=='darwin')app.quit()})
