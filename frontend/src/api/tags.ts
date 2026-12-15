import request from '@/utils/request'
import type { Tag } from './posts'

export type { Tag } from './posts'

export interface TagCreate {
  name: string
}

export function getTags() {
  return request.get<Tag[]>('/tags')
}

export function createTag(data: TagCreate) {
  return request.post<Tag>('/tags', data)
}

export function deleteTag(id: number) {
  return request.delete(`/tags/${id}`)
}
