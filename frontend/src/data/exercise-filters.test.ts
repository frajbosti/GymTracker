import { expect, it } from 'vitest';
import type { CatalogExercise } from '../api/programs';
import { filterExercises, filterOptions, type ExerciseFilters } from './exercise-filters';

const exercise = (id: string, name: string, muscleGroup: string, equipment: string): CatalogExercise => ({ id, name, muscleGroup, equipment, isActive: true });
const bench = exercise('bench', 'Bench press', 'Chest', 'Barbell');
const fly = exercise('fly', 'Cable fly', 'Chest', 'Cable');
const squat = exercise('squat', 'Squat', 'Legs', 'Barbell');
const catalog = [squat, bench, fly];
const all: ExerciseFilters = { search: '', muscleGroup: '', equipment: '' };
const ids = (filters: Partial<ExerciseFilters>) => filterExercises(catalog, { ...all, ...filters }).map(item => item.id);

it('returns the whole catalog in its original order when no filter is set', () => {
  expect(ids({})).toEqual(['squat', 'bench', 'fly']);
});
it('searches the name regardless of letter case', () => {
  expect(ids({ search: 'press' })).toEqual(['bench']);
  expect(ids({ search: 'BENCH PRESS' })).toEqual(['bench']);
  expect(ids({ search: 'a' })).toEqual(['squat', 'fly']);
});
it('searches only the name, not the muscle group or equipment', () => {
  expect(ids({ search: 'chest' })).toEqual([]);
  expect(ids({ search: 'barbell' })).toEqual([]);
});
it('filters by the exact muscle group and equipment', () => {
  expect(ids({ muscleGroup: 'Chest' })).toEqual(['bench', 'fly']);
  expect(ids({ equipment: 'Barbell' })).toEqual(['squat', 'bench']);
  expect(ids({ muscleGroup: 'chest' })).toEqual([]);
  expect(ids({ muscleGroup: 'Che' })).toEqual([]);
});
it('combines search, muscle group and equipment', () => {
  expect(ids({ muscleGroup: 'Chest', equipment: 'Barbell' })).toEqual(['bench']);
  expect(ids({ search: 'fly', muscleGroup: 'Chest', equipment: 'Cable' })).toEqual(['fly']);
  expect(ids({ search: 'squat', muscleGroup: 'Chest' })).toEqual([]);
});
it('returns an empty list when nothing matches and for an empty catalog', () => {
  expect(ids({ search: 'deadlift' })).toEqual([]);
  expect(filterExercises([], { ...all, search: 'press' })).toEqual([]);
});
it('does not change the catalog it filters', () => {
  const copy = [...catalog];
  filterExercises(catalog, { ...all, muscleGroup: 'Legs' });
  expect(catalog).toEqual(copy);
});
it('lists unique options in alphabetical order', () => {
  expect(filterOptions(catalog, 'muscleGroup')).toEqual(['Chest', 'Legs']);
  expect(filterOptions(catalog, 'equipment')).toEqual(['Barbell', 'Cable']);
  expect(filterOptions([], 'equipment')).toEqual([]);
});
