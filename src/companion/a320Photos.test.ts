import { existsSync } from 'node:fs'
import { expect, test } from 'vitest'
import { a320Guide } from './a320Guide'
import { guidePhoto } from './guidePhotos'

test('空客 18 段 53 步逐项核对图源、标记范围和步骤归属',()=>{
  expect(a320Guide).toHaveLength(18)
  expect(a320Guide.flatMap(chapter=>chapter.steps)).toHaveLength(53)
  for(const {id:chapter,steps} of a320Guide) {
    const details=new Set<string>()
    for(const [index,[id]] of steps.entries()) {
      const step=index+1
      const photo=guidePhoto('a320',chapter,step,id)!
      expect(photo,chapter+'/'+step).toBeDefined()
      for(const {file,box:[x,y,w,h],caption} of [photo.area,photo.detail,photo.result]) {
        expect(file).toMatch(/^air-a320-/)
        expect(existsSync('public/companion/'+file+'.webp'),file).toBe(true)
        expect(x>=0 && y>=0 && w>0 && h>0 && x+w<=100 && y+h<=100,file).toBe(true)
        expect(caption.trim()).toBeTruthy()
      }
      details.add(photo.detail.file+photo.detail.box.join(','))
      expect(photo.result.caption).not.toBe(photo.detail.caption)
      expect(guidePhoto('a320',chapter,step,'unknown')).toBeUndefined()
      expect(guidePhoto('a320',chapter,0,id)).toBeUndefined()
      expect(guidePhoto('737',chapter,step,id)?.detail.file??'').not.toMatch(/^air-a320-/)
    }
    expect(details.size).toBe(steps.length)
  }
})

test('同名控件按动作区分，启动、短停与离机读回不同状态',()=>{
  for(const [chapter,step,id,result] of [
    ['radio',1,'rmp','radio'],['radio',2,'rmp','tuned'],
    ['code',1,'xpdr','xcode'],['code',2,'xpdr','answer'],
    ['profile',2,'fma','managed'],['profile',3,'fma','hold'],
    ['start',2,'eng-2','first'],['start',3,'eng-1','engines'],
    ['parking',2,'eng-1','idle'],['secure',2,'bat-2','coldpanel']
  ] as const) {
    expect(guidePhoto('a320',chapter,step,id)?.result.file).toBe('air-a320-'+result)
  }
  expect(guidePhoto('a320','start',2,'eng-1')).toBeUndefined()
  expect(guidePhoto('a320','unknown',1,'pfd')).toBeUndefined()
})

for(const [chapter,step,id,area,detail,result] of [
  ['heading',1,'hdg','armedfront','course','armcourse'],
  ['heading',2,'fma','armedfront','armcourse','pfd'],
  ['profile',2,'fma','managedfront','climb','managed'],
  ['profile',3,'fma','capturefront','capture','hold'],
  ['handover',1,'ap','manualfront','manualfcu','pfd']
] as const) {
  test(chapter+'/'+step+' 的周围图、特写和反馈分别匹配操作时刻',()=>{
    const photo=guidePhoto('a320',chapter,step,id)!
    expect([photo.area.file,photo.detail.file,photo.result.file],chapter+'/'+step)
      .toEqual([area,detail,result].map(file=>'air-a320-'+file))
  })
}
