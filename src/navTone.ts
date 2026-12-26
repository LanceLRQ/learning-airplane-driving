// 只合成两组课堂台标。字幕里的每个点、划与字母间隔也是音频的节拍表。
export const morse={LAB:'·−··  ·−  −···',EDU:'·  −··  ··−'}

export function identAudio(station:keyof typeof morse) {
  const pulses=morse[station].split('  ').map(letter=>
    [...letter].map(mark=>mark==='·'?'1':'111').join('0')).join('000')
  const rate=12000, unit=rate/10
  // 单声道、16 位 PCM，点长 100 ms，音头音尾各淡化 4 ms。
  const wav=new Uint8Array(44+pulses.length*unit*2)
  wav.set(new TextEncoder().encode('RIFF    WAVEfmt '))
  wav.set(new TextEncoder().encode('data'),36)
  const header=new DataView(wav.buffer)
  header.setUint32(4,wav.length-8,true)
  header.setUint32(16,16,true)
  header.setUint16(20,1,true)
  header.setUint16(22,1,true)
  header.setUint32(24,rate,true)
  header.setUint32(28,rate*2,true)
  header.setUint16(32,2,true)
  header.setUint16(34,16,true)
  header.setUint32(40,wav.length-44,true)
  for (const {index,0:run} of pulses.matchAll(/1+/g)) {
    const length=run.length*unit
    for (let i=0;i<length;i++) {
      const sample=6000*Math.sin(2*Math.PI*1020*i/rate)*Math.min(1,i/48,(length-i)/48)
      header.setInt16(44+2*(index*unit+i),sample,true)
    }
  }
  return 'data:audio/wav;base64,'+btoa(String.fromCharCode(...wav))
}
