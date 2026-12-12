import Env from "./env"

export { cn } from "cn"

export const getImageUrl = (img: string): string => {
  return `${Env.BACKEND_URL}/images/${img}`
}

export const checkDateExpiry = (date: string): boolean => {
  return new Date(date) < new Date()
}
