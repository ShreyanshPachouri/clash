import { CLASH_URL } from "@/lib/apiEndPoints"
import type { ClashType } from "@/types"

export async function fetchClashs(token: string): Promise<Array<ClashType>> {
  const res = await fetch(CLASH_URL, {
    headers: {
      Authorization: token,
    },
    cache: "no-store",
  })

  if (!res.ok) {
    // Activates the closest error.tsx boundary
    throw new Error("Failed to fetch clashes")
  }

  const response = await res.json()
  return response?.data ?? []
}

export async function fetchClash(id: number | string): Promise<ClashType | null> {
  const res = await fetch(`${CLASH_URL}/${id}`, {
    cache: "no-store",
  })

  if (!res.ok) {
    throw new Error("Failed to fetch clash")
  }

  const response = await res.json()
  return response?.data ?? null
}
