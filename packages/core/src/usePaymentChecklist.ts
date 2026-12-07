import { withoutPaymentSkip, createPaymentAdjustmentId, paymentInstructionTime, type PaymentAdjustment } from './paymentAdjustments.ts';
import { useEffect, useRef, useState } from 'react';
import { localToday, parseMoney } from './homeValue.ts';
import { readPlanningData, shiftPlanningMonth, type PlanningData } from './planning.ts';
import { monthChecklist, monthlyReview, paymentKey, saveActualPayment, resolvePayment, paymentIsPaid, togglePayment, type MonthPayment } from './paymentChecklist.ts';
import type { HouseholdCost } from './householdCosts.ts';

export function usePaymentChecklist(costs: HouseholdCost[], data: PlanningData | undefined, onSave: (data: PlanningData) => void | Promise<void>, de: boolean, selectedMonth?: string, onMonthChange?: (month: string) => void) {
  const [current,setCurrent] = useState(() => localToday().slice(0,7));
  useEffect(() => {
    const timer = setInterval(() => setCurrent(localToday().slice(0,7)),30_000);
    return () => clearInterval(timer);
  },[]);
  // Keep following the calendar until the user deliberately chooses another month.
  const [chosenMonth,setMonth] = useState<string | null>(null);
  const month = selectedMonth ?? chosenMonth ?? current;
  const saving = useRef(false);
  const [busy,setBusy] = useState(false), [error,setError] = useState('');
  const planning = readPlanningData(data), paid = planning.paidPayments ?? [];
  const actual=planning.actualPayments??[],list = monthChecklist(costs,month,paid,actual,planning.paymentAdjustments),review=monthlyReview(list),closed=planning.monthReviews?.find(r=>r.month===month);
  const [adjusting,setAdjusting]=useState<MonthPayment|null>(null),[adjustmentMode,setAdjustmentMode]=useState<PaymentAdjustment['kind']>('credit'),[adjustmentValue,setAdjustmentValue]=useState(''),[recurring,setRecurring]=useState(false);
  const [editing,setEditing]=useState<MonthPayment|null>(null),[amount,setAmount]=useState('');
  const liveAdjustment=adjusting?.month===month?list.payments.find(p=>p.cost.id===adjusting.cost.id&&p.date===adjusting.date&&p.cost.updatedAt===adjusting.cost.updatedAt&&p.cost.frequency===adjusting.cost.frequency&&(p.cost.nextDueDate||null)===(adjusting.cost.nextDueDate||null)):undefined;
  function editAmount(payment:MonthPayment){setAdjusting(null);if(planning.monthReviews?.some(r=>r.month===payment.month)||saving.current)return;setEditing(payment);setAmount(payment.estimated?'':String(payment.cost.amount));setError('');}
  async function persist(next:PlanningData){
    if(saving.current)return false;saving.current=true;setBusy(true);setError('');
    try{await onSave(next);return true;}catch{setError(de?'Speichern fehlgeschlagen. Deine Eingabe bleibt erhalten.':'Could not save. Your entry has been kept.');return false;}finally{saving.current=false;setBusy(false);}
  }
  async function saveAmount(){
    if(!editing||editing.month!==month||planning.monthReviews?.some(r=>r.month===editing.month))return false;
    const value=parseMoney(amount,de?'de':'en');
    if(!Number.isFinite(value)||value<0){setError(de?'Rechnungsbetrag ab 0 eingeben.':'Enter an invoice amount of 0 or more.');return false;}
    const wasPaid=paymentIsPaid(editing,paid),key=paymentKey({costId:editing.cost.id,month:editing.month,date:editing.date});
    const nextActual=saveActualPayment(actual,editing,value,instructionTime());
    const resolved=resolvePayment({...editing,cost:costs.find(c=>c.id===editing.cost.id)??editing.cost},nextActual,planning.paymentAdjustments,paid.filter(p=>paymentKey(p)!==key));
    const nextPaid=wasPaid?paid.map(p=>paymentKey(p)===key?{...p,amount:value,adjustment:resolved.adjustment}:p):paid;
    const saved=await persist({...planning,actualPayments:nextActual,paidPayments:nextPaid,...(planning.cash?{cash:{...planning.cash,needsRefresh:true}}:{})});
    if(saved)setEditing(null);return saved;
  }
  function instructionTime() {
    return paymentInstructionTime(actual,planning.paymentAdjustments??[]);
  }
  function canAdjust(p:MonthPayment) {return p.month>=current&&!planning.monthReviews?.some(r=>r.month===p.month)&&!paid.some(row=>paymentKey(row)===paymentKey({costId:p.cost.id,month:p.month,date:p.date})&&row.frequency===p.cost.frequency&&row.anchor===(p.cost.nextDueDate||null));}
  const creditBefore=(p:MonthPayment)=>Math.round(((p.creditRemaining??0)+(p.adjustment?.creditUsed??0))*100)/100;
  function chooseAdjustmentMode(kind:PaymentAdjustment['kind']) {
    if(saving.current)return;setAdjustmentMode(kind);
    if(liveAdjustment&&kind==='resume')setAdjustmentValue(String(liveAdjustment.plannedAmount??liveAdjustment.cost.amount));
    if(liveAdjustment&&kind==='credit')setAdjustmentValue(creditBefore(liveAdjustment)>0?String(creditBefore(liveAdjustment)):'');
  }
  function adjust(payment:MonthPayment) {
    if(!canAdjust(payment)||saving.current)return;
    setEditing(null);setError('');setAdjusting(payment);setAdjustmentMode(payment.paused?'resume':'credit');setRecurring(false);
    setAdjustmentValue(payment.paused?String(payment.plannedAmount??payment.cost.amount):creditBefore(payment)>0?String(creditBefore(payment)):'');
  }
  async function undoSkip(payment:MonthPayment) {
    const live=list.payments.find(p=>p.cost.id===payment.cost.id&&p.month===payment.month&&p.date===payment.date&&p.cost.updatedAt===payment.cost.updatedAt&&p.cost.frequency===payment.cost.frequency&&(p.cost.nextDueDate||null)===(payment.cost.nextDueDate||null));
    if(!live||live.adjustment?.status!=='skipped'||!canAdjust(live)||saving.current)return false;
    const saved=await persist({...planning,paymentAdjustments:withoutPaymentSkip(planning.paymentAdjustments??[],live),...(planning.cash?{cash:{...planning.cash,needsRefresh:true}}:{})});
    if(saved){setAdjusting(null);setEditing(null);}return saved;
  }
  async function saveAdjustment() {
    if(!adjusting || !liveAdjustment || !canAdjust(liveAdjustment))return false;
    const source=costs.find(c=>c.id===adjusting.cost.id);if(!source)return false;
    const value=parseMoney(adjustmentValue,de?'de':'en');
    if((adjustmentMode==='credit'||adjustmentMode==='resume')&&(!Number.isFinite(value)||value<0||value>1e9||adjustmentMode==='resume'&&value<=0)) {
      setError(de?'Gib einen gültigen Betrag ein. Zum Fortsetzen muss er größer als 0 sein.':'Enter a valid amount. Resuming requires an amount above 0.');return false;
    }
    if((planning.paymentAdjustments?.length??0)>=2000){setError(de?'Die maximale Zahl gespeicherter Anpassungen ist erreicht.':'The maximum number of saved adjustments has been reached.');return false;}
    const createdAt=instructionTime();
    const entry:PaymentAdjustment={id:createPaymentAdjustmentId(),costId:source.id,month:adjusting.month,date:adjusting.date,frequency:source.frequency,anchor:source.nextDueDate||null,baseAmount:liveAdjustment.plannedAmount??source.amount,kind:adjustmentMode,createdAt,...(adjustmentMode==='credit'||adjustmentMode==='resume'?{value:Math.round(value*100)/100}:{}),...(adjustmentMode==='resume'?{recurring}:{})};
    const saved=await persist({...planning,paymentAdjustments:[...(planning.paymentAdjustments??[]),entry],...(planning.cash?{cash:{...planning.cash,needsRefresh:true}}:{})});
    if(saved)setAdjusting(null);return saved;
  }
  async function closeMonth(){if(month>current||!review.complete||closed)return false;return persist({...planning,monthReviews:[...(planning.monthReviews??[]).filter(r=>r.month!==month),{month,planned:review.planned,paid:review.paid,count:review.count,paidCount:list.payments.filter(p=>paymentIsPaid(p,paid)).length,exemptCount:list.exempt.length,closedAt:new Date().toISOString()}]});}
  async function reopenMonth(){return persist({...planning,monthReviews:(planning.monthReviews??[]).filter(r=>r.month!==month)});}
  function choose(next:string|null){setEditing(null);setAdjusting(null);if(onMonthChange)onMonthChange(next??current);else setMonth(next);}
  async function toggle(payment: MonthPayment) {
    if (payment.cost.amount===0&&payment.adjustment || saving.current || planning.monthReviews?.some(r=>r.month===payment.month)) return false;
    if(payment.estimated){editAmount(payment);return false;}
    saving.current = true;
    setBusy(true); setError('');
    try {
      // A stored balance may be from before the debit: ask for a fresh balance before forecasting.
      const cash = planning.cash;
      const affectsCash = cash && payment.date && payment.date >= `${cash.asOf.slice(0,7)}-01` && payment.date < cash.payday;
      await onSave({...planning,paidPayments:togglePayment(paid,payment,new Date().toISOString()),...(affectsCash ? {cash:{...cash,needsRefresh:true}} : {})});
      return true;
    } catch { setError(de ? 'Das Häkchen konnte nicht gespeichert werden. Bitte erneut versuchen.' : 'Could not save this checkmark. Please try again.'); return false; }
    finally { saving.current = false; setBusy(false); }
  }
  const staleAdjustmentCosts=costs.filter(cost=>{
    const events=(planning.paymentAdjustments??[]).filter(a=>a.costId===cost.id);
    const stale=events.filter(a=>a.frequency!==cost.frequency||a.anchor!==(cost.nextDueDate||null)).map(a=>a.createdAt).sort((a,b)=>Date.parse(a)-Date.parse(b)).at(-1);
    return stale&&!events.some(a=>a.frequency===cost.frequency&&a.anchor===(cost.nextDueDate||null)&&Date.parse(a.createdAt)>Date.parse(stale));
  });
  return {...list,staleAdjustmentCosts,adjusting:liveAdjustment&&canAdjust(liveAdjustment)?liveAdjustment:null,adjustmentMode,setAdjustmentMode:chooseAdjustmentMode,adjustmentValue,setAdjustmentValue,recurring,setRecurring,adjust,undoSkip,canAdjust,saveAdjustment,cancelAdjustment:()=>{setAdjusting(null);setError('');},closed,review,editing:editing?.month===month?editing:null,amount,setAmount,editAmount,saveAmount,cancelAmount:()=>setEditing(null),closeMonth,reopenMonth,today:localToday(),month,current,busy,error,isClosed:(p:MonthPayment)=>!!planning.monthReviews?.some(r=>r.month===p.month),isPaid:(p:MonthPayment)=>paymentIsPaid(p,paid),toggle,previous:()=>choose(shiftPlanningMonth(month,-1)),next:()=>choose(shiftPlanningMonth(month,1)),reset:()=>choose(null)};
}
