import { useEffect, useRef, useState } from 'react'
import { ExternalLink, Phone } from 'lucide-react'
import snapshot from '@/data/emergency-facilities.json'
import ScreenTitle from '@/components/ScreenTitle'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

const PAGE_SIZE = 8
const REGIONS = [...new Set(snapshot.facilities.map(({ region }) => region))].sort((a, b) => a.localeCompare(b, 'ko'))
const compact = (text: string) => text.normalize('NFKC').replace(/\s+/g, '').toLowerCase()

export default function EmergencyResources() {
  const [region, setRegion] = useState('경상남도')
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const resultsHeading = useRef<HTMLHeadingElement>(null)
  const moveFocus = useRef(false)
  const term = compact(query)
  const matches = snapshot.facilities.filter((item) => (
    (!region || item.region === region) && compact(`${item.name} ${item.address}`).includes(term)
  ))
  const pages = Math.ceil(matches.length / PAGE_SIZE)
  const visible = matches.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  useEffect(() => {
    if (moveFocus.current) {
      resultsHeading.current?.focus()
      moveFocus.current = false
    }
  }, [page])

  const goToPage = (next: number) => {
    moveFocus.current = true
    setPage(next)
  }

  return (
    <div>
      <ScreenTitle>전국 응급의료기관 찾기</ScreenTitle>
      <p className="mt-3 break-keep text-base text-muted-foreground">
        응급의료기관과 응급의료시설의 주소를 지역이나 기관명으로 찾을 수 있어요.
      </p>
      <Button asChild variant="link" className="mt-1 h-11 gap-2 px-2 text-destructive underline">
        <a href="tel:119"><Phone aria-hidden="true" /> 응급 상황에는 119</a>
      </Button>

      <div className="mt-4 grid gap-4 rounded-lg border p-4">
        <div className="grid gap-2">
          <Label htmlFor="emergency-region" className="text-base">시·도</Label>
          <select
            id="emergency-region"
            value={region}
            onChange={(event) => {
              setRegion(event.target.value)
              setPage(1)
            }}
            className="h-11 w-full rounded-lg border border-input bg-background px-3 text-base focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <option value="">전국</option>
            {REGIONS.map((area) => <option key={area}>{area}</option>)}
          </select>
        </div>
        <div className="grid gap-2">
          <Label htmlFor="emergency-query" className="text-base">기관명·주소</Label>
          <Input
            id="emergency-query"
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              setPage(1)
            }}
            placeholder="예: 창원, 경상국립대학교병원"
            className="h-11 text-base"
          />
        </div>
      </div>

      <p className="mt-4 break-keep text-sm text-muted-foreground">
        운영·가용 병상 정보는 응급의료포털에서 확인해 주세요.
      </p>
      <Button asChild variant="link" className="h-11 gap-2 px-2 underline">
        <a href="https://www.e-gen.or.kr/egen/search_emergency_room.do">
          E-Gen 응급실 찾기 <ExternalLink aria-hidden="true" />
        </a>
      </Button>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-x-2 border-t pt-2">
        <p className="text-sm text-muted-foreground">{snapshot.sourceName}<br />{snapshot.dateLabel}</p>
        <Button asChild variant="link" className="h-11 px-2 underline"><a href={snapshot.sourceUrl}>공개 데이터 출처</a></Button>
      </div>

      <section aria-labelledby="emergency-results" className="mt-4">
        <div className="flex items-baseline justify-between gap-2">
          <h2 id="emergency-results" ref={resultsHeading} tabIndex={-1} className="text-lg font-semibold">검색 결과</h2>
          <p role="status" className="shrink-0 text-sm text-muted-foreground">{matches.length.toLocaleString('ko-KR')}곳</p>
        </div>
        {visible.length > 0 ? (
          <ul className="mt-2 divide-y border-y">
            {visible.map((item) => (
              <li key={item.id} className="py-4">
                <h3 className="break-words text-base font-semibold">{item.name}</h3>
                <Badge variant="secondary" className="mt-1">{item.category}</Badge>
                <p className="mt-2 text-sm text-muted-foreground">{item.address}</p>
              </li>
            ))}
          </ul>
        ) : <p className="mt-3 rounded-lg bg-muted p-4 text-base">검색 결과가 없어요. 지역을 넓히거나 검색어를 바꿔보세요.</p>}
        {pages > 1 && (
          <nav aria-label="검색 결과 페이지" className="mt-4 flex items-center justify-between gap-2">
            <Button variant="outline" disabled={page === 1} onClick={() => goToPage(page - 1)} className="h-11 min-w-16">이전</Button>
            <span className="text-sm text-muted-foreground">{page} / {pages} 페이지</span>
            <Button variant="outline" disabled={page === pages} onClick={() => goToPage(page + 1)} className="h-11 min-w-16">다음</Button>
          </nav>
        )}
      </section>
    </div>
  )
}
