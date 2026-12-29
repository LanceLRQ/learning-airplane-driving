export function openCockpit<T>(aircraft:'c172'|'a320'|'737',deck:Promise<T>) {
  return Promise.all([deck,import('./cockpitAssets').then(m=>m.prepareCockpit(aircraft))]).then(([component])=>component)
}
