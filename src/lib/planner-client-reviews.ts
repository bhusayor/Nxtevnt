"use client";
import { readBusinessWorkspace, updateBusinessWorkspace, type ReviewRequest } from "./planner-business-workspace";
import { updatePlannerProfile } from "./planner-business";
import { getPlannerEventById } from "./planner-events";
import { profileEventType, reviewCriteria, type ProfileReview, type ReviewRatings } from "./planner-profile-types";

export function updateClientReview(id: string, change: Partial<Pick<ProfileReview, "reply" | "status" | "disputeReason">>) {
  updatePlannerProfile(profile => {
    if (!profile.reviews.some(review => review.id === id)) throw Error("This review is no longer available.");
    return { ...profile, reviews: profile.reviews.map(review => review.id === id ? { ...review, ...change } : review) };
  });
}
export function createClientReviewRequest(clientId: string, clientName: string, eventId: string) {
  if (!clientId || !clientName.trim()) throw Error("Choose a client for this review request.");
  const existing = readBusinessWorkspace().reviewRequests.find(request => request.clientId === clientId && request.eventId === eventId && !request.submittedAt);
  if (existing) return existing;
  const request: ReviewRequest = { id: crypto.randomUUID(), token: crypto.randomUUID(), clientId, clientName: clientName.trim(), eventId, createdAt: new Date().toISOString() };
  updateBusinessWorkspace(store => ({ ...store, reviewRequests: [...store.reviewRequests, request] })); return request;
}
export function submitClientReview(token: string, rating: number, body: string, ratings?: ReviewRatings, services: string[] = []) {
  const request = readBusinessWorkspace().reviewRequests.find(request => request.token === token);
  if (!request || request.submittedAt) throw Error("This review link is closed.");
  if (!Number.isInteger(rating) || rating < 1 || rating > 5 || body.trim().length < 5 || body.length > 4000) throw Error("Choose 1–5 stars and write a review of 5–4,000 characters.");
  if (ratings && reviewCriteria.some(criterion => !Number.isInteger(ratings[criterion]) || ratings[criterion] < 1 || ratings[criterion] > 5)) throw Error("Choose 1–5 stars for each rating.");
  const at = new Date().toISOString(), id = `client-review:${request.id}`;
  const event = request.eventId ? getPlannerEventById(request.eventId) : undefined;
  const score = ratings ? reviewCriteria.reduce((total, criterion) => total + ratings[criterion], 0) / reviewCriteria.length : rating;
  updatePlannerProfile(profile => profile.reviews.some(review => review.id === id) ? profile : {
    ...profile, reviews: [...profile.reviews, { id, author: request.clientName, rating: score, body: body.trim(), createdAt: at, status: "Pending", ratings, services: [...new Set(services.map(service => service.trim()).filter(Boolean))].slice(0, 12), eventId: event?.id, eventDate: event?.date, eventName: event?.name, eventType: profileEventType(event?.eventTypeCategory ?? event?.type) }],
  });
  updateBusinessWorkspace(store => ({ ...store, reviewRequests: store.reviewRequests.map(row => row.id === request.id ? { ...row, rating: score, body: body.trim(), submittedAt: at } : row) }));
}
