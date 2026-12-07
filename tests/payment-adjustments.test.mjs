import assert from 'node:assert/strict';
import test from 'node:test';
import { monthChecklist, monthlyReview, togglePayment, saveActualPayment } from '../packages/core/src/paymentChecklist.ts';
import { readPaymentAdjustments, withoutPaymentSkip } from '../packages/core/src/paymentAdjustments.ts';
import { readPlanningData, readPlanningBackup } from '../packages/core/src/planning.ts';
import { monthlyOutlook } from '../packages/core/src/monthlyOutlook.ts';
import { paydayForecast, evidencedSavings, confirmSavingsChange } from '../packages/core/src/homeValue.ts';
import { forecast90Days, compareSwitch, variablePlanSuggestions } from '../packages/core/src/proInsights.ts';
import { createSavingsPlan } from '../packages/core/src/savingsPlan.ts';
import { createHouseholdProfile, createHouseholdBackup, readHouseholdBackup } from '../src/lib/household.ts';
import { convertWebBackup } from '../apps/mobile/src/webBackup.ts';
import { createMobileBackup, readMobileBackup } from '../apps/mobile/src/backup.ts';
const cost={id:'electric',name:'Electricity',category:'energy',amount:80,frequency:'monthly',nextDueDate:'2026-12-10',updatedAt:'2026-12-01T12:00:00Z'};
const action=(kind,month='2026-12',value,rest={})=>({id:`${kind}-${month}`,costId:cost.id,month,date:`${month}-10`,frequency:cost.frequency,anchor:cost.nextDueDate,baseAmount:80,kind,createdAt:'2026-12-04T12:00:00Z',...(value!==undefined?{value}:{}),...rest});
const list=(month,actions,paid=[],actual=[])=>monthChecklist([cost],month,paid,actual,actions);
const payment=(month,actions,paid=[],actual=[])=>list(month,actions,paid,actual).payments[0];
const input={incomeMonthly:2400,variableMonthly:500,bufferMonthly:0,goalMonthly:0,costs:[cost],startMonth:'2026-12'};

test('provider credit covers 80, 80 and 40 across a year boundary without becoming paid',()=>{
 const actions=[action('credit','2026-12',200)], original=structuredClone(cost);
 const expected=[['2026-12',0,120],['2027-01',0,40],['2027-02',40,0],['2027-03',80,0]];
 for(const [month,due,remaining] of expected){const row=payment(month,actions);assert.equal(row.cost.amount,due);assert.equal(row.creditRemaining,remaining);assert.equal(list(month,actions).paidTotal,0);}
 assert.equal(list('2026-12',actions).open.length,0);assert.equal(list('2026-12',actions).exempt.length,1);
 assert.deepEqual(togglePayment([],payment('2026-12',actions),'2026-12-10T12:00:00Z'),[]);
 assert.deepEqual(cost,original);assert.equal(payment('2026-11',actions),undefined);
});
test('single skip and indefinite pause retain credit; manual resumption may set a future rate',()=>{
 const credit=action('credit','2026-12',200);
 const skipped=[credit,action('skip','2026-12',undefined,{createdAt:'2026-12-05T12:00:00Z'})];
 assert.equal(payment('2026-12',skipped).adjustment.status,'skipped');assert.equal(payment('2026-12',skipped).creditRemaining,200);
 assert.equal(payment('2027-01',skipped).creditRemaining,120);
 const paused=[credit,action('pause','2026-12',undefined,{createdAt:'2026-12-05T12:00:00Z'})];
 assert.equal(payment('2027-03',paused).adjustment.status,'paused');assert.equal(payment('2027-03',paused).creditRemaining,200);
 const once=[...paused,action('resume','2027-01',50)];
 assert.equal(payment('2027-01',once).cost.amount,50);assert.equal(payment('2027-01',once).creditRemaining,170);
 assert.equal(payment('2027-02',once).creditRemaining,90);
 const recurring=[action('pause'),action('resume','2027-01',95,{recurring:true})];
 assert.equal(payment('2027-01',recurring).cost.amount,95);assert.equal(payment('2027-02',recurring).cost.amount,95);
 assert.equal(payment('2026-12',recurring).cost.amount,0);
 const plan=createSavingsPlan({...input,startMonth:'2027-01',paymentAdjustments:recurring});assert.equal(plan.averageFixed,95);
});
test('credit corrections replace the remaining balance and zero ends the allocation',()=>{
 const initial=action('credit','2026-12',200), corrected=action('credit','2027-01',25);
 assert.equal(payment('2027-01',[initial,corrected]).cost.amount,55);
 assert.equal(payment('2026-12',[initial,corrected]).creditRemaining,120);
 assert.equal(payment('2027-01',[initial,{...corrected,value:0}]).cost.amount,80);
});
test('credit arithmetic uses cents and distinguishes weekly occurrences and quarterly instalments',()=>{
 const small={...cost,amount:0.1}, credit={...action('credit'),baseAmount:0.1,value:0.3};
 for(const month of ['2026-12','2027-01','2027-02'])assert.equal(monthChecklist([small],month,[],[],[credit]).payments[0].cost.amount,0);
 assert.equal(monthChecklist([small],'2027-03',[],[],[credit]).payments[0].cost.amount,0.1);
 const weekly={...cost,frequency:'weekly'}, skip={...action('skip'),frequency:'weekly'};
 const rows=monthChecklist([weekly],'2026-12',[],[],[skip]).payments;
 assert.equal(rows[0].cost.amount,0);assert.equal(rows[1].cost.amount,80);
 const quarterly={...cost,frequency:'quarterly'}, qcredit={...action('credit','2026-12',100),frequency:'quarterly'};
 assert.equal(monthChecklist([quarterly],'2027-03',[],[],[qcredit]).payments[0].cost.amount,60);
 const undated={...cost,nextDueDate:''}, undatedCredit={...action('credit','2026-12',100),anchor:null,date:null};
 assert.equal(monthChecklist([undated],'2027-01',[],[],[undatedCredit]).payments[0].cost.amount,60);
});
test('a manual net payment overrides the allocation while prior invoice amounts form the gross charge',()=>{
 const row=monthChecklist([cost],'2026-12').payments[0],actions=[action('credit','2026-12',40)];
 const before=saveActualPayment([],row,70,'2026-12-03T12:00:00Z');
 assert.equal(payment('2026-12',actions,[],before).cost.amount,30);
 const after=saveActualPayment([],row,50,'2026-12-05T12:00:00Z');
 const resolved=payment('2026-12',actions,[],after);assert.equal(resolved.cost.amount,50);assert.equal(resolved.creditRemaining,10);
});
test('settled payment snapshots survive later credit corrections, rate edits and repeated reads',()=>{
 const actions=[action('credit','2026-12',40)],row=payment('2026-12',actions);
 const paid=togglePayment([],row,'2026-12-10T12:00:00Z');assert.equal(paid[0].amount,40);assert.equal(paid[0].adjustment.creditUsed,40);
 const edited={...cost,amount:100,priceChanges:[{from:80,to:100,frequency:'monthly',changedAt:'2027-01-01T12:00:00Z'}]};
 const history=monthChecklist([edited],'2026-12',paid,[],actions);assert.equal(history.paidTotal,40);assert.equal(history.open.length,0);
 const future=monthChecklist([edited],'2027-01',paid,[],actions);assert.equal(future.openTotal,100);
 assert.deepEqual(history,monthChecklist([edited],'2026-12',paid,[],actions));
 assert.equal(payment('2026-12',[...actions,action('credit','2027-01',200)],paid).cost.amount,40);
});
test('monthly totals, payday and 12-month forecasts use the same adjusted amounts',()=>{
 const actions=[action('credit','2026-12',200)],planning={...readPlanningData({}),paymentAdjustments:actions};
 const profile={incomeAmount:2400,incomeFrequency:'monthly',planning};
 assert.equal(monthlyOutlook({profile,incomeKnown:true,costs:[cost],month:'2026-12'}).remaining,2400);
 const cash={balance:1000,asOf:'2026-12-04',payday:'2026-12-25',protected:0,everydayRemaining:100};
 const forecast=paydayForecast([cost],cash,500,'2026-12-04',[],[],actions);assert.equal(forecast.fixed,0);assert.equal(forecast.remaining,900);assert.equal(forecast.overdue,0);
 const plan=createSavingsPlan({...input,paymentAdjustments:actions});assert.equal(plan.months[0].fixed,0);assert.equal(plan.months[1].fixed,0);assert.equal(plan.months[2].fixed,40);assert.equal(plan.averageFixed,80);
 const ninety=forecast90Days(input,{...planning,cash},'2026-12-04');assert.equal(ninety.result.months[0].bills,0);
});
test('credits and suspended payments do not count as achieved tariff savings or review savings',()=>{
 const actions=[action('credit','2026-12',40)],row=payment('2026-12',actions),paid=togglePayment([],row,'2026-12-10T12:00:00Z');
 assert.equal(monthlyReview(list('2026-12',actions,paid)).difference,0);
 const saving={costId:cost.id,name:cost.name,originalAmount:100,newAmount:80,frequency:'monthly',nextDueDate:cost.nextDueDate,effectiveMonth:'2026-12',status:'confirmed',confirmedAt:'2026-12-01T12:00:00Z'};
 assert.equal(evidencedSavings([saving],{...readPlanningData({}),paymentAdjustments:actions,paidPayments:paid},'2026-12-12').total,0);
 assert.equal(monthlyReview(list('2026-12',[action('pause')])).difference,0);
});
test('adjustments and paid allocation snapshots survive website and mobile backups; malformed rows reject replacement',()=>{
 const actions=[action('credit','2026-12',40)],paid=togglePayment([],payment('2026-12',actions),'2026-12-10T12:00:00Z');
 const planning={...readPlanningData({}),paymentAdjustments:actions,paidPayments:paid};
 const profile={...createHouseholdProfile({name:'Home',currency:'EUR',electricityPrice:.3,savingsGoalPercent:10,roomNames:[]}),incomeAmount:2400,incomeFrequency:'monthly',planning};
 const backup=createHouseholdBackup({profile,costs:[cost],devices:[],history:[]});
 assert.deepEqual(readHouseholdBackup(JSON.stringify(backup)).profile.planning.paymentAdjustments,actions);
 const app=convertWebBackup(JSON.stringify(backup));const restored=readMobileBackup(JSON.stringify(createMobileBackup(app)));
 assert.deepEqual(restored.profile.planning.paymentAdjustments,actions);assert.deepEqual(restored.profile.planning.paidPayments,paid);
 for(const invalid of [{...actions[0],value:-1},{...actions[0],date:'2026-02-31'},{...actions[0],baseAmount:NaN},{...actions[0],kind:'unknown'},{...actions[0],recurring:'yes'}])assert.equal(readPlanningBackup({...planning,paymentAdjustments:[invalid]}),null);
 assert.equal(readPlanningBackup({...planning,paymentAdjustments:[actions[0],actions[0]]}),null);
 assert.equal(readPaymentAdjustments(undefined).length,0);
});

test('paused variable bills are settled separately, while projected variable credits stay estimated',()=>{
 const variable={...cost,variableAmount:true};
 const paused=monthChecklist([variable],'2026-12',[],[],[action('pause')]);
 assert.equal(paused.open.length,0);assert.equal(monthlyReview(paused).complete,true);assert.equal(monthlyReview(paused).difference,0);
 const covered=monthChecklist([variable],'2026-12',[],[],[action('credit','2026-12',200)]);
 assert.equal(covered.payments[0].estimated,true);assert.equal(monthlyReview(covered).complete,false);
});

test('switch cash comparisons use the resumed instalment and include the cost of leaving a paused plan',()=>{
 const planning={...readPlanningData({}),paymentAdjustments:[action('pause'),action('resume','2027-01',95,{recurring:true})]};
 const result=compareSwitch(input,planning,{costId:cost.id,newAmount:70,start:'2027-01-01',fee:0,overlapMonths:0},'2026-12-04');
 assert.equal(result.monthlySaving,25);assert.equal(result.firstYear,300);
});

test('fully paused undated monthly payments do not block payday planning, but a future partial debit still needs a date',()=>{
 const undated={...cost,nextDueDate:''};
 const paused={...action('pause'),date:null,anchor:null};
 const cash={balance:1000,asOf:'2026-12-04',payday:'2027-01-15',protected:0,everydayRemaining:100};
 assert.equal(paydayForecast([undated],cash,500,'2026-12-04',[],[],[paused]).missingDates,0);
 const credit={...action('credit','2026-12',100),date:null,anchor:null};
 assert.equal(paydayForecast([undated],cash,500,'2026-12-04',[],[],[credit]).missingDates,1);
});

test('confirming a lower tariff preserves earlier covered payments and allocates only the new future instalment',()=>{
 const c={...cost,nextDueDate:'2026-12-01'};
 const credit={...action('credit','2026-12',200),date:'2026-12-01',anchor:c.nextDueDate};
 const saving={id:'saving',costId:c.id,name:c.name,originalAmount:80,newAmount:60,frequency:'monthly',nextDueDate:c.nextDueDate,effectiveMonth:'2026-12',status:'planned'};
 const changed=confirmSavingsChange([c],[saving],saving,'2026-12-04',{...readPlanningData({}),paymentAdjustments:[credit]});
 const row=month=>monthChecklist(changed.costs,month,changed.planning.paidPayments,changed.planning.actualPayments,changed.planning.paymentAdjustments).payments[0];
 assert.equal(row('2026-12').cost.amount,0);assert.equal(row('2026-12').creditRemaining,120);
 assert.equal(row('2027-01').cost.amount,0);assert.equal(row('2027-01').creditRemaining,60);
 assert.equal(row('2027-02').cost.amount,0);assert.equal(row('2027-03').cost.amount,60);
 assert.equal(changed.costs[0].priceChanges.at(-1).to,60);
 assert.ok(readPlanningBackup(changed.planning));
});

test('a tariff changed after Austrian midnight does not reallocate the previous day credit',()=>{
 const previous=process.env.TZ;process.env.TZ='Europe/Vienna';
 try {
  const c={...cost,amount:60,nextDueDate:'2026-12-03',updatedAt:'2026-12-03T23:30:00Z',priceChanges:[{from:80,to:60,frequency:'monthly',changedAt:'2026-12-03T23:30:00Z'}]};
  const credit={...action('credit','2026-12',200),date:'2026-12-03',anchor:c.nextDueDate,createdAt:'2026-12-03T10:00:00Z'};
  const row=month=>monthChecklist([c],month,[],[],[credit]).payments[0];
  assert.equal(row('2026-12').creditRemaining,120);assert.equal(row('2027-01').creditRemaining,60);
 } finally {if(previous===undefined)delete process.env.TZ;else process.env.TZ=previous;}
});

test('credit-adjusted net invoices are not learned as a permanently lower variable plan',()=>{
 const c={...cost,variableAmount:true,nextDueDate:'2026-10-01'};
 const credit={...action('credit','2026-10',480),date:'2026-10-01',anchor:c.nextDueDate,createdAt:'2026-09-30T12:00:00Z'};
 const actualPayments=['2026-10','2026-11','2026-12'].map(month=>({costId:c.id,month,date:`${month}-01`,amount:20,plannedAmount:80,frequency:'monthly',anchor:c.nextDueDate,updatedAt:`${month}-02T12:00:00Z`}));
 assert.equal(variablePlanSuggestions([c],{...readPlanningData({}),paymentAdjustments:[credit],actualPayments},'2026-12-20').length,0);
 const paid=[{costId:c.id,month:'2026-12',date:'2026-12-01',amount:80,frequency:'monthly',anchor:c.nextDueDate,paidAt:'2026-12-02T12:00:00Z'}];
 const legacy=monthChecklist([c],'2026-12',paid,[],[credit]);assert.equal(legacy.payments[0].estimated,true);
});

test('resuming a skipped occurrence clears its skip; a later explicit skip can still override it',()=>{
 const skip=action('skip'),resume=action('resume','2026-12',65,{createdAt:'2026-12-05T12:00:00Z'});
 assert.equal(payment('2026-12',[skip,resume]).cost.amount,65);
 assert.equal(payment('2026-12',[skip,resume]).adjustment.status,'resumed');
 assert.equal(payment('2027-01',[skip,resume]).cost.amount,80);
 assert.equal(payment('2026-12',[skip,resume,{...skip,id:'skip-again',createdAt:'2026-12-06T12:00:00Z'}]).adjustment.status,'skipped');
});
test('undoing a skip restores the original invoice and credit allocation without deleting other instructions',()=>{
 const credit=action('credit','2026-12',100),skip=action('skip'),future=action('skip','2027-02');
 const actions=[credit,skip,future],original=structuredClone(actions),actual=[{costId:cost.id,month:'2026-12',date:'2026-12-10',frequency:cost.frequency,anchor:cost.nextDueDate,amount:90,plannedAmount:80,updatedAt:'2026-12-01T12:00:00Z'}];
 const next=withoutPaymentSkip(actions,payment('2026-12',actions,[],actual));
 assert.deepEqual(next,[credit,future]);assert.deepEqual(actions,original);
 assert.equal(payment('2026-12',next,[],actual).cost.amount,0);
 assert.equal(payment('2026-12',next,[],actual).creditRemaining,10);
 assert.equal(payment('2027-01',next,[],actual).cost.amount,70);
 assert.equal(payment('2027-02',next).adjustment.status,'skipped');
 assert.equal(payment('2026-12',withoutPaymentSkip([skip],payment('2026-12',[skip]))).cost.amount,80);
});
test('undo skip only removes matching occurrences, including weekly dates and undated bills',()=>{
 const weekly={...cost,frequency:'weekly',nextDueDate:'2026-12-03'};
 const base={...action('skip'),frequency:'weekly',anchor:weekly.nextDueDate,date:'2026-12-03'};
 const actions=[base,{...base,id:'second',date:'2026-12-10'},{...base,id:'other-cost',costId:'other'},{...base,id:'old-schedule',anchor:'2026-12-04'}];
 const row=monthChecklist([weekly],'2026-12',[],[],actions).payments[0];
 assert.deepEqual(withoutPaymentSkip(actions,row),actions.slice(1));
 const undated={...cost,nextDueDate:undefined},skip={...action('skip'),anchor:null,date:null};
 assert.deepEqual(withoutPaymentSkip([skip],monthChecklist([undated],'2026-12',[],[],[skip]).payments[0]),[]);
});
