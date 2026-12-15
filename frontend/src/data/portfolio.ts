import { stageIdentity } from './stage'

export interface Profile {
  name: string
  monogram: string
  role: string
  intro: string
  location: string
  availability: string
  principles: Array<{ title: string; body: string }>
}

export const profile: Profile = {
  name: stageIdentity.alias,
  monogram: 'G/',
  role: stageIdentity.role,
  intro: '我是陈果，GUOER。做音乐，也用影像记录生活。这里放着我的声音、画面，以及创作过程中留下的笔记。',
  location: 'Shanghai, CN',
  availability: 'Music & moving images',
  principles: [
    {
      title: '从声音开始',
      body: '旋律、节奏和音色，是这里最先展开的表达。',
    },
    {
      title: '把画面留下来',
      body: '用影像保存生活的片段，让声音有时也能被看见。',
    },
    {
      title: '给想法一个形状',
      body: '代码、交互与文字，也是把创作呈现出来的方式。',
    },
  ],
}

export interface NavigationItem {
  label: string
  caption: string
  to: string
  priority: 'primary' | 'secondary'
}

export const navigation: NavigationItem[] = [
  { label: '音乐', caption: 'Music', to: '/works?type=music', priority: 'primary' },
  { label: '影像', caption: 'Films', to: '/works?type=film', priority: 'primary' },
  { label: '关于', caption: 'About', to: '/about', priority: 'primary' },
  { label: '档案', caption: 'Archive', to: '/writing', priority: 'secondary' },
  { label: '代码', caption: 'Code', to: '/works?type=code', priority: 'secondary' },
  { label: '临时传输', caption: 'Transfer', to: '/transfer', priority: 'secondary' },
]
