import type { PayrollPayment } from "./planner-payroll";
import type { PlannerTeamMember } from "./planner-team";
import type { StaffDetail } from "./planner-business-workspace";

/** Preview content only, never inserted into the payment ledger or included in totals. */
export function payrollHistoryExamples(member:PlannerTeamMember,detail:StaffDetail|undefined,today:string):PayrollPayment[] {
  if (!member.id.startsWith("business-demo:staff-") || !detail?.salary || detail.payroll?.status==="invited") return [];
  const now=new Date(`${today.slice(0,7)}-01T12:00:00Z`);
  return [1,2,3].map((offset)=>{
    const date=new Date(now);date.setUTCMonth(date.getUTCMonth()-offset);date.setUTCDate(28);
    return {id:`example:${member.id}:${offset}`,memberId:member.id,name:member.name,date:date.toISOString().slice(0,10),amount:detail.salary,currency:detail.currency,kind:"Salary",method:"Bank transfer",reference:`EXAMPLE-${offset}`,note:`${date.toLocaleDateString("en-GB",{month:"long",timeZone:"UTC"})} salary`};
  });
}
