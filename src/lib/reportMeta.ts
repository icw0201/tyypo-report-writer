import type { ReportMeta } from '../types'

export const SOURCE_LABELS = {
  platform: '열람 플랫폼',
  edition: '판본',
}

export const READING_DATE_LABEL = '열람 일자(다운로드 일자)'

export const EMPTY_REPORT_META: ReportMeta = {
  source: 'platform',
  platform: '',
  edition: '',
  locationUnit: 'episode',
  dateMode: 'calendar',
  startDate: '',
  endDate: '',
  directDate: '',
}
