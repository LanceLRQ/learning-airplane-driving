import { existsSync } from 'node:fs'
import { expect, test } from 'vitest'
import { guidePhoto } from './guidePhotos'
import { maxGuide } from './maxGuide'

test('737 的 20 段 55 步逐一配图，标记在画内且同段操作不混用特写',()=>{
  expect(maxGuide).toHaveLength(20)
  expect(maxGuide.flatMap(chapter=>chapter.steps)).toHaveLength(55)
  for(const {id:chapter,steps} of maxGuide) {
    const details=new Set<string>()
    for(const [index,[id]] of steps.entries()) {
      const step=index+1
      const photo=guidePhoto('737',chapter,step,id)!
      expect(photo,chapter+'/'+step).toBeDefined()
      for(const {file,box:[x,y,w,h],caption} of [photo.area,photo.detail,photo.result]) {
        expect(file).toMatch(/^air-737-/)
        expect(existsSync('public/companion/'+file+'.webp'),file).toBe(true)
        expect(x>=0 && y>=0 && w>0 && h>0 && x+w<=100 && y+h<=100,file).toBe(true)
        expect(caption.trim()).toBeTruthy()
      }
      details.add(photo.detail.file+photo.detail.box.join(','))
      expect(photo.result.caption).not.toBe(photo.detail.caption)
      expect(guidePhoto('737',chapter,step,'unknown')).toBeUndefined()
      expect(guidePhoto('737',chapter,0,id)).toBeUndefined()
      expect(guidePhoto('a320',chapter,step,id)?.detail.file??'').not.toMatch(/^air-737-/)
    }
    expect(details.size).toBe(steps.length)
  }
})

test('737 按章节与步骤区分重复控件、单侧失气、预转、双发、停转与模式',()=>{
  for(const [chapter,step,id,result] of [
    ['air',2,'isolation','pressure'],['recover',1,'duct','leftair'],['recover',2,'isolation','rightair'],
    ['start',2,'engine-start','spool'],['start',3,'start-levers','first'],['start',4,'engine','engine'],
    ['turn',3,'start-levers','stopped'],['secure',2,'bat','alloff'],
    ['plan',3,'scratchpad','temp'],['plan',4,'erase','legs'],['plan',5,'exec','route'],
    ['code',1,'xpdr','code'],['code',2,'xpdr','unit'],['manual',2,'cmd','cmd'],
    ['nav',1,'lnav','armed'],['nav',2,'heading','nav'],['vertical',3,'alt-hld','hold'],
    ['ap',2,'disconnect-lights','apclear'],['at',2,'disconnect-lights','apclear'],['bar',2,'cmd','restored']
  ] as const) {
    expect(guidePhoto('737',chapter,step,id)?.result.file).toBe('air-737-'+result)
  }
  const ap=guidePhoto('737','ap',2,'disconnect-lights')!
  const at=guidePhoto('737','at',2,'disconnect-lights')!
  expect(ap.result.box[0]).toBeLessThan(at.result.box[0])
  expect(guidePhoto('737','start',2,'start-levers')).toBeUndefined()
  expect(guidePhoto('737','unknown',1,'bat')).toBeUndefined()
})

test('737 周围图保留本题时刻，接通、预位和断开前能看清原模式',()=>{
  for(const [chapter,step,id,file] of [
    ['manual',2,'cmd','manualmcp'],['nav',2,'heading','armlnav'],
    ['vertical',2,'vs','climbset'],['speed',2,'speed','speedmcp'],
    ['ap',1,'ap-disc','restored'],['at',1,'at-disc','restored']
  ] as const) {
    expect(guidePhoto('737',chapter,step,id)?.area.file,chapter).toBe('air-737-'+file)
  }
})
