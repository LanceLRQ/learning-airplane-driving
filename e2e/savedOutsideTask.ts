import type { Page } from '@playwright/test'

// 切换带练可更新当前机型书签，其他所有存档都要逐键保持原值。
export function savedOutsideTask(page:Page,aircraft:'c172'|'a320'|'737') {
  return page.evaluate(key=>Object.fromEntries(Object.entries(localStorage).filter(([k])=>k!==key)),
    'learning-airplane-driving:task:v1:'+aircraft)
}
