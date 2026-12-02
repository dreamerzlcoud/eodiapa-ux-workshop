import { useRef, useState, type FormEvent } from 'react'
import { Check } from 'lucide-react'
import { saveBooking, type Booking } from '@/lib/storage'
import { formatDate, formatPhone, formatTime } from '@/lib/format'
import { HOSPITAL, type Doctor } from '@/data/hospital'
import ScreenTitle from '@/components/ScreenTitle'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import type { Slot } from '@/App'

type Props = {
  doctor: Doctor
  slot: Slot
  symptom: string
  onDone: (booking: Booking) => void
}

type Errors = Partial<Record<'name' | 'birth' | 'phone' | 'agree', string>>

const VISIT_TYPES = [
  { value: 'first', label: '처음이에요', sub: '초진' },
  { value: 'return', label: '와본 적 있어요', sub: '재진' },
] as const

export default function PatientForm({ doctor, slot, symptom, onDone }: Props) {
  const [name, setName] = useState('')
  const [birth, setBirth] = useState('')
  const [phone, setPhone] = useState('')
  const [visitType, setVisitType] = useState<'first' | 'return'>('first')
  const [memo, setMemo] = useState(symptom)
  const [agree, setAgree] = useState(false)
  const [errors, setErrors] = useState<Errors>({})
  const formRef = useRef<HTMLFormElement>(null)

  const today = new Date().toISOString().slice(0, 10)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const next: Errors = {}
    if (!name.trim()) next.name = '이름을 적어주세요.'
    if (!birth) next.birth = '생년월일을 골라주세요.'
    else if (birth > today) next.birth = '생년월일은 오늘보다 앞선 날짜여야 해요.'
    if (!/^01\d-\d{3,4}-\d{4}$/.test(phone)) next.phone = '휴대폰 번호 11자리를 적어주세요. 예: 010-1234-5678'
    if (!agree) next.agree = '가상 예약을 저장하려면 동의가 필요해요.'
    setErrors(next)

    const first = Object.keys(next)[0]
    if (first) {
      formRef.current?.querySelector<HTMLElement>(`#${first}`)?.focus()
      return
    }

    const booking: Booking = {
      id: crypto.randomUUID(),
      doctorId: doctor.id,
      doctorName: doctor.name,
      department: doctor.department,
      datetime: `${slot.date}T${slot.time}`,
      patient: { name: name.trim(), birth, phone, visitType },
      memo,
      status: 'CONFIRMED',
      createdAt: new Date().toISOString(),
    }
    saveBooking(booking)
    onDone(booking)
  }

  return (
    <form ref={formRef} onSubmit={submit} noValidate>
      <ScreenTitle>진료받을 분의 정보를 알려주세요</ScreenTitle>

      <Card className="mt-6 gap-1 p-4">
        <h2 className="text-sm text-muted-foreground">예약 내용</h2>
        <p className="text-base font-semibold">
          {formatDate(slot.date)} {formatTime(slot.time)}
        </p>
        <p className="text-sm">
          {HOSPITAL.name} {doctor.department} · {doctor.name} 교수
        </p>
      </Card>

      <div className="mt-6 flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <Label htmlFor="memo" className="text-base">
            증상 메모 <span className="text-sm font-normal text-muted-foreground">(선택)</span>
          </Label>
          <p id="memo-hint" className="text-sm text-muted-foreground">
            이 브라우저의 가상 예약에 함께 저장돼요. 여기에서 수정할 수 있어요.
          </p>
          <Textarea
            id="memo"
            value={memo}
            onChange={(e) => setMemo(e.target.value)}
            aria-describedby="memo-hint"
            className="min-h-28 text-base"
          />
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="name" className="text-base">
            이름
          </Label>
          <Input
            id="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoComplete="name"
            aria-invalid={!!errors.name}
            aria-describedby={errors.name ? 'name-error' : undefined}
            className="h-12 text-base"
          />
          {errors.name && (
            <p id="name-error" className="text-sm font-medium text-destructive">
              {errors.name}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="birth" className="text-base">
            생년월일
          </Label>
          <Input
            id="birth"
            type="date"
            max={today}
            value={birth}
            onChange={(e) => setBirth(e.target.value)}
            autoComplete="bday"
            aria-invalid={!!errors.birth}
            aria-describedby={errors.birth ? 'birth-error' : undefined}
            className="h-12 text-base"
          />
          {errors.birth && (
            <p id="birth-error" className="text-sm font-medium text-destructive">
              {errors.birth}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="phone" className="text-base">
            휴대폰 번호
          </Label>
          <p id="phone-hint" className="text-sm text-muted-foreground">
            예약 안내를 받을 번호예요. 숫자만 적으면 돼요.
          </p>
          <Input
            id="phone"
            type="tel"
            inputMode="numeric"
            value={phone}
            onChange={(e) => setPhone(formatPhone(e.target.value))}
            autoComplete="tel-national"
            aria-invalid={!!errors.phone}
            aria-describedby={errors.phone ? 'phone-hint phone-error' : 'phone-hint'}
            className="h-12 text-base"
          />
          {errors.phone && (
            <p id="phone-error" className="text-sm font-medium text-destructive">
              {errors.phone}
            </p>
          )}
        </div>

        <fieldset className="flex flex-col gap-2">
          <legend className="text-base font-medium">{HOSPITAL.name}에 와보신 적이 있나요?</legend>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {VISIT_TYPES.map((v) => {
              const selected = visitType === v.value
              return (
                <Button
                  key={v.value}
                  type="button"
                  variant={selected ? 'default' : 'outline'}
                  aria-pressed={selected}
                  onClick={() => setVisitType(v.value)}
                  className="h-14 flex-col gap-0 text-base"
                >
                  <span className="flex items-center gap-1">
                    {selected && <Check className="size-4" aria-hidden="true" />}
                    {v.label}
                  </span>
                  <span className="text-xs font-normal">{v.sub}</span>
                </Button>
              )
            })}
          </div>
        </fieldset>

        <div className="flex flex-col gap-2">
          <Label htmlFor="agree" className="flex min-h-11 cursor-pointer items-center gap-3 text-base leading-snug">
            <input
              id="agree"
              type="checkbox"
              checked={agree}
              onChange={(e) => setAgree(e.target.checked)}
              aria-invalid={!!errors.agree}
              aria-describedby={errors.agree ? 'agree-hint agree-error' : 'agree-hint'}
              className="size-6 shrink-0 accent-primary"
            />
            가상 예약 정보를 이 브라우저에 저장하는 데 동의해요
          </Label>
          <p id="agree-hint" className="pl-9 text-sm text-muted-foreground">가상 환자 정보로 체험해 주세요.</p>
          {errors.agree && (
            <p id="agree-error" className="text-sm font-medium text-destructive">
              {errors.agree}
            </p>
          )}
        </div>
      </div>

      <Button type="submit" className="mt-8 h-12 w-full text-base">
        예약하기
      </Button>
    </form>
  )
}
