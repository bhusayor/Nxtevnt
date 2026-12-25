import type { Metadata } from "next";
import { QuoteRequestBriefPage } from "@/components/planner/budget/quote-request-brief-page";
export const metadata:Metadata={title:"Quote request | NXTEVNT",robots:{index:false,follow:false},referrer:"no-referrer"};
export default function Page(){return <QuoteRequestBriefPage/>;}
