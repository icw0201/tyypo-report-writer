import { describe, expect, it } from 'vitest'
import {
  createBodyPayload,
  createTablePayload,
  extractHighlightedText,
  formatLocation,
  formatReadingDate,
  sanitizeRichHtml,
} from './clipboard'
import { EMPTY_REPORT_META } from './reportMeta'

describe('클립보드 데이터', () => {
  it('위험한 태그와 붙여넣은 스타일을 제거한다', () => {
    const safe = sanitizeRichHtml(
      '<script>alert(1)</script><strong>오타</strong><span style="color:red">수정</span>',
    )
    expect(safe).toBe('<strong>오타</strong>수정')
  })

  it('본문에 HTML과 일반 텍스트를 함께 만든다', () => {
    const payload = createBodyPayload('<p>안녕<br><strong>하세요</strong></p>')
    expect(payload.plain).toBe('안녕\n하세요')
    expect(payload.html).toContain('<strong>하세요</strong>')
  })

  it('단일 날짜와 기간을 구분한다', () => {
    expect(
      formatReadingDate({
        ...EMPTY_REPORT_META,
        startDate: '2026/09/01',
        endDate: '2026/09/05',
      }),
    ).toBe('2026/09/01 ~ 2026/09/05')
  })

  it('판본을 복사할 때 HTML과 일반 텍스트에서 플랫폼과 날짜 행을 모두 제외한다', () => {
    const payload = createTablePayload(
      '푸른 밤',
      {
        ...EMPTY_REPORT_META,
        source: 'edition',
        platform: '리디',
        edition: '초판 2쇄',
        startDate: '2026/09/01',
      },
      [],
    )

    expect(payload.plain).toContain('판본\t초판 2쇄\n\nnum')
    expect(payload.html).toContain('>판본</td>')
    expect(payload.html).toContain('>초판 2쇄</td>')
    for (const content of [payload.plain, payload.html]) {
      expect(content).not.toMatch(/열람 플랫폼|리디|열람 일자|다운로드 일자|2026\/09\/01/)
    }
  })

  it('Gmail용 표와 TSV 대체 텍스트를 만든다', () => {
    const payload = createTablePayload(
      '푸른 밤',
      {
        ...EMPTY_REPORT_META,
        platform: '리디',
        edition: '초판 2쇄',
        dateMode: 'direct',
        directDate: '9월 1일',
      },
      [
        {
          id: '1',
          location: '12',
          original: '<strong>됬다</strong>',
          correction: '됐다',
          correctionType: 'spacing',
        },
        {
          id: '2',
          location: '13',
          original: '두번째 원문',
          correction: '두번째 수정',
          correctionType: 'none',
        },
      ],
      'https://example.vercel.app',
    )

    expect(payload.plain).toContain('작품명\t『푸른 밤』')
    expect(payload.plain).toContain('열람 플랫폼\t리디\n열람 일자(다운로드 일자)\t9월 1일')
    expect(payload.html).toContain('>열람 플랫폼</td>')
    expect(payload.html).toContain('>열람 일자(다운로드 일자)</td>')
    expect(payload.html).toContain('>9월 1일</td>')
    expect(payload.plain).not.toMatch(/판본|초판 2쇄/)
    expect(payload.html).not.toMatch(/판본|초판 2쇄/)
    expect(payload.plain).toContain('num\t위치\t본문\t수정')
    expect(payload.plain).toContain('1\t12화\t됬다\t[띄어쓰기] 됐다')
    expect(payload.html).toContain('border-collapse:collapse')
    expect(payload.html).toContain('table-layout:fixed')
    expect(payload.html).toContain('<col width="40" style="width:40px">')
    expect(payload.html).toContain('<col width="140" style="width:140px">')
    expect(payload.html).toContain('<col width="310" style="width:310px">')
    expect(payload.html).toContain('<col width="270" style="width:270px">')
    expect(payload.html).toContain(
      '<td width="40" style="border:1px solid #94a3b8',
    )
    expect(payload.html).toContain('max-width:40px')
    expect(payload.html).toContain('white-space:nowrap')
    expect(payload.html).toContain('<strong>됬다</strong>')
    expect(payload.html).toContain('background-color:#f5f8ff')
    expect(payload.html).toContain(
      'padding:3px 8px;line-height:1.2;color:#64748b',
    )
    expect(payload.html).toContain('font-size:10px;text-align:center')
    expect(payload.html).toContain(
      'href="https://example.vercel.app"',
    )
    expect(payload.plain).toContain(
      '이 표는 오타탈자 제보 작성기(tyypo-report-writer)를 사용해 작성되었습니다.',
    )
    expect(payload.html).not.toContain('class=')
  })

  it('형광펜이 적용된 글자만 추출한다', () => {
    expect(
      extractHighlightedText(
        '앞 <span style="background-color: rgb(220, 232, 255)">한국어</span> 뒤',
      ),
    ).toBe('한국어')
  })

  it('공손한 말은 추천 문구만 복사하고 유형명은 복사하지 않는다', () => {
    const payload = createTablePayload(
      '푸른 밤',
      {
        ...EMPTY_REPORT_META,
        platform: '리디',
        dateMode: 'direct',
        directDate: '2026/09/05',
      },
      [
        {
          id: '1',
          location: '3',
          original: '원문',
          correction: '조심스럽게 추측해보았습니다.',
          correctionType: 'polite',
        },
      ],
    )

    expect(payload.plain).toContain('조심스럽게 추측해보았습니다.')
    expect(payload.plain).not.toContain('[공손한 말]')
    expect(payload.html).not.toContain('[공손한 말]')
  })

  it('빈 위치에는 단위를 남기지 않고 일반 텍스트와 새 단위를 지원한다', () => {
    const row = {
      id: '1',
      location: '',
      original: '',
      correction: '',
      correctionType: 'none' as const,
    }

    expect(formatLocation(row, 'episode')).toBe('')
    expect(formatLocation({ ...row, location: '외전' }, 'custom')).toBe('외전')
    expect(formatLocation({ ...row, location: '12' }, 'page')).toBe('12p')
    expect(formatLocation({ ...row, location: '40' }, 'percent')).toBe('40%')
  })
})
