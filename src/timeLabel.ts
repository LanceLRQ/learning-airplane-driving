export function timeLabel(tick:number):string {
  const seconds = Math.floor(tick/10)%60
  return Math.floor(tick/600)+':'+String(seconds).padStart(2,'0')+'.'+tick%10
}
