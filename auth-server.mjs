import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'
const entries = [
 ['admin','AdminLV2026!','admin','Admin LokalVerify','0xA11CE00000000000000000000000000000000001'],
 ['produsen','ProdusenLV2026!','produsen','Pak Sutarno','0xB0B0000000000000000000000000000000000002'],
 ['konsumen','KonsumenLV2026!','publik','Konsumen','0xE0E0000000000000000000000000000000000006']
]
const users = entries.map(([username,password,role,name,address])=>{const salt=randomBytes(16);return {username,role,name,address,salt,hash:scryptSync(process.env['LV_PASSWORD_'+username.toUpperCase()]||password,salt,64)}})
const sessions=new Map(), attempts=new Map(), ttl=8*60*60*1000
const view=u=>({username:u.username,role:u.role,name:u.name,address:u.address,mode:'Simulasi',chainId:'lokal'})
export function authMiddleware(req,res,next){
 const path=req.url.split('?')[0]; if(!path.startsWith('/api/auth/'))return next()
 const reply=(status,data)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(data))}
 const token=(req.headers.cookie||'').match(/(?:^|;\s*)lv_session=([a-f0-9]+)/)?.[1];const session=sessions.get(token)
 if(session&&session.expires<Date.now())sessions.delete(token)
 if(path==='/api/auth/session'&&req.method==='GET')return reply(200,{wallet:session&&session.expires>Date.now()?view(session.user):null})
 if(req.method!=='POST')return reply(405,{error:'Metode tidak diizinkan'})
 if(req.headers.origin){try{if(new URL(req.headers.origin).host!==req.headers.host)return reply(403,{error:'Origin tidak diizinkan'})}catch{return reply(403,{error:'Origin tidak valid'})}}
 if(path==='/api/auth/logout'){sessions.delete(token);res.setHeader('Set-Cookie','lv_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0');return reply(200,{ok:true})}
 if(path!=='/api/auth/login')return reply(404,{error:'Tidak ditemukan'})
 const ip=req.socket.remoteAddress;const now=Date.now();let a=attempts.get(ip);if(!a||a.until<now){a={count:0,until:now+60000};attempts.set(ip,a)}if(++a.count>15)return reply(429,{error:'Terlalu banyak percobaan. Coba lagi satu menit.'})
 let raw='';req.on('data',c=>{raw+=c;if(raw.length>4096)req.destroy()});req.on('end',()=>{try{const {username,password,role}=JSON.parse(raw);const u=users.find(x=>x.username===username&&x.role===role);if(!u||typeof password!=='string'||password.length>256||!timingSafeEqual(scryptSync(password,u.salt,64),u.hash))return reply(401,{error:'Username, password, atau jenis akun tidak sesuai.'});sessions.delete(token);const id=randomBytes(32).toString('hex');sessions.set(id,{user:u,expires:Date.now()+ttl});res.setHeader('Set-Cookie',`lv_session=${id}; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800`);return reply(200,{wallet:view(u)})}catch{return reply(400,{error:'Permintaan tidak valid'})}})
}
export const authPlugin=()=>({name:'lokalverify-auth',configureServer(server){server.middlewares.use(authMiddleware)},configurePreviewServer(server){server.middlewares.use(authMiddleware)}})
