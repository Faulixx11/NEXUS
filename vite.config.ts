import {defineConfig} from "vite"
// The root redirect belongs to GitHub Pages only. Keep the local CSP strict.
export default defineConfig({plugins:[{name:"local-entry",transformIndexHtml(html){return html.replace(/<script>\s*if \(location\.hostname[\s\S]*?<\/script>/,"")}}]})
