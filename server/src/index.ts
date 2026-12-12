import express, { type Application, type Request, type Response } from "express"
import "dotenv/config"
import path from 'path'
import { fileURLToPath } from "url"
import { createServer } from "http"
import { Server } from "socket.io"
import cors from "cors"
import fileUpload from "express-fileupload"
import Routes from "./routes/index.js"
import { limiter } from "./config/rateLimit.js"
import { setupSocket } from "./socket.js"
import './jobs/index.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const app: Application = express()
const server = createServer(app)
const PORT = process.env.PORT || 7000

const io = new Server(server, {
    cors: {
        origin: process.env.CLIENT_APP_URL
    }
})

setupSocket(io)

app.use(cors({ origin: process.env.CLIENT_APP_URL }))
app.use(express.json())
app.use(express.urlencoded({ extended: false }))
app.use(fileUpload({
    useTempFiles: true,
    tempFileDir: path.join(process.cwd(), "tmp")
}))
app.use(express.static("public"))
app.use("/api", limiter)

app.set("view engine", "ejs")
app.set("views", path.resolve(__dirname, './views'))
app.use(Routes)

app.get("/", (req: Request, res: Response) => {
    return res.json({ message: "Clash server is running" })
})

server.listen(PORT, () => console.log(`Server is running on PORT ${PORT}`))
