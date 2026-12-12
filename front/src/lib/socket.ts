import { io, type Socket } from "socket.io-client"
import Env from "./env"

let socket: Socket | null = null

// Created lazily so the connection only ever opens in the browser
export const getSocket = (): Socket => {
  if (!socket) {
    socket = io(Env.BACKEND_URL)
  }

  return socket
}
