"use client";
import { adjustmentStatusLabel } from "@eavesence/core/paymentAdjustments";
import FormActions from "@/components/FormActions";

import {useState} from "react";
import { usePaymentChecklist } from '@eavesence/core/usePaymentChecklist';
import { paymentKey, type MonthPayment } from '@eavesence/core/paymentChecklist';
import type { HouseholdCost } from '@eavesence/core/householdCosts';
import type { PlanningData } from '@eavesence/core/planning';

type Props = { selectedKey?:string|null; onSelect?:(key:string, trigger:HTMLButtonElement)=>void; primary?:boolean; month?:string; onMonthChange?:(month:string)=>void; costs:HouseholdCost[]; data?:PlanningData; onSave:(data:PlanningData)=>void|Promise<void>; locale:'de'|'en'; currency:string; onEdit:(cost:HouseholdCost)=>void; onAdd:()=>void };
export default function MonthlyPayments({costs,data,onSave,locale,currency,onEdit,onAdd,month,onMonthChange,primary=false,selectedKey,onSelect}:Props) {
  const de = locale === 'de', t=(a:string,b:string)=>de?a:b;
  type Change = {payment:MonthPayment; wasPaid:boolean; undo?:boolean};
  const [lastChange,setLastChange] = useState<Change | null>(null);
  const c=usePaymentChecklist(costs,data,onSave,de,month,onMonthChange);
  const paid = c.payments.filter(payment => c.isPaid(payment));
  const undoPayment=lastChange?.payment.month === c.month && !c.closed ? c.payments.find(p => paymentKey({costId:p.cost.id,month:p.month,date:p.date}) === paymentKey({costId:lastChange.payment.cost.id,month:lastChange.payment.month,date:lastChange.payment.date}) && c.isPaid(p) !== lastChange.wasPaid && !p.estimated) : undefined;
  const money=(n:number)=>new Intl.NumberFormat(de?'de-AT':'en-GB',{style:'currency',currency}).format(n);
  const monthLabel=new Intl.DateTimeFormat(de?'de-AT':'en-GB',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(`${c.month}-01T00:00:00Z`));
  const dateLabel=(date:string)=>new Intl.DateTimeFormat(de?'de-AT':'en-GB',{day:'numeric',month:'short',timeZone:'UTC'}).format(new Date(`${date}T00:00:00Z`));
  async function toggleRow(payment:typeof c.payments[number], origin:HTMLElement, undo=false) {
    const previousY=origin.getBoundingClientRect().top;
    const panel=origin.closest<HTMLElement>("[data-month-checklist]");
    const wasPaid=c.isPaid(payment);
    const saved=await c.toggle(payment);
    if(primary && saved)setLastChange(undo ? null : {payment,wasPaid});
    if(!primary || payment.estimated)return;
    requestAnimationFrame(()=>{
      if(!panel?.getClientRects().length || (document.activeElement!==origin && document.activeElement!==document.body))return;
      // Moving a row between groups must not drop keyboard focus or jump the page.
      const remaining=Array.from(panel.querySelectorAll<HTMLInputElement>('[data-payment-group="open"] input[type="checkbox"]'));
      const choices=remaining.length?remaining:Array.from(panel.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')).filter(choice => choice.getClientRects().length);
      choices.sort((a,b)=>Math.abs(a.getBoundingClientRect().top-previousY)-Math.abs(b.getBoundingClientRect().top-previousY));
      (choices[0] ?? panel.querySelector<HTMLElement>('[data-payment-group="paid"] summary'))?.focus({preventScroll:true});
    });
  }
  async function restoreSkippedPayment(payment:MonthPayment) {
    if(await c.undoSkip(payment))requestAnimationFrame(()=>Array.from(document.querySelectorAll<HTMLButtonElement>('[data-payment-adjust-trigger]')).find(button=>button.dataset.paymentAdjustKey===paymentKey({costId:payment.cost.id,month:payment.month,date:payment.date}))?.focus({preventScroll:true}));
  }
  function renderRows(payments:typeof c.payments) {
    return <ul className="divide-y divide-[#e7ebe5]">{payments.map(p=>{const paid=c.isPaid(p),skipped=p.adjustment?.status==='skipped',adjustLabel=skipped?t('Auslassen rückgängig','Undo skip'):t('Zahlung auslassen','Skip payment');const status=p.adjustment&&<div className="payment-adjustment-status" data-tone={p.adjustment.status.includes('credit')?'credit':'pause'}><span>{adjustmentStatusLabel(p.adjustment.status,locale)}</span>{p.adjustment.sinceMonth&&<span>{t('Seit','Since')} {new Intl.DateTimeFormat(de?'de-AT':'en-GB',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(`${p.adjustment.sinceMonth}-01T00:00:00Z`))}</span>}{p.adjustment.creditUsed>0&&<span data-private-value>{money(p.adjustment.creditUsed)} {t('verrechnet','applied')}</span>}{(p.creditRemaining??0)>0&&<span data-private-value>{t('Guthaben danach','Credit afterwards')}: {money(p.creditRemaining!)}</span>}</div>;const badge=p.adjustment&&<span className="payment-adjustment-badge">{adjustmentStatusLabel(p.adjustment.status,locale)}</span>;return <li key={paymentKey({costId:p.cost.id,month:p.month,date:p.date})} data-payment-adjustment={p.adjustment?.status} className="home-payment-row flex min-w-0 items-center gap-3 py-2">
        {primary ? <>
          <label className="home-payment-checkbox"><input type="checkbox" checked={paid} disabled={c.busy || !!c.closed || c.exempt.includes(p)} onChange={event=>void toggleRow(p,event.currentTarget)} aria-label={`${p.cost.name} · ${p.date?dateLabel(p.date):monthLabel} · ${t('Bezahlt','Paid')}`} className="h-5 w-5 shrink-0 accent-[#28734d]"/></label>
          <div className="home-payment-description-group">
          <button type="button" className="home-payment-detail-action" data-selected={selectedKey === paymentKey({costId:p.cost.id,month:p.month,date:p.date})} onClick={event=>onSelect?.(paymentKey({costId:p.cost.id,month:p.month,date:p.date}),event.currentTarget)} aria-label={`${p.cost.name} · ${t('Details','Details')}`}>
            <span className="home-payment-description"><span className={`home-payment-name ${paid?'text-[#65716d] line-through':''}`}>{p.cost.name}</span><span className="home-payment-date">{p.date?dateLabel(p.date):t('Monatlich · Termin fehlt','Monthly · date missing')}{paid?` · ${t('Bezahlt','Paid')}`:''}</span></span>
          </button>
        {c.canAdjust(p)&&<button type="button" className="payment-adjustment-trigger" data-payment-adjust-trigger={p.cost.id} data-payment-adjust-key={paymentKey({costId:p.cost.id,month:p.month,date:p.date})} aria-label={`${p.cost.name} · ${adjustLabel}`} disabled={c.busy} onClick={()=>{if(skipped)void restoreSkippedPayment(p);else c.adjust(p);}}><span className="payment-control-label">{skipped?adjustLabel:p.paused?t('Zahlung fortsetzen','Resume payments'):adjustLabel}</span><span className="payment-control-short" aria-hidden="true">{skipped?t('Rückgängig','Undo'):p.paused?t('Weiter','Resume'):t('Auslassen','Skip')}</span></button>}
          </div>
          {!p.adjustment?.status.includes('credit')&&badge}
          {(p.cost.variableAmount||!p.date)&&<div className="home-payment-row-actions">
            {p.cost.variableAmount&&<button type="button" aria-label={`${p.cost.name} · ${t('Rechnungsbetrag','Invoice amount')}`} disabled={c.busy} onClick={()=>c.editAmount(p)} className="home-payment-edit-action"><span className="payment-control-label">{t('Ändern','Edit')}</span></button>}
            {!p.date&&<button type="button" aria-label={`${p.cost.name} · ${t('Termin ergänzen','Add date')}`} onClick={()=>onEdit(costs.find(cost=>cost.id===p.cost.id)??p.cost)} className="home-payment-edit-action"><span className="payment-control-label">{t('Termin','Date')}</span></button>}
          </div>}

          <button type="button" tabIndex={-1} className="home-payment-value-action" data-selected={selectedKey === paymentKey({costId:p.cost.id,month:p.month,date:p.date})} onClick={event=>onSelect?.(paymentKey({costId:p.cost.id,month:p.month,date:p.date}),event.currentTarget)} aria-label={`${p.cost.name} · ${t('Zahlungsdetails','Payment details')}`}><span data-private-value className="home-payment-amount">{p.estimated?t('ca. ','est. '):''}{money(p.cost.amount)}</span></button>
        </> : <div className="home-payment-description-group"><label className="flex min-h-11 min-w-0 flex-1 cursor-pointer items-center gap-3"><input type="checkbox" checked={paid} disabled={c.busy || c.exempt.includes(p)} onChange={event=>void toggleRow(p,event.currentTarget)} aria-label={`${p.cost.name} · ${p.date?dateLabel(p.date):monthLabel} · ${t('Bezahlt','Paid')}`} className="h-5 w-5 shrink-0 accent-[#28734d]"/><span className="home-payment-description min-w-0 flex-1"><span className={`block break-words text-[13px] font-semibold ${paid?'text-[#65716d] line-through':'text-[#17211f]'}`}>{p.cost.name}</span><span className="home-payment-date block text-[13px] leading-5 text-[#65716d]">{p.date?dateLabel(p.date):t('Monatlich · Termin fehlt','Monthly · date missing')}{paid?` · ${t('Bezahlt','Paid')}`:''}</span></span></label>
        {!primary&&c.canAdjust(p)&&<button type="button" className="payment-adjustment-trigger" data-payment-adjust-trigger={p.cost.id} data-payment-adjust-key={paymentKey({costId:p.cost.id,month:p.month,date:p.date})} aria-label={`${p.cost.name} · ${adjustLabel}`} disabled={c.busy} onClick={()=>{if(skipped)void restoreSkippedPayment(p);else c.adjust(p);}}><span className="payment-control-label">{skipped?adjustLabel:p.paused?t('Zahlung fortsetzen','Resume payments'):adjustLabel}</span><span className="payment-control-short" aria-hidden="true">{skipped?t('Rückgängig','Undo'):p.paused?t('Weiter','Resume'):t('Auslassen','Skip')}</span></button>}</div>}
{!primary&&!p.adjustment?.status.includes('credit')&&badge}
        {!primary&&p.cost.variableAmount&&<button type="button" aria-label={`${p.cost.name} · ${t("Rechnungsbetrag","Invoice amount")}`} disabled={c.busy} onClick={()=>c.editAmount(p)} className="home-payment-edit-action"><span className="payment-control-label">{t("Ändern","Edit")}</span></button>}
        {!primary&&!p.date&&<button type="button" aria-label={`${p.cost.name} · ${t("Termin ergänzen","Add date")}`} onClick={()=>onEdit(costs.find(cost=>cost.id===p.cost.id)??p.cost)} className="home-payment-edit-action"><span className="payment-control-label">{t('Termin','Date')}</span></button>}
        {!primary&&<span data-private-value className={`shrink-0 text-[13px] font-semibold ${paid?'text-[#65716d]':'text-[#17211f]'}`}>{p.estimated?t("ca. ","est. "):""}{money(p.cost.amount)}</span>}
        {p.adjustment?.status.includes('credit')&&status}
        {p.adjustment&&!p.adjustment.status.includes('credit')&&(p.adjustment.sinceMonth||(p.creditRemaining??0)>0)&&<div className="payment-adjustment-context">{p.adjustment.sinceMonth&&<span>{t('Seit','Since')} {new Intl.DateTimeFormat(de?'de-AT':'en-GB',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(`${p.adjustment.sinceMonth}-01T00:00:00Z`))}</span>}{p.adjustment.creditUsed>0&&<span data-private-value>{money(p.adjustment.creditUsed)} {t('verrechnet','applied')}</span>}{(p.creditRemaining??0)>0&&<span data-private-value>{t('Guthaben danach','Credit afterwards')}: {money(p.creditRemaining!)}</span>}</div>}
        {c.adjusting&&paymentKey({costId:c.adjusting.cost.id,month:c.adjusting.month,date:c.adjusting.date})===paymentKey({costId:p.cost.id,month:p.month,date:p.date})&&<div className="home-payment-inline-editor"><PaymentAdjustmentForm c={c} locale={locale} currency={currency}/></div>}
        {primary && c.editing && paymentKey({costId:c.editing.cost.id,month:c.editing.month,date:c.editing.date}) === paymentKey({costId:p.cost.id,month:p.month,date:p.date}) && <div className="home-payment-inline-editor"><PaymentAmountForm c={c} locale={locale}/></div>}
      </li>})}</ul>;
  }
  const progress=<p className="mt-1 text-[12px] text-[#52605b]" data-checklist-progress>{c.closed?.paidCount??c.closed?.count??paid.length} {t('von','of')} {c.closed?.count??c.payments.length} {t('bezahlt','paid')}</p>;
  const paidLabel=<p className="text-[13px] text-[#52605b]" data-checklist-paid-label>{t('Bereits bezahlt','Already paid')}</p>;
  const reviewDifference=c.closed?c.closed.planned-c.closed.paid:c.review.difference;
  const reviewComplete=!!c.closed||c.review.complete;
  return <section aria-label={t('Monatscheckliste','Monthly checklist')} className={`mt-6 scroll-mt-24 overflow-hidden rounded-2xl border border-[#dfe5dd] bg-white ${primary ? "finance-result-surface" : ""}`} data-month-checklist data-month-closed={!!c.closed} data-primary-payments={primary}>

    <div className="bg-[#f4f6f2] p-4 text-[#17211f] sm:p-5">
      <div hidden={Boolean(onMonthChange)} className="flex flex-wrap items-center justify-between gap-4">
        <div><p className="text-[13px] font-semibold text-[#52605b]">{c.month===c.current?t('Dieser Monat','This month'):t('Zahlungen im Monat','Payments this month')}</p><h2 className="mt-1 text-[20px] font-bold tracking-[-.025em]" data-checklist-month>{monthLabel}</h2></div>
        <div className="flex items-center gap-2"><button type="button" aria-label={t('Vorheriger Monat','Previous month')} onClick={c.previous} className="min-h-11 min-w-11 rounded-full border border-[#65716d] text-lg">‹</button><button type="button" aria-label={t('Nächster Monat','Next month')} onClick={c.next} className="min-h-11 min-w-11 rounded-full border border-[#65716d] text-lg">›</button>{c.month!==c.current&&<button type="button" onClick={c.reset} className="min-h-11 px-2 text-[13px] font-semibold">{t('Dieser Monat','This month')}</button>}</div>
      </div>
      <div className={primary ? "centre-payments-summary" : "mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3"}>
        <div className="col-span-2 min-w-0 sm:col-span-1"><p className="text-[13px] text-[#52605b]" data-checklist-open-label>{(primary ? t('Diesen Monat noch offen','Still due this month') : t('Noch offen','Still unpaid'))}{c.missing.length>0?` · ${t('unvollständig','incomplete')}`:''}</p><p data-private-value className="mt-1 text-[20px] font-bold tracking-[-.035em] text-[#17211f]" data-checklist-open aria-live="polite">{c.payments.length?money(c.closed?0:c.openTotal):'—'}</p>{primary ? progress : <p className="mt-1 text-[12px] text-[#52605b]">{`${c.closed?0:c.open.length} ${c.open.length===1?t('Zahlung','payment'):t('Zahlungen','payments')}`}</p>}</div>
        <div className="min-w-0">{!primary && paidLabel}<p data-private-value className="mt-1 text-[20px] font-bold" data-checklist-paid>{money(c.closed?.paid??c.paidTotal)}</p>{primary ? paidLabel : progress}</div>
        <div className="min-w-0" data-checklist-next><p className="text-[13px] text-[#52605b]">{t('Als Nächstes fällig','Next due')}</p>{!c.closed&&c.nextDue?<><p data-private-value className="mt-1 break-words text-[13px] font-semibold">{c.nextDue.cost.name} · {money(c.nextDue.cost.amount)}</p><p className="mt-1 text-[12px] text-[#52605b]">{dateLabel(c.nextDue.date!)}{c.nextDue.date!<c.today?` · ${t('überfällig','overdue')}`:''}</p></>:<p className="mt-1 text-[13px]">{!c.closed&&(c.open.length||c.missing.length)?t('Zahlungstermine fehlen','Payment dates missing'):t('Alles erledigt','All done')}</p>}</div>
      </div>
    </div>
    {primary && undoPayment && <div className="centre-payment-feedback" role="status"><span>{lastChange!.payment.cost.name} · {lastChange!.wasPaid ? t("wieder offen", "unpaid again") : t("abgehakt", "checked off")}</span><button type="button" disabled={c.busy} onClick={event => void toggleRow(undoPayment,event.currentTarget,true)} className="centre-text-action">{t("Rückgängig", "Undo")}</button></div>}
    <div className="home-payment-body p-4 sm:p-5">{!c.closed && !primary && <p className="home-payment-instruction mb-3 text-[13px] leading-5 text-[#65716d]">{primary ? t('Bezahlt? Einfach abhaken.','Paid? Check it off.') : t('Abgebucht oder bezahlt? Hake die Zahlung ab. Die nächste Zahlung bleibt offen.','Debited or paid? Check it off. The next payment stays open.')}</p>}
      {c.staleAdjustmentCosts.length>0&&<p role="status" className="mb-3 rounded-xl bg-amber-50 p-3 text-[13px] text-amber-900">{t('Zahlungstermin oder Rhythmus geändert. Guthaben und Pausen bitte erneut prüfen: ','Payment date or frequency changed. Review credit and pauses again: ')}{c.staleAdjustmentCosts.map(cost=>cost.name).join(', ')}.</p>}
      {!c.closed && (c.payments.length?(primary ? <div className="home-payment-groups">
        <section data-payment-group="open" aria-label={t("Noch offen","Still unpaid")}><h3 className="home-payment-group-title">{t("Noch offen","Still unpaid")} <span>{c.open.length}</span></h3>{c.open.length ? renderRows(c.open) : <p className="py-3 text-[13px] text-[#65716d]">{t("Keine offenen Zahlungen in diesem Monat.","No unpaid payments this month.")}</p>}</section>
        {c.exempt.length>0&&<section data-payment-group="exempt" aria-label={t('Gedeckt oder ausgesetzt','Covered or suspended')}><h3 className="home-payment-group-title">{t('Gedeckt oder ausgesetzt','Covered or suspended')} <span>{c.exempt.length}</span></h3>{renderRows(c.exempt)}</section>}
        {paid.length > 0 && <details key={c.month} className="home-disclosure" data-payment-group="paid"><summary className="home-payment-group-title cursor-pointer">{t("Bereits bezahlt","Already paid")} <span>{paid.length}</span></summary>{renderRows(paid)}</details>}
      </div> : renderRows([...c.open,...c.exempt,...paid])):<p className="text-[13px] leading-5 text-[#52605b]">{costs.length?t('Keine Zahlungen für diesen Monat eingeplant.','No payments scheduled for this month.'):t('Füge deine erste regelmäßige Ausgabe hinzu.','Add your first recurring cost.')}</p>)}
      {!primary && <PaymentAmountForm c={c} locale={locale}/>}

      {!c.closed&&c.missing.length>0&&<div className="mt-4 rounded-xl bg-[#f4f6f2] p-3"><p className="text-[13px] leading-5 text-[#52605b]">{t('Diese Kosten brauchen einen Termin, damit wir wissen, in welchem Monat sie anfallen. Sie fehlen im Betrag oben.','These costs need a date so we know which month they fall in. They are excluded from the amount above.')}</p><div className="mt-2 flex flex-wrap gap-2">{c.missing.map(cost=><button type="button" key={cost.id} onClick={()=>onEdit(cost)} className="eavesence-pill-button home-dashboard-action">{cost.name} · {t('Termin ergänzen','Add date')}</button>)}</div></div>}
      {!c.closed&&c.payments.some(p=>!p.date)&&<p className="mt-3 text-[13px] leading-5 text-[#65716d]">{t('Monatliche Kosten ohne Termin zählen einmal pro Monat. Mit einem Datum siehst du auch, wann sie anstehen.','Monthly costs without a date count once each month. Add a date to see when they are due.')}</p>}
      {!costs.length&&<button type="button" onClick={onAdd} className="eavesence-pill-button home-dashboard-action mt-3">{t('Kosten hinzufügen','Add cost')}</button>}
    <section aria-label={t('Monatsrückblick','Monthly review')} className="month-review" data-month-review>
      <div className="finance-section-heading"><h3 tabIndex={-1} data-month-review-heading>{t('Monatsrückblick','Monthly review')}</h3>{c.closed && <span className="finance-status-badge">{t('Abgeschlossen','Closed')}</span>}</div>
      {c.closed && <p className="finance-section-caption">{t('Dieser Monat ist abgeschlossen. Der Rückblick bleibt gespeichert.','This month is closed. Its review has been saved.')}</p>}
      <dl className="month-review-metrics">
        <div><dt>{t('Geplant','Planned')}</dt><dd data-private-value>{money(c.closed?.planned??c.review.planned)}</dd></div>
        <div><dt>{t('Tatsächlich bezahlt','Actually paid')}</dt><dd data-private-value>{money(c.closed?.paid??c.review.paid)}</dd></div>
        <div data-review-difference data-review-tone={!reviewComplete?'pending':reviewDifference!<0?'over':reviewDifference!>0?'under':'equal'}><dt>{t('Unterschied zur Planung','Difference from plan')}</dt><dd data-private-value>{reviewComplete?money(Math.abs(reviewDifference!)):'—'}</dd>{reviewComplete && <p>{reviewDifference===0?t('Wie geplant.','As planned.'):reviewDifference!>0?t('weniger als geplant bezahlt.','less paid than planned.'):t('mehr als geplant bezahlt.','more paid than planned.')}</p>}</div>
      </dl>
      {!reviewComplete && <div className="finance-section-caption" data-review-tasks>
        {c.review.estimated>0&&<p>{c.review.estimated === 1 ? t('1 Rechnungsbetrag ist noch geschätzt. Trage den tatsächlichen Betrag ein.','1 invoice amount is still estimated. Enter the actual amount.') : t(`${c.review.estimated} Rechnungsbeträge sind noch geschätzt. Trage die tatsächlichen Beträge ein.`,`${c.review.estimated} invoice amounts are still estimated. Enter the actual amounts.`)}</p>}
        {c.missing.length>0&&<p>{t('Zahlungstermin ergänzen für: ','Add payment dates for: ')}{c.missing.map(cost=>cost.name).join(', ')}.</p>}
        {c.open.length>0&&<p>{t(`${c.open.length === 1 ? '1 Zahlung ist' : `${c.open.length} Zahlungen sind`} noch offen. Bereits bezahlte Zahlungen kannst du abhaken.`,`${c.open.length === 1 ? '1 payment is' : `${c.open.length} payments are`} still unpaid. Check off payments you have already paid.`)}</p>}
      </div>}
      <div className="month-review-footer"><p className="finance-section-caption">{t('Der Vergleich umfasst die hier erfassten Zahlungen.','The comparison includes the payments recorded here.')}{reviewComplete && reviewDifference! > 0 ? ' '+t('Du hast diesen Monat weniger bezahlt als geplant. Eine dauerhaft niedrigere Ausgabe spart dir auch in den nächsten Monaten Geld.','You paid less than planned this month. A permanently lower cost also saves money in future months.') : ''}</p>
        <FormActions>{c.closed?<button type="button" disabled={c.busy} onClick={()=>void c.reopenMonth()} className="eavesence-pill-button home-dashboard-action">{t('Monat wieder öffnen','Reopen month')}</button>:c.month<=c.current&&c.payments.length>0&&<button type="button" disabled={c.busy||!c.review.complete} onClick={()=>void c.closeMonth()} className="eavesence-pill-button home-dashboard-action">{t('Monat abschließen','Close month')}</button>}</FormActions>
      </div>
    </section>
    {c.exempt.length>0&&<p className="home-payment-source">{t('Gedeckte und ausgesetzte Zahlungen sind separat erledigt. Sie zählen weder als bezahlt noch als Ersparnis.','Covered and suspended payments are settled separately. They do not count as paid or as savings.')}</p>}
    <p className="home-payment-source">{t('Hake bezahlte Zahlungen ab. Bankumsätze werden nicht automatisch übernommen.','Check off paid payments. Bank transactions are not imported automatically.')}</p>
    </div>
    {c.error&&!c.adjusting&&<p role="alert" className="p-4 text-[13px] text-red-700">{c.error}</p>}
  </section>;
}

export function PaymentAmountForm({c,locale}:{c:ReturnType<typeof usePaymentChecklist>;locale:"de"|"en"}) {const t=(a:string,b:string)=>locale==="de"?a:b;return c.editing&&<form onSubmit={e=>{e.preventDefault();void c.saveAmount();}} className="finance-result-surface mt-3 rounded-xl border border-[#dfe5dd] bg-[#f4f6f2] p-3">
        <label className="grid gap-2 text-[13px] font-semibold">{c.editing.cost.name} · {t('Rechnungsbetrag','Invoice amount')}<input autoFocus inputMode="decimal" value={c.amount} onChange={e=>c.setAmount(e.target.value)} className="min-h-11 w-full rounded-xl border border-[#cddbd0] bg-white px-3"/></label>
        <p className="mt-2 text-[12px] leading-5 text-[#65716d]">{t('Nur diese Zahlung. Der übliche Planbetrag bleibt unverändert. Auch 0 ist möglich.','Only this payment. The usual planning amount stays unchanged. Zero is allowed.')}</p>
        <FormActions className="mt-2"><button type="button" disabled={c.busy} onClick={c.cancelAmount} className="eavesence-pill-button home-dashboard-action">{t('Abbrechen','Cancel')}</button><button type="submit" disabled={c.busy} className="eavesence-pill-button home-dashboard-action">{t('Betrag speichern','Save amount')}</button></FormActions>
      </form>;}

function PaymentAdjustmentForm({c,locale,currency}:{c:ReturnType<typeof usePaymentChecklist>;locale:'de'|'en';currency:string}) {
  const t=(a:string,b:string)=>locale==='de'?a:b,p=c.adjusting;
  if(!p)return null;
  const modes=[['credit',t('Guthaben verrechnen','Apply credit')],['skip',t('Nur diese Zahlung auslassen','Skip this payment')],['pause',t('Bis zur Wiederaufnahme pausieren','Pause until resumed')],['resume',t('Zahlung fortsetzen','Resume payments')]] as const;
  async function save(){const id=p!.cost.id;if(await c.saveAdjustment())requestAnimationFrame(()=>Array.from(document.querySelectorAll<HTMLButtonElement>('[data-payment-adjust-trigger]')).find(b=>b.dataset.paymentAdjustTrigger===id)?.focus({preventScroll:true}));}
  return <form className="payment-adjustment-editor" aria-label={`${p.cost.name} · ${t('Zahlung auslassen','Skip payment')}`} onSubmit={e=>{e.preventDefault();void save();}}>
    <h4 className="font-semibold">{p.cost.name} · {p.month}</h4>
    <p data-private-value className="text-[12px] text-[#52605b]">{t('Regulärer Abschlag','Regular instalment')}: {new Intl.NumberFormat(locale==='de'?'de-AT':'en-GB',{style:'currency',currency}).format(p.plannedAmount??p.cost.amount)}</p>
    <div className="payment-adjustment-options" role="group" aria-label={t('Art der Anpassung','Adjustment type')}>{modes.map(([kind,label])=><button type="button" key={kind} aria-pressed={c.adjustmentMode===kind} disabled={c.busy} onClick={()=>c.setAdjustmentMode(kind)}>{label}</button>)}</div>
    {(c.adjustmentMode==='credit'||c.adjustmentMode==='resume')&&<label className="grid gap-2 text-[13px] font-semibold">{c.adjustmentMode==='credit'?t('Verfügbares Guthaben ab dieser Zahlung','Available credit from this payment'):t('Fälliger Betrag dieser Zahlung','Amount due for this payment')} ({currency})<input autoFocus disabled={c.busy} inputMode="decimal" value={c.adjustmentValue} onChange={e=>c.setAdjustmentValue(e.target.value)} className="home-planning-field min-h-11 w-full rounded-xl border border-[#cddbd0] bg-white px-3"/></label>}
    <p className="text-[12px] leading-5 text-[#52605b]">{c.adjustmentMode==='credit'?t('Verrechnung ab dieser Zahlung. Trage das verbleibende Guthaben ein; ein früherer Rest wird ersetzt. 0 beendet die Verrechnung. Ausgezahltes Guthaben erfasst du als zusätzliche Einnahme.','Applied from this payment. Enter the remaining credit; it replaces any earlier balance. Zero ends the credit. Record a refunded balance as additional income.'):c.adjustmentMode==='skip'?t('Nur diese Zahlung entfällt. Danach läuft der Abschlag weiter. Guthaben bleibt erhalten.','Only this payment is skipped. Later payments continue. Credit is retained.'):c.adjustmentMode==='pause'?t('Ab dieser Zahlung ist nichts fällig, bis du die Zahlung fortsetzt. Guthaben bleibt erhalten. Trage hier die mit deinem Anbieter vereinbarte Pause ein.','Nothing is due from this payment until you resume. Credit is retained. Record the pause agreed with your provider.'):t('Dieser Betrag gilt für die ausgewählte Zahlung. Danach gilt wieder der reguläre Abschlag, sofern du den Betrag nicht künftig verwendest.','This amount applies to the selected payment. Later payments use the regular instalment unless you choose to use this amount going forward.')}</p>
    {c.adjustmentMode==='resume'&&<label className="flex min-h-11 items-center gap-2 text-[13px]"><input type="checkbox" disabled={c.busy} checked={c.recurring} onChange={e=>c.setRecurring(e.target.checked)}/>{t('Diesen Betrag künftig verwenden','Use this amount going forward')}</label>}
    {p.cost.variableAmount&&<p className="text-[12px] text-[#815900]">{t('Bei variablen Beträgen bleibt die Verrechnung geschätzt, bis du den tatsächlichen Rechnungsbetrag einträgst.','For variable amounts, the credit allocation remains estimated until you enter the actual invoice amount.')}</p>}
    {c.error&&<p role="alert" className="text-[13px] text-red-700">{c.error}</p>}
    <FormActions><button type="button" disabled={c.busy} onClick={c.cancelAdjustment} className="eavesence-pill-button home-dashboard-action">{t('Abbrechen','Cancel')}</button><button type="submit" disabled={c.busy} className="eavesence-pill-button home-primary-action">{t('Anpassung speichern','Save adjustment')}</button></FormActions>
  </form>;
}
