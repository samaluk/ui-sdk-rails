import { createServer } from "node:http"
import { createReadStream } from "node:fs"
import { stat } from "node:fs/promises"
import { extname, resolve, sep } from "node:path"

const output = resolve(process.env.SITE_OUT_DIR ?? ".build/site")
const requested = new URL(process.env.SITE_URL ?? "https://samaluk.github.io/ui-sdk-rails/")
const mount = `${requested.pathname.replace(/\/$/, "")}/`
const port = Number(process.env.SITE_PORT ?? 5360)
const types = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".md": "text/plain; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".woff2": "font/woff2",
  ".xml": "application/xml; charset=utf-8",
}

createServer(async (request, response) => {
  try {
    const { pathname } = new URL(request.url, "http://localhost")
    if (pathname === "/" && mount !== "/") {
      response.writeHead(302, { Location: mount }).end()
      return
    }
    if (!pathname.startsWith(mount)) throw new Error("Outside site mount")
    const relative = decodeURIComponent(pathname.slice(mount.length))
    const file = resolve(output, relative, ...(pathname.endsWith("/") ? ["index.html"] : []))
    if (!file.startsWith(`${output}${sep}`) || !(await stat(file)).isFile())
      throw new Error("Missing site file")
    response.writeHead(200, { "Content-Type": types[extname(file)] ?? "application/octet-stream" })
    if (request.method === "HEAD") response.end()
    else createReadStream(file).pipe(response)
  } catch {
    response.writeHead(404, { "Content-Type": "text/html; charset=utf-8" })
    const fallback = createReadStream(resolve(output, "404.html"))
    fallback.on("error", () => response.end("Page not found"))
    fallback.pipe(response)
  }
}).listen(port, "127.0.0.1", () => {
  process.stdout.write(`Docs preview: http://127.0.0.1:${port}${mount}\n`)
})
