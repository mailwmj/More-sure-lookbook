import {readFileSync} from 'node:fs'
import {createStudio} from './server.mjs'

const {SITE_ORIGIN,DATA_DIR,ACCOUNT_FILE,PORT} = process.env
const port = Number(PORT)
if (!Number.isInteger(port) || port<1 || port>65535) throw new Error('Invalid PORT')
const account = JSON.parse(readFileSync(ACCOUNT_FILE,'utf8'))
const server = createStudio({origin:SITE_ORIGIN,account,directory:DATA_DIR})
server.listen(port,'127.0.0.1')
process.once('SIGTERM',()=>server.close())
process.once('SIGINT',()=>server.close())
