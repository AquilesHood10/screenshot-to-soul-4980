import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
const sql=readFileSync('drizzle/migrations/0002_verified_initial_administrator.sql','utf8');
describe('Initial administrator security',()=>{
 it('only assigns the specified verified email',()=>{
  expect(sql).toMatch(/lower\(NEW\.email\)='aquiles\.hood@hitachienergy\.com' AND NEW\.email_confirmed_at IS NOT NULL/);
  expect(sql).toMatch(/AFTER INSERT OR UPDATE OF email_confirmed_at ON auth\.users/);
 });
 it('prevents anonymous and authenticated callers invoking the assignment',()=>{
  expect(sql).toContain('REVOKE EXECUTE ON FUNCTION public.assign_initial_administrator() FROM PUBLIC,anon,authenticated');
 });
});
