import { DEPARTMENTS, type Department } from '@/data/hospital'
import { AIError, askAI, parseJson } from './client'
import { MEMO_PROMPT, TRIAGE_PROMPT } from './prompts'

/** 예약 화면에 전달할 수 있는 검증된 진료과 제안 */
export type Triage = {
  nextStep: 'department'
  department: Department
}

type TriageOutcome = Triage | { nextStep: 'offer_urgent_help' | 'insufficient_context'; department: null }

/** AI가 메모 다듬기에서 돌려주는 값. 지시문에 항목을 추가하면 여기에도 추가하세요. */
export type MemoResult = {
  text: string
}

export function matchesWorkshopUrgentExample(symptom: string): boolean {
  // Match whole present-tense statements so quoted, negated, and past forms stay out of this demo path.
  const text = symptom.normalize('NFKC')
    .replace(/[\s,]+/g, '')
    .replace(/^(?:지금(?:도)?|현재)/, '')
    .replace(/[.!。]+$/, '')

  return /^가슴이?답답(?:하고|(?:해요|합니다)[.!。]*)(?:숨이?차요|숨이?찹니다|숨쉬기가?힘들어요)$/.test(text)
    || /^(?:숨이?차고|숨쉬기가?힘들고)가슴이?답답(?:해요|합니다)$/.test(text)
}

export async function recommendDepartment(symptom: string): Promise<TriageOutcome> {
  const answer = await askAI(TRIAGE_PROMPT, symptom)
  const data: unknown = JSON.parse(answer)
  if (data && typeof data === 'object' && 'nextStep' in data && 'department' in data) {
    const { nextStep, department } = data
    if (nextStep === 'department') {
      const allowedDepartment = DEPARTMENTS.find((option) => option === department)
      if (allowedDepartment) return { nextStep, department: allowedDepartment }
    } else if ((nextStep === 'offer_urgent_help' || nextStep === 'insufficient_context') && department === null) {
      return { nextStep, department }
    }
  }
  throw new AIError('INVALID_TRIAGE')
}

export async function tidyMemo(memo: string): Promise<MemoResult> {
  const answer = await askAI(MEMO_PROMPT, memo)
  const data = parseJson<Record<string, unknown>>(answer) ?? {}
  const text = typeof data.text === 'string' && data.text.trim() ? data.text : memo
  return { ...data, text }
}
