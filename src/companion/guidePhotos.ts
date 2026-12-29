export type PhotoFrame={file:string;box:[number,number,number,number];caption:string}
export type GuidePhoto={area:PhotoFrame;detail:PhotoFrame;result:PhotoFrame}
type Row=[control:string,photo:GuidePhoto]

function air(file:string,box:PhotoFrame['box'],caption:string):PhotoFrame {
  return {file:'air-a320-'+file,box,caption}
}
function max(file:string,box:PhotoFrame['box'],caption:string):PhotoFrame {
  return {file:'air-737-'+file,box,caption}
}

const power:Record<'a320'|'737',Row[]>={
  a320:[
    ['bat-1',{
      area:air('roof',[43,42,14,9],'抬头找顶板 ELEC 区，两个电压窗之间是 BAT 1 和 BAT 2。'),
      detail:air('off',[42,28,16,17],'白色 OFF 亮。依次按两只电瓶按钮，选到 AUTO。'),
      result:air('bats',[31,28,38,17],'两个 OFF 都熄灭，读两侧电压。这时还要单独确认交流供电。')
    }],
    ['gpu',{
      area:air('left',[39,7,30,35],'向左看侧窗下沿，找机载平板 EFB。'),
      detail:air('tablet',[18,15,64,71],'图中只标平板位置。在游戏的地面服务中请求 GPU。'),
      result:air('bats',[57,54,9,17],'抬头看顶板 EXT PWR。绿色 AVAIL 表示外电可选。')
    }],
    ['ext-pwr',{
      area:air('roof',[45,49,12,9],'顶板 ELEC 下排，找 BUS TIE 和 GEN 2 之间的按钮。'),
      detail:air('bats',[57,54,9,17],'看到绿色 AVAIL 后按一下 EXT PWR，检查蓝色 ON。'),
      result:air('elec',[36,35,25,36],'看中央下屏 ELEC，沿 EXT PWR 绿线核对 AC 1 和 AC 2。')
    }]
  ],
  '737':[
    ['bat',{
      area:max('roof',[45,20,12,16],'抬头看前顶板左半部。电表下方靠左是 BAT 护盖。'),
      detail:max('off',[39,45,13,36],'找到护盖下的 BAT 拨杆，选 ON 后合上护盖。'),
      result:max('bats',[40,11,14,25],'合盖后看左列 DC VOLTS，图中是 24。两路交流供电另查。')
    }],
    ['ground-available',{
      area:max('roof',[46,52,12,11],'沿电表所在列往下，找到两排发电机开关上方的 GRD PWR。'),
      detail:max('absent',[44,21,12,11],'灯窗未亮时，在游戏里核对地勤 GPU 是否已接好。'),
      result:max('avail',[44,21,12,11],'蓝色 GRD POWER AVAILABLE 灯亮。此时外电可用，还需选择。')
    }],
    ['grd-pwr',{
      area:max('roof',[46,53,12,11],'抬头找电源区中央的 GRD PWR 瞬时拨杆。'),
      detail:max('avail',[43,30,14,27],'朝下方 ON 瞬拨，再松手。留意两侧琥珀色灯窗。'),
      result:max('bus',[26,58,48,20],'拨杆回中后，对照左右两列。TRANSFER BUS OFF 和 SOURCE OFF 都已熄灭。')
    }],
    ['transfer-bus',{
      area:max('roof',[44,61,15,10],'在 GRD PWR 下方，找 BUS TRANSFER 两侧的灯窗。'),
      detail:max('bus',[26,58,48,12],'逐一读两侧最上排 TRANSFER BUS OFF，再低头看机长主屏。'),
      result:max('pfd',[37,8,50,60],'核对 PFD 中的姿态和右侧高度带，确认屏幕实际受电。')
    }]
  ]
}

// 同一铭牌可能在不同段落出现。只有当前步骤和控件同时匹配才展示。
export function guidePhoto(model:'a320'|'737',chapter:string,step:number,id:string):GuidePhoto|undefined {
  const row=chapter==='power'?power[model][step-1]:undefined
  return row?.[0]===id ? row[1] : undefined
}
