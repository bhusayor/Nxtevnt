"use client";

import { useState } from "react";
import { ShareNetwork, BookOpenText, Pencil, Plus, Trash2 } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { DeleteConfirmation } from "@/components/ui/delete-confirmation";
import { nimiDate, saveNimiFact, updateNimiPreferences, type NimiFact, type NimiPreferences } from "@/lib/nimi-preferences";
import { ServiceDialog } from "../guest-services/service-ui";
import { NimiCard, NimiEmpty, NimiIconButton, type NimiCommit } from "./nimi-settings-ui";

export function NimiKnowledgeSettings({settings,commit}:{settings:NimiPreferences;commit:NimiCommit}) {
 const [editing,setEditing]=useState<{value?:NimiFact}>(),[deleting,setDeleting]=useState<NimiFact>();
 return <><NimiCard title="Things Nimi knows" description={`${settings.facts.length} of 20`} icon={<BookOpenText />} action={<Button size="sm" leadingIcon={<Plus className="size-4" />} disabled={settings.facts.length>=20} onClick={()=>setEditing({})}>Add to Nimi’s knowledge</Button>}><p className="text-sm leading-6 text-text-secondary">Your preferences, planning rules and useful details — only what you tell Nimi to keep. Nothing is learned in the background.</p></NimiCard>
  <NimiCard>
   {settings.facts.length?<ul className="divide-y divide-border-subtle">{settings.facts.map(fact=><li key={fact.id} className="flex items-start gap-3 py-4 first:pt-0 last:pb-0"><div className="min-w-0 flex-1"><p className="whitespace-pre-wrap break-words text-base leading-7">{fact.text}</p><p className="mt-1 text-sm text-text-tertiary">{fact.source||"You told me"}{fact.createdAt?` · ${nimiDate(fact.createdAt)}`:""}{fact.updatedAt?` · Edited ${nimiDate(fact.updatedAt)}`:""}</p></div><div className="flex"><NimiIconButton label={`Edit fact: ${fact.text}`} onClick={()=>setEditing({value:fact})}><Pencil /></NimiIconButton><NimiIconButton label={`Delete fact: ${fact.text}`} destructive onClick={()=>setDeleting(fact)}><Trash2 /></NimiIconButton></div></li>)}</ul>:<NimiEmpty>Add your style preferences, working hours or details you often repeat.</NimiEmpty>}
  </NimiCard>
  <NimiCard title="Team sharing" icon={<ShareNetwork />}><Switch label="Share with my team" description="Your staff’s Nimi uses these lines. They can read them, not change them." checked={settings.shareFacts} onCheckedChange={shareFacts=>commit(()=>updateNimiPreferences(current=>({...current,shareFacts})))} /></NimiCard>
  {editing&&<FactEditor key={editing.value?.id??"new"} fact={editing.value} onClose={()=>setEditing(undefined)} onSaved={()=>{setEditing(undefined);commit(()=>{},"Fact saved.");}} />}
  <DeleteConfirmation open={Boolean(deleting)} onOpenChange={open=>{if(!open)setDeleting(undefined);}} title="Remove this fact?" description="Nimi will no longer use this fact. Existing notes and messages stay unchanged." onConfirm={()=>{if(!deleting)return false;updateNimiPreferences(current=>({...current,facts:current.facts.filter(fact=>fact.id!==deleting.id)}));commit(()=>{},"Fact removed.");}} />
 </>;
}
function FactEditor({fact,onClose,onSaved}:{fact?:NimiFact;onClose:()=>void;onSaved:()=>void}) {const [text,setText]=useState(fact?.text??""),[error,setError]=useState("");return <ServiceDialog title={fact?"Edit fact":"Add a fact"} onClose={onClose} footer={<div className="flex justify-end gap-2"><Button variant="outline" onClick={onClose}>Cancel</Button><Button type="submit" form="nimi-fact-form">Save fact</Button></div>}><form id="nimi-fact-form" onSubmit={e=>{e.preventDefault();try{saveNimiFact({id:fact?.id??crypto.randomUUID(),text});onSaved();}catch(problem){setError(problem instanceof Error?problem.message:"Couldn’t save.");}}}><Textarea autoFocus label="What should Nimi remember?" value={text} required maxLength={1000} rows={5} placeholder="e.g. Keep vendor calls between 9 AM and 5 PM." onChange={e=>setText(e.target.value)} />{error&&<p role="alert" className="mt-3 text-sm text-error">{error}</p>}</form></ServiceDialog>;}

export { NimiSendSettings } from "./nimi-send-settings";
