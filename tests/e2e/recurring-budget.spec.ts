import { expect, test } from '@playwright/test';
import { homeWorkspace, planningPeriod } from './home-navigation';

for (const locale of ['de','en']) test(`recurring budget extras persist without changing salary or cash ${locale}`,async({page},info)=>{
  const de=locale==='de',t=(a:string,b:string)=>de?a:b;
  await page.clock.setFixedTime(new Date('2026-12-04T12:00:00Z'));
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto(de?'/de/zuhause':'/home');
  await page.getByRole('button',{name:t('Zuhause erstellen','Create my home'),exact:true}).click();
  await page.evaluate(()=>{
    const p=JSON.parse(localStorage.getItem('eavesence-home-profile-v1')!);
    Object.assign(p,{incomeAmount:2400,incomeFrequency:'monthly',incomeDeferred:false,variableMonthly:500,goalMonthly:100,overviewReviewed:true,backupReminderDismissed:true,
      incomeExtras:[{id:'13',kind:'salary13',amount:2400,month:6},{id:'14',kind:'salary14',amount:2400,month:11},{id:'once',kind:'bonus',amount:600,month:12,year:2026}],
      planning:{cash:{balance:1000,asOf:'2026-12-04',payday:'2026-12-25',protected:0,everydayRemaining:0}}});
    localStorage.setItem('eavesence-home-profile-v1',JSON.stringify(p));
    localStorage.setItem('eavesence-home-costs-v1',JSON.stringify([{id:'rent',name:'Rent',amount:800,category:'housing',frequency:'monthly',nextDueDate:'2026-12-05',updatedAt:'2026-12-04T12:00:00Z'}]));
  });
  await page.reload();await homeWorkspace(page,'plan');await planningPeriod(page,'budget');
  const choice=page.getByRole('checkbox',{name:t('Wiederkehrende Sonderzahlungen berücksichtigen','Include recurring salary extras')});
  const total=page.locator('[data-budget-live-preview] .planning-budget-total');
  await expect(choice).not.toBeChecked();await expect(total).toContainText(t('1.100,00','1,100.00'));
  // Storage failure must neither enable the option nor change the calculation.
  await page.evaluate(()=>{
    const original=Storage.prototype.setItem;
    (window as unknown as {restoreBudgetStorage:()=>void}).restoreBudgetStorage=()=>{Storage.prototype.setItem=original;};
    Storage.prototype.setItem=function(key,value){if(key==='eavesence-home-profile-v1')throw new Error('test storage full');return original.call(this,key,value);};
  });
  await choice.click();await expect(page.locator('[data-budget-extras] [role=alert]')).toBeVisible();
  await expect(choice).not.toBeChecked();await expect(total).toContainText(t('1.100,00','1,100.00'));
  await page.evaluate(()=>(window as unknown as {restoreBudgetStorage:()=>void}).restoreBudgetStorage());
  await choice.click();await expect(choice).toBeChecked();
  await expect(total).toContainText(t('1.500,00','1,500.00'));
  await expect(page.locator('[data-budget-extra-amount]')).toContainText(t('400,00','400.00'));
  await expect(page.locator('[data-budget-live-preview]')).toContainText(t('1.400,00','1,400.00'));
  const profile=await page.evaluate(()=>JSON.parse(localStorage.getItem('eavesence-home-profile-v1')!));
  expect(profile.incomeAmount).toBe(2400);expect(profile.planning.cash.balance).toBe(1000);
  expect(profile.planning.includeRecurringExtrasInBudget).toBe(true);
  await page.reload();await homeWorkspace(page,'plan');await planningPeriod(page,'budget');
  await expect(choice).toBeChecked();await expect(total).toContainText(t('1.500,00','1,500.00'));
  await page.screenshot({fullPage:true,path:info.outputPath(`recurring-budget-${locale}.png`)});
  await choice.click();await expect(total).toContainText(t('1.100,00','1,100.00'));
  // A preference retained from earlier must not count extras twice for annual income.
  await page.evaluate(()=>{const p=JSON.parse(localStorage.getItem('eavesence-home-profile-v1')!);p.incomeAmount=33600;p.incomeFrequency='yearly';p.planning.includeRecurringExtrasInBudget=true;localStorage.setItem('eavesence-home-profile-v1',JSON.stringify(p));});
  await page.reload();await homeWorkspace(page,'plan');await planningPeriod(page,'budget');
  await expect(choice).toHaveCount(0);await expect(page.locator('[data-budget-extra-amount]')).toHaveCount(0);
  await expect(total).toContainText(t('1.500,00','1,500.00'));
});
