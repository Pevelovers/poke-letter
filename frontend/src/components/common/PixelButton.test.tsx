import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { PixelButton } from '@/components/common/PixelButton'
import { pixelBorder, pixelFill } from '@/components/common/pixel-border'

describe('PixelButton', () => {
  it('누르면 onClick이 불린다', async () => {
    const onClick = vi.fn()
    render(
      <PixelButton border={pixelBorder.green} onClick={onClick}>
        친구
      </PixelButton>,
    )

    await userEvent.click(screen.getByRole('button', { name: '친구' }))

    expect(onClick).toHaveBeenCalledOnce()
  })

  it('asChild면 링크에 모양만 입힌다', () => {
    render(
      <PixelButton asChild border={pixelBorder.red}>
        <a href="/pokemon">포켓몬</a>
      </PixelButton>,
    )

    expect(screen.getByRole('link', { name: '포켓몬' })).toHaveAttribute('href', '/pokemon')
  })

  it('바탕을 주지 않으면 테두리 색으로 가득 채우고 글자는 편지 보내기와 같은 밝은 색이다', () => {
    const { rerender } = render(<PixelButton border={pixelBorder.red}>포켓몬</PixelButton>)
    const button = () => screen.getByRole('button')
    // jsdom은 #색을 rgb()로 바꿔 돌려준다
    expect(button().style.backgroundImage).toContain('rgb(227, 53, 13)') // #E3350D
    expect(button().style.backgroundImage).not.toContain('rgb(248, 248, 248)')
    expect(button()).toHaveClass('text-primary-foreground')

    rerender(<PixelButton border={pixelBorder.green}>친구</PixelButton>)
    expect(button().style.backgroundImage).toContain('rgb(46, 158, 79)') // #2E9E4F
    expect(button().style.backgroundImage).not.toContain('rgb(248, 248, 248)')
  })

  it('바탕을 주면 테두리 1도트만 남기는 밝은 바탕 버튼이 되고 글자는 어둡다 (뒤로)', () => {
    render(
      <PixelButton border={pixelBorder.dialog} fill={pixelFill}>
        뒤로
      </PixelButton>,
    )

    const button = screen.getByRole('button')
    expect(button.style.backgroundImage).toContain('rgb(248, 248, 248)') // #F8F8F8
    expect(button.style.backgroundImage).toContain('rgb(96, 104, 104)') // #606868 (대화상자 외곽선)
    expect(button).toHaveClass('text-[#484848]')
    expect(button).not.toHaveClass('text-primary-foreground')
  })

  it('유나이트 테두리는 왼쪽 #FB7A24, 오른쪽 #8346E5 반반 그라데이션이다', () => {
    render(<PixelButton border={pixelBorder.unite}>유나이트</PixelButton>)

    const background = screen.getByRole('button').style.backgroundImage
    expect(background).toContain('rgb(251, 122, 36)') // #FB7A24
    expect(background).toContain('rgb(131, 70, 229)') // #8346E5
    expect(background).toContain('to right')
    expect(background).toContain('50%')
  })
})
