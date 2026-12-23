import { createFileRoute, redirect } from '@tanstack/react-router'

/** 보낸 편지는 내 트리의 세 번째 탭(`/me?tab=sent`)으로 옮겼다. 예전 주소로 와도 그 탭을 연다 (#151) */
export const Route = createFileRoute('/me_/letters')({
  beforeLoad: ({ location }) => {
    const { preview } = location.search as { preview?: unknown }
    throw redirect({
      to: '/me',
      search: { tab: 'sent', preview: typeof preview === 'string' ? preview : undefined },
      replace: true,
    })
  },
})
