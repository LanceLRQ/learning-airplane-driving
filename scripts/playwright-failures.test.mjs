import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import FailureReporter from './playwright-failures.mjs'

test('只留意外失败的步骤和框架截图，不复制参数、堆栈、备份或任意附件', t => {
  const outputDir = mkdtempSync(join(tmpdir(), 'playwright-'))
  t.after(() => rmSync(outputDir, {recursive:true, force:true}))
  const project = () => ({outputDir, use:{channel:'chrome'}})
  const location = {file:join(outputDir, 'example.spec.ts'), line:20, column:5}
  const example = {id:'case', title:'测试样例', parent:{project}, location, expectedStatus:'passed'}
  const reporter = new FailureReporter()
  for (const status of ['passed', 'skipped', 'interrupted']) reporter.onTestEnd(example, {status})
  reporter.onTestEnd({...example, expectedStatus:'failed'}, {status:'failed'})
  assert.equal(existsSync(join(outputDir, 'failures')), false)

  const path = join(outputDir, 'example', 'test-failed-1.png')
  mkdirSync(join(outputDir, 'example'))
  writeFileSync(path, '示例截图')
  const error = {message:'private', stack:outputDir}
  const step = {location, duration:2, steps:[], category:'expect', title:'Expect "toBeVisible"', params:{value:'private'}, subtitle:'private', error}
  const result = {
    status:'failed', error, duration:5,
    steps:[{...step, category:'test.step', title:'private', steps:[step]}],
    attachments:[
      {name:'screenshot', contentType:'image/png', path},
      {name:'screenshot', contentType:'image/png', path:join(outputDir,'example','private.png')},
      {name:'screenshot', contentType:'image/png', path:join(outputDir,'test-failed-2.png')},
      {name:'备份', contentType:'application/json', path:join(outputDir,'private.json')}
    ]
  }
  reporter.onTestEnd(example, result)
  const directory = join(outputDir,'failures','case')
  assert.deepEqual(readdirSync(directory).sort(), ['steps.json','test-failed-1.png'])
  const json = readFileSync(join(directory,'steps.json'), 'utf8')
  assert.equal(json.includes(outputDir), false)
  assert.doesNotMatch(json, /private/)
  const report = JSON.parse(json)
  assert.equal(report.test, example.title)
  assert.equal(report.browser.split(' ')[0], 'chrome')
  assert.equal(report.failure, 'example.spec.ts:20:5')
  assert.equal(report.steps.at(-1).action, 'Expect "toBeVisible"')
  assert.deepEqual(report.screenshots, ['test-failed-1.png'])

  reporter.onTestEnd({...example, title:'测试 /private/example', id:'timeout'}, {
    status:'timedOut', steps:[], attachments:[], error:{location:{...location, file:'C:\\private\\example.spec.ts'}}
  })
  const timeout = readFileSync(join(outputDir,'failures','timeout','steps.json'), 'utf8')
  assert.doesNotMatch(timeout, /private/)
  assert.equal(JSON.parse(timeout).failure, 'example.spec.ts:20:5')
})

test('生产快检只接收已知失败场景，保留子进程截图和脚本行号', t => {
  const outputDir = mkdtempSync(join(tmpdir(), 'playwright-'))
  t.after(() => rmSync(outputDir, {recursive:true, force:true}))
  const project = () => ({outputDir, use:{channel:'chrome'}})
  const location = {file:'graphics-regression.spec.ts', line:91, column:1}
  const example = {title:'生产快检', parent:{project}, location, expectedStatus:'passed'}
  const reporter = new FailureReporter()
  const body = Buffer.from('子进程截图')
  for (const stage of ['home','c172.cold','a320.warm','companion.fullOffline','switch.a320.737','unknown']) {
    const message = 'baseline-failure '+stage+'\n    at operate (file:///private/measure-baseline.mjs:96:10)'
    reporter.onTestEnd({...example, id:stage}, {
      status:'failed', steps:[], error:{message},
      attachments:[{name:'baseline-failure', contentType:'image/png', body}]
    })
    const directory = join(outputDir, 'failures', stage)
    const json = readFileSync(join(directory,'steps.json'), 'utf8')
    assert.doesNotMatch(json, /private|file:/)
    const result = JSON.parse(json)
    if (stage === 'unknown') {
      assert.deepEqual(result.steps, [])
      assert.deepEqual(readdirSync(directory), ['steps.json'])
    } else {
      assert.equal(result.failure, 'measure-baseline.mjs:96:10')
      assert.equal(result.steps.at(-1).action, stage)
      assert.deepEqual(readFileSync(join(directory, 'test-failed-1.png')), body)
    }
  }
})
