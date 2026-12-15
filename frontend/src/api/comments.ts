import request from '@/utils/request'

export interface CommentUser {
  id: number
  username: string
  avatar?: string
}

export interface Comment {
  id: number
  content: string
  post_id: number | null
  notion_document_id?: number | null
  user: CommentUser
  parent_id?: number
  created_at: string
  replies: Comment[]
}

export interface CommentCreate {
  content: string
  post_id?: number
  notion_document_id?: number
  parent_id?: number
}

export function getComments(postId: number) {
  return request.get<Comment[]>(`/comments/post/${postId}`, {
    suppressErrorToast: true,
  })
}

export function getNotionComments(documentId: number) {
  return request.get<Comment[]>(`/comments/notion/${documentId}`, { suppressErrorToast: true })
}

export function createComment(data: CommentCreate) {
  return request.post<Comment>('/comments', data)
}

export function deleteComment(id: number) {
  return request.delete(`/comments/${id}`)
}
