import { expect, test } from 'vitest'
import { gameChecks } from './GameCheck'
import { segments } from './course'
import { workshopCards } from './workshopCards'
import { a320Guide } from './a320Guide'
import { maxGuide } from './maxGuide'

test('六组对照只挂在九个现有段落，区分两架客机的同名章节',()=>{
  const chapters={
    c172:[...segments.map((_,i)=>String(i+1)),...workshopCards.flatMap(c=>c.segments.map(s=>s.target))],
    a320:a320Guide.map(s=>s.id),'737':maxGuide.map(s=>s.id)
  }
  const targets=gameChecks.flatMap(check=>check.chapters.map(id=>{
    expect(chapters[check.aircraft]).toContain(id)
    return check.aircraft+'/'+id
  }))
  expect(gameChecks).toHaveLength(6)
  expect(targets.sort()).toEqual([
    '737/power','737/radio','a320/apu','a320/power','a320/start',
    'c172/3','c172/4','c172/workshop/mfd-a','c172/workshop/mfd-b'
  ])
})

test('每组留存手册版本和页码，原文链接指向对应页',()=>{
  for(const check of gameChecks) {
    expect(check.sources.some(([,url])=>url.includes('.pdf#page='))).toBe(true)
    for(const [label,url] of check.sources) {
      expect(new URL(url).protocol).toBe('https:')
      if(url.includes('.pdf#page=')) {
        expect(label).toMatch(/修订 2|Rev. A|1\.0\.4|7a/)
        expect(label).toContain('PDF '+url.split('#page=')[1])
      }
    }
  }
})
