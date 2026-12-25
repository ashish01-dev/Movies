import type { Film } from "@/lib/types";

/**
 * Removes detail-only metadata from lists passed to client components.
 * Cards and filters keep the fields they need; title pages and the modal
 * hydrate their full detail independently.
 */
export function withoutDetailPayload(film: Film): Film {
  const result = { ...film };
  delete result.longSynopsis;
  delete result.reviews;
  delete result.videos;
  delete result.recommendations;
  delete result.tmdbCollection;
  delete result.providers;
  delete result.castDetails;
  delete result.seasonDetails;
  delete result.productionCompanies;
  delete result.networks;
  delete result.budget;
  delete result.awards;
  return result;
}

export function withoutDetailPayloads(films: Film[]): Film[] {
  return films.map(withoutDetailPayload);
}
