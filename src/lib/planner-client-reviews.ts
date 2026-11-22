"use client";
import { readBusinessWorkspace, updateBusinessWorkspace, type ReviewRequest } from "./planner-business-workspace";
import { updatePlannerProfile } from "./planner-business";
export function createClientReviewRequest(clientId: string, clientName: string, eventId: string) {
  if (!clientId || !clientName.trim()) throw Error("Choose a client for this review request.");
  const existing = readBusinessWorkspace().reviewRequests.find(request => request.clientId === clientId && request.eventId === eventId && !request.submittedAt);
  if (existing) return existing;
  const request: ReviewRequest = { id: crypto.randomUUID(), token: crypto.randomUUID(), clientId, clientName: clientName.trim(), eventId, createdAt: new Date().toISOString() };
  updateBusinessWorkspace(store => ({ ...store, reviewRequests: [...store.reviewRequests, request] })); return request;
}
export function submitClientReview(token: string, rating: number, body: string) {
  const request = readBusinessWorkspace().reviewRequests.find(request => request.token === token);
  if (!request || request.submittedAt) throw Error("This review link is closed.");
  if (!Number.isInteger(rating) || rating < 1 || rating > 5 || body.trim().length < 5 || body.length > 4000) throw Error("Choose 1–5 stars and write a review of 5–4,000 characters.");
  const at = new Date().toISOString(), id = `client-review:${request.id}`;
  updatePlannerProfile(profile => profile.reviews.some(review => review.id === id) ? profile : { ...profile, reviews: [...profile.reviews, { id, author: request.clientName, rating, body: body.trim(), createdAt: at }] });
  updateBusinessWorkspace(store => ({ ...store, reviewRequests: store.reviewRequests.map(row => row.id === request.id ? { ...row, rating, body: body.trim(), submittedAt: at } : row) }));
}
