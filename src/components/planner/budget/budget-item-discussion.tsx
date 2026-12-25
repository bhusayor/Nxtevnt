"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { localDecisionDate, recordEventDecision } from "@/lib/event-decisions";
import { updatePlannerEvent, type PlannerEvent } from "@/lib/planner-events";
import { usePlannerTeam } from "@/lib/planner-team";
import type { BudgetItem } from "@/lib/planner-budget";
import { ServiceDialog } from "../guest-services/service-ui";
export function BudgetItemDiscussion({event,item,onClose,onSaved}:{event:PlannerEvent;item:BudgetItem;onClose:()=>void;onSaved:()=>void}) {const [title,setTitle]=useState(`Discuss ${item.name}`),[note,setNote]=useState(""),[error,setError]=useState("");const author=usePlannerTeam().find(member=>member.isOwner)?.name||"Planner";return <ServiceDialog title="Discuss with client" description="Add a request to Notes & Decisions for this event." onClose={onClose}><form className="space-y-4" onSubmit={e=>{e.preventDefault();try{const id=crypto.randomUUID(),at=new Date().toISOString();updatePlannerEvent(event.id,current=>recordEventDecision(current,{id,title,category:"Budget",note,decidedBy:"client",method:"in-app",decidedOn:localDecisionDate()},author,at));onSaved();onClose();}catch(problem){setError(problem instanceof Error?problem.message:"Could not save the request.");}}}><Input label="What should you discuss?" value={title} maxLength={240} onChange={e=>setTitle(e.target.value)} required/><Textarea label="Note for the client" optional rows={4} maxLength={280} value={note} onChange={e=>setNote(e.target.value)}/><p className="text-sm text-text-secondary">This appears as pending with the client in Decisions.</p>{error&&<p role="alert" className="text-sm text-error">{error}</p>}<Button type="submit">Add to decisions</Button></form></ServiceDialog>;}
