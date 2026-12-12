export type ClashFormType = {
  title?: string
  description?: string
}

export type ClashFormErrorType = {
  title?: string
  description?: string
  image?: string
  expire_at?: string
}

export type ClashItemType = {
  id: number
  image: string
  count: number
}

export type ClashCommentType = {
  id?: number
  comment: string
  created_at: string
}

export type ClashType = {
  id: number
  user_id: number
  title: string
  description?: string | null
  image: string
  created_at: string
  expire_at: string
  ClashItem?: Array<ClashItemType>
  ClashComments?: Array<ClashCommentType>
}
