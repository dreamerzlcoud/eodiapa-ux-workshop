import { useEffect, useRef, useState } from 'react'
import { ChevronRight } from 'lucide-react'
import type { Triage } from '@/ai/assistant'
import { DEPARTMENTS, DOCTORS, type Department, type Doctor } from '@/data/hospital'
import ScreenTitle from '@/components/ScreenTitle'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import DepartmentFacilities from '@/screens/DepartmentFacilities'

type Props = {
  triage: Triage
  department: Department | null
  onDepartmentChange: (department: Department) => void
  onSelect: (doctor: Doctor) => void
  onEdit: () => void
  resumeDemo: boolean
}

export default function Result({ triage, department, onDepartmentChange, onSelect, onEdit, resumeDemo }: Props) {
  const [picking, setPicking] = useState(department === null)
  const pickerTitle = useRef<HTMLHeadingElement>(null)
  const changeButton = useRef<HTMLButtonElement>(null)
  const movedFocus = useRef(false)
  const doctors = DOCTORS.filter((d) => d.department === department)
  const byAI = department !== null && department === triage.department

  useEffect(() => {
    if (!movedFocus.current) return
    const target = picking ? pickerTitle.current : changeButton.current
    target?.focus()
  }, [picking])

  return (
    <div>
      <div className={byAI ? 'mt-2' : ''}>
        <ScreenTitle>{department ?? '진료과를 골라주세요'}</ScreenTitle>
      </div>
      {byAI && (
        <div className="mt-3 rounded-lg bg-secondary p-4 text-secondary-foreground">
          <Badge variant="outline" className="border-primary text-secondary-foreground">AI 진료과 추천</Badge>
          <p className="mt-2 text-base">적어주신 내용을 바탕으로 AI가 제안했어요.</p>
        </div>
      )}

      {picking ? (
        <section aria-labelledby="pick-title" className="mt-6">
          <h2 id="pick-title" ref={pickerTitle} tabIndex={-1} className="text-lg font-semibold">
            진료과 선택
          </h2>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {DEPARTMENTS.map((d) => (
              <Button
                key={d}
                variant={d === department ? 'default' : 'outline'}
                aria-pressed={d === department}
                onClick={() => {
                  onDepartmentChange(d)
                  setPicking(false)
                }}
                className="h-12 text-base"
              >
                {d}
              </Button>
            ))}
          </div>
        </section>
      ) : (
        <div className="mt-1 flex flex-wrap gap-x-2">
          <Button
            ref={changeButton}
            variant="link"
            onClick={() => {
              movedFocus.current = true
              setPicking(true)
            }}
            className="h-11 px-2 text-sm"
          >
            다른 진료과 고르기
          </Button>
          <Button variant="link" onClick={onEdit} className="h-11 px-2 text-sm">
            입력 수정
          </Button>
        </div>
      )}

      {department && !picking && (
        <>
          <DepartmentFacilities key={department} department={department} />
          <details open={resumeDemo} className="mt-6 rounded-lg border bg-card">
            <summary className="min-h-11 cursor-pointer rounded-lg px-4 py-3 text-sm font-semibold text-primary focus-visible:outline-2 focus-visible:outline-ring">
              가상 예약 체험
            </summary>
            <section aria-labelledby="doctors-title" className="border-t px-3 pt-3 pb-3">
              <h2 id="doctors-title" className="text-base font-semibold">가상 의료진 선택</h2>
              <p className="mt-1 break-keep text-sm text-muted-foreground">
                가상 한빛대학교병원의 예약 절차를 체험할 수 있어요.
              </p>
              <ul className="mt-3 flex flex-col gap-3">
                {doctors.map((d) => (
                  <li key={d.id}>
                    <button
                      type="button"
                      disabled={!d.available}
                      onClick={() => onSelect(d)}
                      className="flex min-h-20 w-full items-center gap-3 rounded-lg border bg-card p-3 text-left transition-colors hover:bg-secondary focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:bg-muted disabled:hover:bg-muted"
                    >
                      <img src={d.photo} alt="" className="size-12 shrink-0 rounded-full" />
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-2">
                          <span className="text-base font-semibold">{d.name} 교수</span>
                          <Badge variant={d.available ? 'secondary' : 'outline'}>
                            {d.available ? '예약 가능' : '휴진'}
                          </Badge>
                        </span>
                        <span className="mt-1 block text-sm text-muted-foreground">{d.specialty}</span>
                      </span>
                      {d.available && <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          </details>
        </>
      )}
    </div>
  )
}
