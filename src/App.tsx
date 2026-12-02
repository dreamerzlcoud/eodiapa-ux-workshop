import { useState } from 'react'
import type { Triage } from '@/ai/assistant'
import type { Department, Doctor } from '@/data/hospital'
import Header from '@/components/Header'
import Home from '@/screens/Home'
import Result from '@/screens/Result'
import Schedule from '@/screens/Schedule'
import PatientForm from '@/screens/PatientForm'
import Done from '@/screens/Done'
import MyBookings from '@/screens/MyBookings'
import EmergencyResources from '@/screens/EmergencyResources'
import type { Booking } from '@/lib/storage'

export type Step = 'home' | 'result' | 'schedule' | 'form' | 'done' | 'bookings' | 'emergency-resources'

export type Slot = { date: string; time: string }

const PROGRESS: Partial<Record<Step, number>> = { home: 1, result: 2, schedule: 3, form: 4 }

export default function App() {
  const [step, setStep] = useState<Step>('home')
  const [symptom, setSymptom] = useState('')
  const [homeUrgent, setHomeUrgent] = useState(false)
  const [triage, setTriage] = useState<Triage | null>(null)
  const [department, setDepartment] = useState<Department | null>(null)
  const [doctor, setDoctor] = useState<Doctor | null>(null)
  const [slot, setSlot] = useState<Slot | null>(null)
  const [booking, setBooking] = useState<Booking | null>(null)

  const reset = () => {
    setSymptom('')
    setHomeUrgent(false)
    setTriage(null)
    setDepartment(null)
    setDoctor(null)
    setSlot(null)
    setBooking(null)
    setStep('home')
  }

  const back = () => {
    if (step === 'result') setStep('home')
    else if (step === 'schedule') setStep('result')
    else if (step === 'form') setStep('schedule')
    else setStep('home')
  }

  const urgentHelp = step === 'home' && homeUrgent
  const progress = urgentHelp ? undefined : PROGRESS[step]
  const demoLabel = step === 'result' || step === 'emergency-resources' ? '워크숍 데모' : '워크숍 데모 · 가상 예약'

  return (
    <div className="min-h-dvh bg-background">
      <div className="mx-auto flex min-h-dvh max-w-md flex-col">
        {!urgentHelp && (
          <Header
            showBack={step !== 'home' && step !== 'done'}
            onBack={back}
            onLogo={step === 'done' ? reset : () => setStep('home')}
            onBookings={() => setStep('bookings')}
          />
        )}
        <main className="flex-1 px-5 pt-6 pb-10">
          {!urgentHelp && <p className="mb-2 text-sm text-muted-foreground">{demoLabel}</p>}
          {progress && <p className="mb-2 text-sm text-muted-foreground">{progress} / 4 단계</p>}

          {step === 'home' && (
            <Home
              symptom={symptom}
              onSymptomChange={setSymptom}
              onUrgentChange={setHomeUrgent}
              onEmergencyResources={() => setStep('emergency-resources')}
              onResult={(result) => {
                setTriage(result)
                setDepartment(result.department)
                setDoctor(null)
                setSlot(null)
                setStep('result')
              }}
            />
          )}
          {step === 'result' && triage && (
            <Result
              triage={triage}
              department={department}
              resumeDemo={doctor !== null && doctor.department === department}
              onDepartmentChange={setDepartment}
              onEdit={back}
              onSelect={(d) => {
                setDoctor(d)
                setSlot(null)
                setStep('schedule')
              }}
            />
          )}
          {step === 'schedule' && doctor && (
            <Schedule
              doctor={doctor}
              initial={slot}
              onNext={(s) => {
                setSlot(s)
                setStep('form')
              }}
            />
          )}
          {step === 'form' && doctor && slot && (
            <PatientForm
              doctor={doctor}
              slot={slot}
              symptom={symptom}
              onDone={(b) => {
                setBooking(b)
                setStep('done')
              }}
            />
          )}
          {step === 'done' && booking && (
            <Done booking={booking} onHome={reset} onBookings={() => setStep('bookings')} />
          )}
          {step === 'bookings' && <MyBookings onStart={reset} />}
          {step === 'emergency-resources' && <EmergencyResources />}
        </main>
      </div>
    </div>
  )
}
