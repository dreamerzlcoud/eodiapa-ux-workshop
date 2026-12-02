import { useEffect, useRef, useState } from 'react'
import { LoaderCircle, Phone, Sparkles, TriangleAlert } from 'lucide-react'
import { matchesWorkshopUrgentExample, recommendDepartment, tidyMemo, type Triage } from '@/ai/assistant'
import ScreenTitle from '@/components/ScreenTitle'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

const EXAMPLES = [
  '목이 아프고 기침이 나요',
  '배가 아프고 설사를 해요',
  '무릎이 시큰거려요',
  '피부가 가렵고 두드러기가 났어요',
  '눈이 충혈되고 침침해요',
]

type Props = {
  symptom: string
  onSymptomChange: (text: string) => void
  onResult: (result: Triage) => void
  onUrgentChange: (urgent: boolean) => void
  onEmergencyResources: () => void
}

export default function Home({ symptom, onSymptomChange, onResult, onUrgentChange, onEmergencyResources }: Props) {
  const [status, setStatus] = useState<'idle' | 'empty' | 'loading' | 'tidying' | 'failed' | 'insufficient' | 'urgent'>('idle')
  const [tidyStatus, setTidyStatus] = useState<'idle' | 'done' | 'failed'>('idle')
  const input = useRef<HTMLTextAreaElement>(null)
  const restoreInputFocus = useRef(Boolean(symptom))
  const pending = useRef<symbol | null>(null)
  const loading = status === 'loading'
  const tidying = status === 'tidying'
  const busy = loading || tidying

  useEffect(() => () => {
    pending.current = null
  }, [])
  useEffect(() => {
    if (!restoreInputFocus.current || status === 'urgent') return
    const frame = requestAnimationFrame(() => {
      input.current?.focus()
      restoreInputFocus.current = false
    })
    return () => cancelAnimationFrame(frame)
  }, [status])

  const showUrgentHelp = () => {
    pending.current = null
    setStatus('urgent')
    onUrgentChange(true)
  }

  const requestAI = async (action: 'recommend' | 'tidy') => {
    if (!symptom.trim()) {
      setStatus('empty')
      input.current?.focus()
      return
    }
    if (matchesWorkshopUrgentExample(symptom)) {
      showUrgentHelp()
      return
    }
    if (pending.current) return

    const request = Symbol()
    pending.current = request
    setTidyStatus('idle')
    setStatus(action === 'tidy' ? 'tidying' : 'loading')
    try {
      if (action === 'tidy') {
        const result = await tidyMemo(symptom)
        if (pending.current !== request) return
        onSymptomChange(result.text)
        setTidyStatus('done')
        setStatus('idle')
        return
      }

      const result = await recommendDepartment(symptom)
      if (pending.current !== request) return
      if (result.nextStep === 'department') onResult(result)
      else if (result.nextStep === 'offer_urgent_help') showUrgentHelp()
      else setStatus('insufficient')
    } catch {
      if (pending.current !== request) return
      if (action === 'tidy') setTidyStatus('failed')
      setStatus(action === 'tidy' ? 'idle' : 'failed')
    } finally {
      if (pending.current === request) pending.current = null
    }
  }

  if (status === 'urgent') {
    return (
      <div className="pt-4">
        <ScreenTitle>지금 도움을 받아주세요</ScreenTitle>
        <Alert role="group" className="mt-4 gap-2 border-warning p-4 text-warning">
          <TriangleAlert className="size-5" aria-hidden="true" />
          <AlertDescription className="break-keep text-base text-foreground">
            지금도 증상이 있다면 예약을 기다리지 말고 119에 전화해 안내를 받아주세요.
          </AlertDescription>
        </Alert>
        <Button asChild variant="destructive" className="mt-6 h-12 w-full gap-2 bg-destructive text-base text-primary-foreground hover:bg-destructive/90 focus-visible:border-ring focus-visible:ring-ring/50">
          <a href="tel:119">
            <Phone className="size-5" aria-hidden="true" />
            119에 전화
          </a>
        </Button>
        <Button
          type="button"
          variant="ghost"
          className="mt-2 h-11 w-full"
          onClick={() => {
            restoreInputFocus.current = true
            setTidyStatus('idle')
            setStatus('idle')
            onUrgentChange(false)
          }}
        >
          입력 수정
        </Button>
      </div>
    )
  }

  return (
    <form onSubmit={(event) => {
      event.preventDefault()
      void requestAI('recommend')
    }} noValidate>
      <ScreenTitle>어디가 불편하세요?</ScreenTitle>
      <p className="mt-3 break-keep text-base text-muted-foreground">
        AI가 진료과 선택을 도와요. 증상의 원인이나 응급 여부는 이 앱에서 확인할 수 없어요.
      </p>
      <Button asChild variant="link" className="mt-1 h-11 gap-2 px-2 text-destructive underline">
        <a href="tel:119">
          <Phone aria-hidden="true" />
          응급 상황에는 119
        </a>
      </Button>

      <div className="mt-4 flex flex-col gap-2">
        <div className="flex items-end justify-between gap-2">
          <Label htmlFor="symptom" className="text-base">
            증상
          </Label>
          <Button
            type="button"
            variant="outline"
            disabled={busy || !symptom.trim()}
            onClick={() => void requestAI('tidy')}
            className="h-11 gap-1 px-3 text-sm"
          >
            {tidying ? (
              <LoaderCircle className="size-4 motion-safe:animate-spin" aria-hidden="true" />
            ) : (
              <Sparkles className="size-4" aria-hidden="true" />
            )}
            {tidying ? '다듬는 중' : 'AI로 다듬기'}
          </Button>
        </div>
        <p id="symptom-hint" className="text-sm text-muted-foreground">
          가상 증상으로 체험해 주세요. 언제부터 어디가 불편한지 적을 수 있어요.
        </p>
        <Textarea
          id="symptom"
          ref={input}
          value={symptom}
          onChange={(e) => {
            onSymptomChange(e.target.value)
            setStatus('idle')
            setTidyStatus('idle')
          }}
          aria-describedby={status === 'empty' ? 'symptom-hint symptom-error' : 'symptom-hint'}
          aria-invalid={status === 'empty'}
          readOnly={busy}
          className="min-h-32 text-base"
        />
        <p role="status" className={tidyStatus === 'failed' ? 'text-sm font-medium text-destructive' : 'text-sm text-muted-foreground'}>
          {tidyStatus === 'done' && '글을 다듬었어요.'}
          {tidyStatus === 'failed' && '글을 다듬지 못했어요. 적어주신 내용은 그대로예요. 다시 시도해 주세요.'}
        </p>
        {status === 'empty' && (
          <p id="symptom-error" role="alert" className="text-sm font-medium text-destructive">
            증상을 한 줄 이상 적어주세요.
          </p>
        )}
      </div>

      {status === 'failed' && (
        <Alert className="mt-4 border-destructive px-4 py-3">
          <TriangleAlert className="size-4 text-destructive!" aria-hidden="true" />
          <AlertTitle className="text-destructive">AI 추천을 불러오지 못했어요.</AlertTitle>
          <AlertDescription>입력한 내용은 그대로예요.</AlertDescription>
        </Alert>
      )}
      {status === 'insufficient' && (
        <Alert role="status" className="mt-4 px-4 py-3">
          <AlertTitle>적어주신 내용만으로 진료과를 추천하기 어려워요.</AlertTitle>
          <AlertDescription>증상이 언제부터 있었는지, 어디가 불편한지 더 적을 수 있어요.</AlertDescription>
        </Alert>
      )}

      <div className="mt-4">
        <p className="text-sm text-muted-foreground">이렇게 적어볼 수 있어요</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {EXAMPLES.map((q) => (
            <Button
              key={q}
              type="button"
              variant="secondary"
              disabled={busy}
              onClick={() => {
                onSymptomChange(q)
                setStatus('idle')
                setTidyStatus('idle')
              }}
              className="h-11 rounded-full px-4 text-sm"
            >
              {q}
            </Button>
          ))}
        </div>
      </div>

      <Button type="submit" aria-disabled={busy} className="mt-6 h-12 w-full text-base aria-disabled:cursor-wait">
        {loading && <LoaderCircle className="size-5 motion-safe:animate-spin" aria-hidden="true" />}
        {loading ? '진료과를 찾는 중…' : status === 'failed' ? '다시 시도하기' : '진료과 추천받기'}
      </Button>
      <p role="status" className="sr-only">
        {loading ? '진료과를 찾는 중…' : tidying ? '증상을 다듬는 중…' : ''}
      </p>
      {(status === 'failed' || status === 'insufficient') && (
        <Button type="button" variant="ghost" onClick={() => input.current?.focus()} className="mt-2 h-11 w-full">
          입력 수정
        </Button>
      )}
      <Button type="button" variant="link" onClick={onEmergencyResources} className="mt-4 h-11 px-2 underline">
        전국 응급의료기관 찾기
      </Button>
    </form>
  )
}
