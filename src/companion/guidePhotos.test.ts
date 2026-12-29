import { existsSync } from 'node:fs'
import { expect, test } from 'vitest'
import { a320Guide } from './a320Guide'
import { maxGuide } from './maxGuide'
import { guidePhoto } from './guidePhotos'

for(const [model,guide] of [['a320',a320Guide],['737',maxGuide]] as const) {
  test(model+' 外电每一步能看到位置、动作和对应的判读图',()=>{
    const power=guide.find(chapter=>chapter.id==='power')!
    power.steps.forEach(([id],i)=>{
      const photo=guidePhoto(model,'power',i+1,id)!
      expect(photo,id).toBeDefined()
      for(const frame of [photo.area,photo.detail,photo.result]) {
        expect(frame.file.startsWith('air-'+model+'-')).toBe(true)
        expect(existsSync('public/companion/'+frame.file+'.webp'),frame.file).toBe(true)
        const [x,y,w,h]=frame.box
        expect(x>=0 && y>=0 && w>0 && h>0 && x+w<=100 && y+h<=100,frame.file).toBe(true)
        expect(frame.caption).toBeTruthy()
      }
      expect(photo.result.caption).not.toBe(photo.detail.caption)
      expect(guidePhoto(model,'power',i+1,'unknown')).toBeUndefined()
      expect(guidePhoto(model,'power',0,id)).toBeUndefined()
    })
  })
}
test('外电可用与真正接入分别定位到驾驶舱反馈',()=>{
  expect(guidePhoto('a320','power',2,'gpu')?.result.caption).toContain('AVAIL')
  expect(guidePhoto('a320','power',3,'ext-pwr')?.result.caption).toContain('ELEC')
  expect(guidePhoto('737','power',3,'grd-pwr')?.result.caption).toContain('TRANSFER BUS OFF')
  expect(guidePhoto('737','power',4,'transfer-bus')?.result.caption).toContain('PFD')
})
