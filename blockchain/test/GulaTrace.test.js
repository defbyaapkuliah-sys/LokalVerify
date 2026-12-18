const { expect } = require('chai')
const { ethers } = require('hardhat')
const h = (s) => ethers.id(s)
describe('GulaTrace', () => {
  let c, admin, prod, insp, v1, v2, other, now
  beforeEach(async () => {
    ;[admin, prod, insp, v1, v2, other] = await ethers.getSigners()
    c = await ethers.deployContract('GulaTrace')
    for (const [s, r] of [[prod, 1], [insp, 2], [v1, 3], [v2, 3]]) await c.setRole(s.address, r)
    now = (await ethers.provider.getBlock('latest')).timestamp
    await c.connect(prod).registerBatch('LV-1', h('asal'), h('dok'), now - 10)
  })
  it('hanya produsen yang boleh membuat batch', async () => {
    await expect(c.connect(other).registerBatch('LV-2', h('a'), h('d'), now - 10)).to.be.revertedWith('Peran tidak sesuai')
  })
  it('batch duplikat ditolak', async () => {
    await expect(c.connect(prod).registerBatch('LV-1', h('a'), h('d'), now - 10)).to.be.revertedWith('Batch sudah terdaftar')
  })
  it('validator tidak boleh menyahkan sebelum diperiksa', async () => {
    await expect(c.connect(v1).validateBatch('LV-1', true, h('n'))).to.be.revertedWith('Batch belum diperiksa')
  })
  it('dua pengesahan -> Verified, dan satu validator hanya satu suara', async () => {
    await c.connect(insp).recordInspection('LV-1', h('hasil'))
    await c.connect(v1).validateBatch('LV-1', true, h('n'))
    await expect(c.connect(v1).validateBatch('LV-1', true, h('n'))).to.be.revertedWith('Validator sudah memberi suara')
    expect((await c.getBatch('LV-1')).status).to.equal(1) // masih Inspected (baru 1 suara)
    await c.connect(v2).validateBatch('LV-1', true, h('n'))
    expect((await c.getBatch('LV-1')).status).to.equal(2) // Verified
  })
  it('beda pendapat -> Disputed, admin menyelesaikan', async () => {
    await c.connect(insp).recordInspection('LV-1', h('hasil'))
    await c.connect(v1).validateBatch('LV-1', true, h('n'))
    await c.connect(v2).validateBatch('LV-1', false, h('n'))
    expect((await c.getBatch('LV-1')).status).to.equal(3)
    await expect(c.connect(v1).resolveDispute('LV-1', true)).to.be.revertedWith('Peran tidak sesuai')
    await c.connect(admin).resolveDispute('LV-1', false)
    expect((await c.getBatch('LV-1')).status).to.equal(4)
  })
})
