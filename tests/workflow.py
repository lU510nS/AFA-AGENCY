"""Run only against a fresh, disposable local PostgreSQL demo."""
import requests,sys,os,secrets
base='http://127.0.0.1:8081/api/v1/'
def init(u=None,pw=None):
 s=requests.Session();s.trust_env=False
 s.headers['Accept']='application/json'
 r=s.get(base+'catalog').json()
 assert r['demo']
 s.headers['X-CSRF-TOKEN']=r['csrf']
 if u:
  a=post(s,'login',username=u,password=pw or accounts[u])
  s.headers['X-CSRF-TOKEN']=a['csrf']
 return s
def post(s,path,expected=200,files=None,**kw):
 r=s.post(base+path,data=kw,files=files)
 assert r.status_code==expected,(path,r.status_code,r.text[:220])
 return r.json()
def add(s,t,**d):return post(s,'data/'+t,**d)['id']
def dash(s):return s.get(base+'dashboard').json()
accounts={line.split()[3]:line.strip().split()[-1] for line in open(sys.argv[1]) if 'Simpan login' in line}
guest=init()
assert guest.get(base+'dashboard').status_code==401
post(guest,'booking',id=1,jumlah=1,harga=28900000,berangkat=guest.get(base+'catalog').json()['items'][0]['berangkat'])
assert guest.get(base+'catalog').json()['items'][0]['terisi']==0
a,j,s,o=[init(u) for u in ['admin','jamaah','staf','pimpinan']]
assert 'akun' not in dash(o) and 'pembayaran' not in dash(s)
post(s,'data/akun',403);post(o,'data/pendaftaran',403)
print('PASS booking, login, roles')
pw=secrets.token_hex(12)
post(guest,'register',username='user2',password=pw,password_confirmation=pw,email='demo@example.org')
other=init('user2',pw)
account=next(x for x in dash(a)['akun'] if x['username']=='jamaah')
m=add(a,'jamaah',akun_id=account['id'],nama='Jamaah Simulasi',kontak='demo',nik='1111111111111111')
reg=add(a,'pendaftaran',jamaah_id=m,jadwal_id=1)
post(a,'data/pendaftaran',409,jamaah_id=m,jadwal_id=1)
assert len(dash(j)['pendaftaran'])==1 and not dash(other)['pendaftaran']
def proof():return {'file':('demo.pdf',b'%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n%%EOF','application/pdf')}
doc=add(j,'dokumen',pendaftaran_id=reg,jenis='ktp',files=proof(),kontak='Kontak Uji',alamat='Simulasi')
assert dash(j)['pendaftaran'][0]['kontak']=='Kontak Uji'
for client,code in [(j,200),(other,403),(s,403),(o,403),(a,200)]:
 assert client.get(base+'file/dokumen/'+str(doc)).status_code==code
add(a,'verifikasi',dokumen_id=doc,hasil='revisi',catatan='Buram')
doc=add(j,'dokumen',pendaftaran_id=reg,jenis='ktp',files=proof())
add(a,'verifikasi',dokumen_id=doc,hasil='sesuai')
add(a,'pendaftaran/'+str(reg),status='disetujui')
print('PASS registration, duplicates, document authorization and revision')
p=add(j,'pembayaran',pendaftaran_id=reg,jenis='dp',nominal=2000000,files=proof())
add(a,'pembayaran/'+str(p),status='sah')
assert dash(o)['pembayaran'][0]['status']=='sah'
add(s,'kesiapan',pendaftaran_id=reg,manasik_pada='2026-12-30')
add(a,'pemeriksaan',pendaftaran_id=reg,tanggal='2025-01-01',hasil='layak')
add(a,'pegawai',nama='Demo',nomor='PG01',jabatan='Staf',kontak='Demo',status='aktif')
v=add(a,'vendor',nama='Demo',kode='V01',layanan='Hotel',kontak='Demo',status='aktif')
pak=add(a,'paket',nama='Paket Uji',kode='UJI',kategori='umrah',harga=10000000,status='aktif')
add(a,'paket_vendor',paket_id=pak,vendor_id=v,layanan='Hotel')
add(a,'jadwal',paket_id=pak,berangkat='2030-01-10',pulang='2030-01-20',kuota=10,status='buka')
add(a,'akun',username='demo3',email='test@example.org',password=pw,peran_id=3,status='aktif')
post(other,'logout')
assert other.get(base+'dashboard').status_code==401
print('PASS payment, readiness, staff, vendor, package, quota, accounts, logout')
