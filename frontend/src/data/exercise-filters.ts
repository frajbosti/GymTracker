import type { CatalogExercise } from '../api/programs';

// An empty value means "All" for a filter and "no search" for the search text.
export interface ExerciseFilters { search: string; muscleGroup: string; equipment: string }

export function filterExercises(catalog: CatalogExercise[], { search, muscleGroup, equipment }: ExerciseFilters): CatalogExercise[] {
  const text = search.toLowerCase();
  return catalog.filter(item =>
    item.name.toLowerCase().includes(text) &&
    (!muscleGroup || item.muscleGroup === muscleGroup) &&
    (!equipment || item.equipment === equipment));
}

export function filterOptions(catalog: CatalogExercise[], field: 'muscleGroup' | 'equipment'): string[] {
  return [...new Set(catalog.map(item => item[field]))].sort((a, b) => a.localeCompare(b));
}
