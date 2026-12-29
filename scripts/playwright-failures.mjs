import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { basename, dirname, join, win32 } from 'node:path'

function location(point) {
  if (point) return `${win32.basename(point.file)}:${point.line}:${point.column}`
}

// 步骤参数、副标题、自定义断言和错误原文可能含输入值、URL 或本机路径。
function trace(steps) {
  return steps.flatMap(step => {
    const nested = trace(step.steps)
    if (!step.location && !step.error) return nested
    const assertion = step.category === 'expect' && /^Expect "(?:poll |soft |not )*to[A-Z]\w*"$/.test(step.title)
    const operation = step.category === 'pw:api' && /^(Navigate|Click|Fill|Press|Check|Uncheck|Select option|Set input files|Wait for selector|Evaluate|Reload|Hover|Focus)$/.test(step.title)
    const action = assertion || operation ? step.title : step.category
    return [{ action, location: location(step.location), durationMs: step.duration, failed: !!step.error }, ...nested]
  })
}

export default class FailureReporter {
  onTestEnd(test, result) {
    if (!['failed', 'timedOut'].includes(result.status) || result.status === test.expectedStatus) return
    const project = test.parent.project()
    const directory = join(project.outputDir, 'failures', test.id)
    mkdirSync(directory, { recursive: true })
    const steps = trace(result.steps)
    const message = win32.basename(test.location.file) === 'graphics-regression.spec.ts' ? result.error?.message ?? '' : ''
    const stage = message.match(/^baseline-failure (home|(?:c172|a320|737)\.(?:cold|warm)|companion\.fullOffline|switch\.(?:start|recovery|c172\.a320|a320\.737|737\.c172))$/m)?.[1]
    const childLocation = stage && message.match(/measure-baseline\.mjs:\d+:\d+/)?.[0]
    if (stage) steps.push({action:stage, location:childLocation, failed:true})
    const screenshots = []
    for (const file of result.attachments) {
      if (stage && file.name === 'baseline-failure' && file.contentType === 'image/png' && file.body) {
        writeFileSync(join(directory, 'test-failed-1.png'), file.body)
        screenshots.push('test-failed-1.png')
      }
      if (file.name !== 'screenshot' || file.contentType !== 'image/png' || !file.path) continue
      if (dirname(dirname(file.path)) !== project.outputDir) continue
      const name = basename(file.path)
      if (!/^test-failed-\d+\.png$/.test(name)) continue
      copyFileSync(file.path, join(directory, name))
      screenshots.push(name)
    }

    const { GITHUB_SHA, CHROME_VERSION } = process.env
    const report = {
      test: /[\\:@=]|(?:^|[^\w])\/(?!a320 |737 )/.test(test.title) ? test.id : test.title,
      source: location(test.location),
      revision: GITHUB_SHA?.match(/^[0-9a-f]{40}$/)?.[0],
      runner: `${process.platform}-${process.arch}`,
      browser: [project.use.channel, CHROME_VERSION?.match(/^\d+(?:\.\d+){3}$/)?.[0]].filter(Boolean).join(' '),
      status: result.status, durationMs: result.duration,
      failure: childLocation ?? location(result.error?.location) ?? steps.findLast(step => step.failed)?.location ?? location(test.location),
      steps, screenshots
    }
    writeFileSync(join(directory, 'steps.json'), JSON.stringify(report, null, 2) + '\n')
  }
}
