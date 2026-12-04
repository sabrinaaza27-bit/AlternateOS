import { describe,it,expect } from 'vitest';
import { supabasePoolConfig } from '../../packages/database/src/supabase.ts';

const ref='jgzhfjrlefbswpnqmcvj';
const config=(url:string)=>supabasePoolConfig({SUPABASE_PROJECT_REF:ref,SUPABASE_DATABASE_URL:url});
describe('server-only Supabase connection boundary',()=>{
  it('binds pooler credentials to the selected project and enforces verified TLS',()=>{
    const value=config(`postgres://postgres.${ref}:synthetic-password@aws-0-ap-northeast-1.pooler.supabase.com:5432/postgres?sslmode=require`);
    expect(value.ssl).toMatchObject({rejectUnauthorized:true});expect(value.ssl).toHaveProperty('ca');expect(value.max).toBe(3);expect(value.connectionTimeoutMillis).toBe(8000);
    expect(value).not.toHaveProperty('connectionString');
  });
  it('supports the matching direct endpoint without exposing URL TLS overrides',()=>{
    const value=config(`postgresql://alternateos_app:synthetic-password@db.${ref}.supabase.co:5432/postgres?sslrootcert=untrusted&sslmode=verify-full`);
    expect(value.host).toBe(`db.${ref}.supabase.co`);expect(value.ssl).toMatchObject({rejectUnauthorized:true});expect(value.ssl).toHaveProperty('ca');
  });
  it.each([
    'postgres://postgres.wrongproject:synthetic-password@aws-0-ap-northeast-1.pooler.supabase.com:5432/postgres',
    `postgres://postgres.${ref}:synthetic-password@localhost:5432/postgres`,
    `postgres://postgres.${ref}:synthetic-password@aws-0-ap-northeast-1.pooler.supabase.com.attacker.test:5432/postgres`,
    `https://postgres.${ref}:synthetic-password@db.${ref}.supabase.co/postgres`,
    `postgres://postgres.${ref}:synthetic-password@db.${ref}.supabase.co/postgres?sslmode=disable`,
    `postgres://postgres.${ref}@db.${ref}.supabase.co/postgres`,
  ])('rejects unrelated endpoints, missing secrets or disabled TLS: %s',url=>{expect(()=>config(url)).toThrow();});
  it('does not include secrets in configuration errors',()=>{
    try{config('postgres://user:private-test-secret@attacker.test/postgres');}catch(e){expect(String(e)).not.toContain('private-test-secret');}
  });
});
