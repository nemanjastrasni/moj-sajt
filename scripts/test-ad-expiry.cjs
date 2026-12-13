/* eslint-disable @typescript-eslint/no-require-imports -- Pure calendar and renewal boundary tests. */
require('ts-node').register({transpileOnly:true,compilerOptions:{module:'CommonJS',moduleResolution:'Node'}})
const {test}=require('node:test'),assert=require('node:assert/strict')
const {adExpiryFilter,adExpiryCutoff,adExpiryInfo,adExpiryWhere,renewedAdEnd}=require('../lib/partnerAds/expiry.ts')
test('expiry labels distinguish exact expiry, today, tomorrow, upcoming dates and indefinite campaigns',()=>{
  const now=new Date('2026-12-13T22:30:00Z')
  assert.equal(adExpiryInfo(null,now).kind,'none')
  assert.equal(adExpiryInfo(now,now).text,'Istekla danas')
  assert.equal(adExpiryInfo('2026-12-13T22:59:00Z',now).text,'Ističe danas')
  assert.equal(adExpiryInfo('2026-12-13T23:30:00Z',now).text,'Ističe sutra')
  assert.equal(adExpiryInfo('2026-12-12T23:30:00Z',now).text,'Istekla danas')
  assert.equal(adExpiryInfo('2026-12-12T22:30:00Z',now).text,'Istekla juče')
  assert.equal(adExpiryInfo('2026-12-15T22:30:00Z',now).text,'Ističe za 2 dana')
})
test('the seven-day filter follows Serbian calendar dates across summer/winter time and has no overlap with expired',()=>{
  for(const [clock,cutoff]of [['2026-03-28T23:30:00Z','2026-04-05T22:00:00.000Z'],['2026-10-24T22:30:00Z','2026-11-01T23:00:00.000Z']]){
    const now=new Date(clock),until=adExpiryCutoff(now)
    assert.equal(until.toISOString(),cutoff)
    assert.deepEqual(adExpiryWhere('expiring',now),{endsAt:{gt:now,lt:until}})
    assert.deepEqual(adExpiryWhere('expired',now),{endsAt:{lte:now}})
    assert.equal(adExpiryInfo(new Date(until-1),now).kind,'soon')
    assert.equal(adExpiryInfo(until,now).kind,'later')
  }
  assert.deepEqual(adExpiryWhere('indefinite',new Date()),{endsAt:null})
  for(const value of ['bad','__proto__',[],null])assert.equal(adExpiryFilter(value),'all')
})
test('renewal adds the chosen days to an unexpired end, restarts an expired end from now and never shortens indefinite campaigns',()=>{
  const now=new Date('2026-12-13T12:00:00Z'),future=new Date('2028-12-13T14:20:00Z')
  assert.equal(renewedAdEnd(future,90,now).getTime(),future.getTime()+90*86400000)
  assert.equal(renewedAdEnd('2026-01-01T00:00:00Z',30,now).getTime(),now.getTime()+30*86400000)
  for(const value of [0,-1,1,31,90.5,'90',null,Infinity])assert.throws(()=>renewedAdEnd(future,value,now))
  assert.throws(()=>renewedAdEnd(null,90,now),/nema zakazan istek/)
})
