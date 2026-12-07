import { paymentsForMonth, type HouseholdCost, type HouseholdCostFrequency } from './householdCosts.ts';
import type { ActualPayment, PaidPayment, MonthPayment } from './paymentChecklist.ts';

export type PaymentAdjustment = {
  id: string; costId: string; month: string; date: string | null;
  frequency: HouseholdCostFrequency; anchor: string | null; baseAmount: number;
  kind: 'credit' | 'skip' | 'pause' | 'resume'; value?: number; recurring?: boolean; createdAt: string;
};
export type PaymentAdjustmentEffect = {
  status: 'credit' | 'partial-credit' | 'skipped' | 'paused' | 'resumed';
  creditUsed: number; creditRemaining: number; regularAmount: number; sinceMonth?:string;
};
const monthOK = (v: unknown): v is string => typeof v === 'string' && /^(19\d{2}|20\d{2}|21\d{2}|2200)-(0[1-9]|1[0-2])$/.test(v);
const dayOK = (v: unknown): v is string => typeof v === 'string' && monthOK(v.slice(0,7)) && /^\d{4}-\d{2}-\d{2}$/.test(v) && Number.isFinite(Date.parse(v)) && new Date(`${v}T00:00:00Z`).toISOString().slice(0,10) === v;
const moneyOK = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 1e9;
const cents = (n: number) => Math.round(n * 100);
const calendarDay=(value:string)=>{const d=new Date(value);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;};
const occurrence = (p: {month:string;date:string|null}) => p.date ?? `${p.month}-01`;
const matches = (p: {costId:string;frequency:HouseholdCostFrequency;anchor:string|null}, cost:HouseholdCost) => p.costId===cost.id && p.frequency===cost.frequency && p.anchor===(cost.nextDueDate||null);

export function readPaymentAdjustmentEffect(v: unknown): PaymentAdjustmentEffect | undefined {
  const p=v as PaymentAdjustmentEffect;
  return p && (p.sinceMonth===undefined||monthOK(p.sinceMonth)) && ['credit','partial-credit','skipped','paused','resumed'].includes(p.status) && moneyOK(p.creditUsed) && moneyOK(p.creditRemaining) && moneyOK(p.regularAmount) ? p : undefined;
}
export function readPaymentAdjustments(value: unknown): PaymentAdjustment[] {
  if (!Array.isArray(value) || value.length > 2000) return [];
  const seen=new Set<string>();
  return value.filter((p):p is PaymentAdjustment => {
    if (!p || typeof p.id!=='string' || !p.id || p.id.length>160 || seen.has(p.id) || typeof p.costId!=='string' || !p.costId || !monthOK(p.month) || !['weekly','monthly','quarterly','half-yearly','yearly'].includes(p.frequency) || !(p.anchor===null || dayOK(p.anchor)) || !moneyOK(p.baseAmount) || p.baseAmount<=0 || !['credit','skip','pause','resume'].includes(p.kind) || typeof p.createdAt!=='string' || !Number.isFinite(Date.parse(p.createdAt))) return false;
    if (p.date===null ? p.frequency!=='monthly' || p.anchor!==null : !dayOK(p.date) || p.date.slice(0,7)!==p.month || p.anchor===null) return false;
    if(p.date!==null&&!paymentsForMonth([{id:p.costId,name:'',category:'other',amount:p.baseAmount,frequency:p.frequency,nextDueDate:p.anchor!,updatedAt:''}],p.month).payments.some(row=>row.date===p.date))return false;
    if (p.kind==='credit' || p.kind==='resume') {if (!moneyOK(p.value) || p.kind==='resume' && p.value<=0) return false;}
    else if (p.value!==undefined) return false;
    if (p.recurring!==undefined && (p.kind!=='resume' || typeof p.recurring!=='boolean')) return false;
    seen.add(p.id);return true;
  });
}

/** Replay provider credit and pause instructions in occurrence order, in integer cents.
 * Nothing is written while forecasting. Paid snapshots preserve settled allocations.
 * A new credit is the confirmed remaining balance, not an additional bank receipt. */
export function adjustedPayment(payment:MonthPayment, actual:ActualPayment[], actions:PaymentAdjustment[], paid:PaidPayment[] = []) {
  if(!monthOK(payment.month))return null;
  const cost=payment.cost, target=occurrence(payment);
  const events=actions.filter(a=>matches(a,cost) && occurrence(a)<=target)
    .map((a,i)=>({...a,index:i})).sort((a,b)=>occurrence(a).localeCompare(occurrence(b)) || (Date.parse(a.createdAt)-Date.parse(b.createdAt)) || a.index-b.index);
  if (!events.length) return null;
  let sinceMonth:string|undefined;
  let credit=0, paused=false, rateOverride=false, rate=cents(events[0].baseAmount), eventIndex=0;
  const first=events[0], priceChanges=(cost.priceChanges??[]).filter(p=>p.frequency===cost.frequency && Date.parse(p.changedAt)>=Date.parse(first.createdAt)).sort((a,b)=>(Date.parse(a.changedAt)-Date.parse(b.changedAt)));
  const actualByDate=new Map(actual.filter(p=>matches(p,cost)).map(p=>[occurrence(p),p]));
  const paidByDate=new Map(paid.filter(p=>matches(p,cost)).map(p=>[occurrence(p),p]));
  let priceIndex=0, instructionAt=Number.NEGATIVE_INFINITY, instructionBase=first.baseAmount;
  for(let month=first.month;month<=payment.month;) {
    const rows = cost.nextDueDate ? paymentsForMonth([cost],month).payments.map(p=>({...p,month})) : [{cost,month,date:null}];
    for (const row of rows) {
      const at=occurrence(row);if(at<occurrence(first)||at>target)continue;
      while(priceIndex<priceChanges.length && calendarDay(priceChanges[priceIndex].changedAt)<=at) {rate=cents(priceChanges[priceIndex++].to);rateOverride=false;}
      let skip=false, resumed:number|undefined;
      while(eventIndex<events.length && occurrence(events[eventIndex])<=at) {
        const event=events[eventIndex++];instructionBase=event.baseAmount;instructionAt=Math.max(Date.parse(event.createdAt),instructionAt);
        if(event.kind==='credit')credit=cents(event.value!);
        if(event.kind==='pause'){paused=true;sinceMonth=event.month;}
        if(event.kind==='skip' && occurrence(event)===at)skip=true;
        if(event.kind==='resume') {if(occurrence(event)===at)skip=false;paused=false;sinceMonth=undefined;if(event.recurring){rate=cents(event.value!);rateOverride=event.value!==cost.amount;}if(occurrence(event)===at)resumed=cents(event.value!);}
      }
      if(cost.variableAmount&&Date.parse(cost.updatedAt)>instructionAt&&calendarDay(cost.updatedAt)<=at&&cost.amount!==instructionBase){rate=cents(cost.amount);rateOverride=false;}
      const invoice=actualByDate.get(at);
      const settled=paidByDate.get(at);
      let amount=rate, used=0, effect:PaymentAdjustmentEffect|undefined;
      if(settled) {
        amount=cents(settled.amount);used=cents(settled.adjustment?.creditUsed??0);
        credit=Math.max(0,credit-used);effect=settled.adjustment;
      } else if(skip || paused) {
        amount=0;effect={status:skip?'skipped':'paused',creditUsed:0,creditRemaining:credit/100,regularAmount:rate/100,...(paused?{sinceMonth}:{})};
      } else {
        const manual=resumed??(invoice&&Date.parse(invoice.updatedAt)>instructionAt?cents(invoice.amount):undefined);
        const charge=invoice&&manual===undefined?cents(invoice.amount):rate;
        if(manual!==undefined) {amount=manual;used=Math.min(credit,Math.max(0,rate-amount));}
        else {used=Math.min(credit,charge);amount=charge-used;}
        credit-=used;
        if(used>0 || resumed!==undefined || rateOverride)effect={status:used>0?(amount===0?'credit':'partial-credit'):'resumed',creditUsed:used/100,creditRemaining:credit/100,regularAmount:rate/100};
      }
      if(at===target)return {amount:amount/100,regularAmount:(settled?.adjustment?.regularAmount??rate/100),effect,creditRemaining:credit/100,paused,confirmed:!!settled&&(!cost.variableAmount||!!settled.adjustment||!!invoice&&invoice.estimated!==true)||skip||paused||resumed!==undefined||!!invoice&&invoice.estimated!==true};
    }
    const [y,m]=month.split('-').map(Number);month=new Date(Date.UTC(y,m,1)).toISOString().slice(0,7);
  }
  return null;
}

export function adjustmentStatusLabel(status:PaymentAdjustmentEffect['status'], locale:'de'|'en') {
  const labels={credit:['Durch Guthaben gedeckt','Covered by credit'],'partial-credit':['Teilweise durch Guthaben gedeckt','Partly covered by credit'],skipped:['Ausgelassen','Skipped'],paused:['Pausiert','Paused'],resumed:['Angepasster Abschlag','Adjusted instalment']} as const;
  return labels[status][locale==='de'?0:1];
}
export function regularPaymentAmount(cost:HouseholdCost, month:string, actions:PaymentAdjustment[] = []) {
  const resume=actions.filter(a=>matches(a,cost)&&a.kind==='resume'&&a.recurring&&a.month<=month).sort((a,b)=>occurrence(a).localeCompare(occurrence(b))||(Date.parse(a.createdAt)-Date.parse(b.createdAt))).at(-1);
  if(!resume)return cost.amount;
  const price=(cost.priceChanges??[]).find(p=>Date.parse(p.changedAt)>Date.parse(resume.createdAt)&&calendarDay(p.changedAt).slice(0,7)<=month);
  return price||cost.variableAmount&&Date.parse(cost.updatedAt)>Date.parse(resume.createdAt)&&cost.amount!==resume.baseAmount?cost.amount:resume.value!;
}

/** Timestamp and identity are created only when the user saves an instruction. */
export function paymentInstructionTime(actual:ActualPayment[], actions:PaymentAdjustment[], now=new Date()) {
  return new Date(Math.max(now.getTime(),...actual.map(p=>Date.parse(p.updatedAt)+1),...actions.map(p=>Date.parse(p.createdAt)+1))).toISOString();
}
export function createPaymentAdjustmentId() {return `payment-${Date.now()}-${Math.random().toString(36).slice(2,10)}`;}

/** Remove skips only for this occurrence and schedule; retain credit, pauses and other bills. */
export function withoutPaymentSkip(actions:PaymentAdjustment[], payment:MonthPayment) {
  return actions.filter(a=>!(a.kind==='skip'&&matches(a,payment.cost)&&a.month===payment.month&&a.date===payment.date));
}
