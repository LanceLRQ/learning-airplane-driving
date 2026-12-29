type Need={region:string;hint:string;expected?:string}
type Frame={issue?:Need;fixedAt?:number;outstanding?:boolean;missing?:boolean}

export function issueStatus(frame:Frame) {
  return frame.fixedAt?'已修正':frame.outstanding?'仍待改':'已不影响'
}

export function ExamEvidence({frame,submission,control,reading,instruments}:{
  frame?:Frame;submission?:{pending?:Need;question:string;passed:boolean}
  control?:string;reading?:string;instruments:string
}) {
  const issue=frame?.issue??submission?.pending
  return <>
    <p><strong>可见证据</strong> · {[reading&&control,reading,instruments].filter(Boolean).join(' · ')}</p>
    {issue?<div className="air-cue">
      <h2>判断 · {frame?issueStatus(frame):'仍待改'}</h2>
      {frame?.missing&&<p>读回时还没满足本段条件。</p>}
      {issue.expected&&<p>本题读回应为 {issue.expected}。</p>}
      <p>下次核对 · {issue.region}{!issue.expected&&'。'+issue.hint}</p>
    </div>:submission&&!submission.passed&&<div className="air-cue">
      <h2>仍待改 · 尚未完成读回</h2><p>下次核对 · {submission.question}</p>
    </div>}
  </>
}
