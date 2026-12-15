import "server-only";

import { getFilms } from "@/lib/server/catalog";
import { slugifyName } from "@/lib/format";
import type { Film, PersonRole, PersonSummary } from "@/lib/types";

export interface PersonRecord extends PersonSummary {
  films: Film[];
}

interface MutablePerson {
  name: string;
  roles: Set<PersonRole>;
  films: Film[];
}

async function buildRegistry(): Promise<Map<string, MutablePerson>> {
  const films = await getFilms();
  const registry = new Map<string, MutablePerson>();

  const add = (name: string, role: PersonRole, film: Film) => {
    const clean = name.trim();
    if (!clean) return;
    const slug = slugifyName(clean);
    if (!slug) return;
    const existing = registry.get(slug);
    if (existing) {
      existing.roles.add(role);
      if (!existing.films.some((candidate) => candidate.slug === film.slug)) {
        existing.films.push(film);
      }
      return;
    }
    registry.set(slug, { name: clean, roles: new Set([role]), films: [film] });
  };

  for (const film of films) {
    add(film.director, "Director", film);
    for (const member of film.cast) add(member, "Cast", film);
  }
  return registry;
}

export async function getPeople(): Promise<PersonSummary[]> {
  const registry = await buildRegistry();
  return [...registry.entries()]
    .map(([slug, person]) => ({
      slug,
      name: person.name,
      roles: [...person.roles].sort((a, b) => (a === "Director" ? -1 : 1)),
      filmSlugs: person.films.map((film) => film.slug),
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export async function getPerson(slug: string): Promise<PersonRecord | undefined> {
  const registry = await buildRegistry();
  const person = registry.get(slug);
  if (!person) return undefined;
  return {
    slug,
    name: person.name,
    roles: [...person.roles].sort((a, b) => (a === "Director" ? -1 : 1)),
    filmSlugs: person.films.map((film) => film.slug),
    films: person.films,
  };
}
