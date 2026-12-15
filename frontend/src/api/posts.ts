import request from '@/utils/request'

export interface Tag {
  id: number
  name: string
  slug: string
}

export interface Author {
  id: number
  username: string
  avatar?: string
}

export interface Post {
  id: number
  title: string
  slug: string
  content?: string
  summary?: string
  cover_image?: string
  is_published: boolean
  view_count: number
  author: Author
  tags: Tag[]
  created_at: string
  updated_at: string
}

export type ArticleTag = Pick<Tag, 'name' | 'slug'>

export interface PublicArticle extends Omit<Post, 'author' | 'tags' | 'content'> {
  key: string
  kind: 'post' | 'notion'
  public_url: string
  author: Author | null
  tags: ArticleTag[]
}

export interface PostCreate {
  title: string
  content: string
  summary?: string
  cover_image?: string
  is_published?: boolean
  tag_ids?: number[]
}

export interface PostUpdate extends Partial<PostCreate> {}

export interface PaginatedResponse<T> {
  items: T[]
  total: number
  page: number
  page_size: number
  total_pages: number
}

export function getPosts(params?: { page?: number; page_size?: number; tag?: string }) {
  return request.get<PaginatedResponse<PublicArticle>>('/posts', { params })
}

export function getAdminPosts(params?: { page?: number; page_size?: number }) {
  return request.get<PaginatedResponse<Post>>('/posts/admin/list', { params })
}

export function searchPosts(params: { q: string; page?: number; page_size?: number }) {
  return request.get<PaginatedResponse<PublicArticle>>('/posts/search', {
    params,
    suppressErrorToast: true,
  })
}

export function getPostById(id: number) {
  return request.get<Post>(`/posts/id/${id}`)
}

export function createPost(data: PostCreate) {
  return request.post<Post>('/posts', data)
}

export function updatePost(id: number, data: PostUpdate) {
  return request.put<Post>(`/posts/${id}`, data)
}
