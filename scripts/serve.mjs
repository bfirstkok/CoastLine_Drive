import {createServer} from 'node:http'
import {createReadStream} from 'node:fs'
import {stat} from 'node:fs/promises'
import {extname,resolve,sep} from 'node:path'
import {fileURLToPath} from 'node:url'

const root=fileURLToPath(new URL('../dist/',import.meta.url)).replace(/[\\/]$/,'')
const port=Number(process.argv[2]||process.env.PORT||4173)
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.glb':'model/gltf-binary','.gltf':'model/gltf+json','.hdr':'application/octet-stream'}
const server=createServer(async(req,res)=>{
  try{
    const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname)
    const file=resolve(root,'.'+(pathname==='/'?'/index.html':pathname))
    if(!file.startsWith(root+sep)||!(await stat(file)).isFile()){res.writeHead(404).end('Not found');return}
    res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream','Cache-Control':'no-store'})
    if(req.method==='HEAD') res.end()
    else createReadStream(file).on('error',()=>res.destroy()).pipe(res)
  }catch{res.writeHead(404).end('Not found')}
})
server.listen(port,'127.0.0.1',()=>console.log('Coastline Drive · http://127.0.0.1:'+port))

