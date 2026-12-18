import { authPlugin } from './auth-server.mjs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
const proxy = { '/api/chat': 'http://127.0.0.1:8787' }
export default defineConfig({ plugins: [react(), authPlugin()], server: { host: "127.0.0.1", proxy }, preview: { proxy } })
