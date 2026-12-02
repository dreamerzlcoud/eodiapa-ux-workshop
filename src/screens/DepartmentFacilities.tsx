import { useRef, useState } from 'react'
import { ExternalLink, Phone } from 'lucide-react'
import type { Department } from '@/data/hospital'
import directory from '@/data/emergency-facilities.json'
import records from '@/data/facility-departments.json'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'

type Details = {
  departments: readonly string[]
  telephone?: string
  circulationSourceUrl?: string
}

const PAGE_SIZE = 3
const detailsById: Partial<Record<string, Details>> = records.byFacilityId
const facilities = directory.facilities.flatMap((facility) => {
  const details = detailsById[facility.id]
  return details ? [{ ...facility, ...details }] : []
}).sort((a, b) => a.name.localeCompare(b.name, 'ko') || a.address.localeCompare(b.address, 'ko'))
const regions = [...new Set(directory.facilities.map(({ region }) => region))].sort((a, b) => a.localeCompare(b, 'ko'))

export default function DepartmentFacilities({ department }: { department: Department }) {
  const [region, setRegion] = useState('경상남도')
  const [page, setPage] = useState(1)
  const resultsHeading = useRef<HTMLHeadingElement>(null)
  const departmentSource = department === '순환기내과' ? 'E-Gen 목록과 병원 공식 안내에서' : 'E-Gen 목록과 심평원 자료에서'
  const matching = facilities.filter((facility) => (
    facility.departments.includes(department) && (!region || facility.region === region)
  ))
  const pages = Math.ceil(matching.length / PAGE_SIZE)
  const displayed = matching.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  const goToPage = (next: number) => {
    setPage(next)
    resultsHeading.current?.focus()
  }

  return (
    <section aria-labelledby="department-facilities" className="mt-4">
      <h2 id="department-facilities" className="text-lg font-semibold">{department} 의료기관 찾기</h2>
      <p className="mt-2 break-keep text-sm text-muted-foreground">
        {departmentSource} 진료과를 확인한 기관을 가나다순으로 보여드려요. 방문 전 진료 시간을 확인해 주세요.
      </p>
      <div className="mt-4 grid grid-cols-[auto_1fr] items-center gap-3">
        <Label htmlFor="department-region">지역</Label>
        <select
          id="department-region"
          value={region}
          onChange={(event) => {
            setRegion(event.target.value)
            setPage(1)
          }}
          className="h-11 min-w-0 rounded-lg border border-input bg-background px-3 text-base focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <option value="">전국</option>
          {regions.map((area) => <option key={area}>{area}</option>)}
        </select>
      </div>

      <div className="mt-4 flex items-baseline justify-between gap-2">
        <h3 ref={resultsHeading} tabIndex={-1} className="text-base font-semibold">검색 결과</h3>
        <p role="status" className="w-fit shrink-0 text-sm text-muted-foreground">{matching.length.toLocaleString('ko-KR')}곳</p>
      </div>
      {displayed.length ? (
        <ul className="mt-2 space-y-2">
          {displayed.map((facility) => (
            <li key={facility.id} className="rounded-lg border px-4 pt-4 pb-2">
              <h4 className="break-words text-base font-semibold">{facility.name}</h4>
              <Badge variant="secondary" className="mt-1">{facility.category}</Badge>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{facility.address}</p>
              <div className="flex flex-wrap gap-x-2">
                {facility.telephone && (
                  <Button asChild variant="link" className="h-11 gap-2 px-2 underline">
                    <a href={`tel:${facility.telephone.replaceAll('-', '')}`}>
                      <Phone aria-hidden="true" /> 대표전화 {facility.telephone}
                    </a>
                  </Button>
                )}
                {department === '순환기내과' && facility.circulationSourceUrl && (
                  <Button asChild variant="link" className="h-11 gap-2 px-2 underline">
                    <a href={facility.circulationSourceUrl}>병원 진료과 안내 <ExternalLink aria-hidden="true" /></a>
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-2 rounded-lg bg-muted px-4 pt-4 pb-2">
          <p className="break-keep text-sm">
            이 지역의 공개 자료에서 해당 진료과가 확인된 기관을 찾지 못했어요. 지역을 바꿔보세요.
          </p>
          <Button asChild variant="link" className="h-11 px-2 underline">
            <a href="https://www.hira.or.kr/ra/hosp/getHealthMap.do">심평원 병원 찾기</a>
          </Button>
        </div>
      )}
      {pages > 1 && (
        <nav aria-label="진료기관 결과 페이지" className="mt-3 flex items-center justify-between gap-2">
          <Button variant="outline" disabled={page === 1} onClick={() => goToPage(page - 1)} className="h-11 min-w-16">이전</Button>
          <span className="text-sm text-muted-foreground">{page} / {pages} 페이지</span>
          <Button variant="outline" disabled={page === pages} onClick={() => goToPage(page + 1)} className="h-11 min-w-16">다음</Button>
        </nav>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-x-2 border-t pt-2 text-sm text-muted-foreground">
        <Button asChild variant="link" className="h-11 px-2 underline">
          <a href={directory.sourceUrl}>E-Gen {directory.dateLabel}</a>
        </Button>
        <Button asChild variant="link" className="h-11 px-2 underline">
          <a href={records.sourceUrl}>심평원 {records.dateLabel}</a>
        </Button>
      </div>
    </section>
  )
}
