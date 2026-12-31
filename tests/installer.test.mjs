import test from 'node:test'
import assert from 'node:assert/strict'
import {endpoint} from '../server/installer.mjs'
const sample='postgresql://postgres.projectref:[YOUR-PASSWORD]@aws-0-ap-southeast-1.pooler.supabase.com:5432/postgres'
test('Koneksi Session pooler dan karakter khusus',()=>{
 const pw='a$:@/ ?#"%!\\'
 const u=new URL(endpoint(sample,pw))
 assert.equal(decodeURIComponent(u.password),pw)
 assert.equal(u.username,'postgres.projectref')
 assert.equal(u.hostname,'aws-0-ap-southeast-1.pooler.supabase.com')
 assert.equal(u.port,'5432')
})
test('Tolak REST, host salah, transaksi, sandi kosong',()=>{
 for(const value of ['https://example.supabase.co',sample.replace('5432','6543'),sample.replace('supabase.com','example.org')])assert.throws(()=>endpoint(value,'mock'))
 assert.throws(()=>endpoint(sample,''))
})
