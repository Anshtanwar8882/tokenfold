import {test} from 'node:test'
import assert from 'node:assert/strict'
import {estimate,example} from './src/engine.ts'
const run = changes=>estimate({...example,...changes})
test('standard text rates',()=>assert.equal(run({}).current,640))
test('empty traffic',()=>assert.equal(run({requests:0}).annual,0))
test('no batching',()=>assert.equal(run({batch:0}).saved,0))
test('full batch',()=>assert.equal(run({batch:100}).monthly,320))
test('commitment excludes savings already claimed',()=>assert.equal(run({batch:100,committed:true}).monthly,256))
test('annual savings',()=>assert.equal(run({}).annual,1536))
test('invalid share',()=>assert.throws(()=>run({batch:101})))
test('invalid volume',()=>assert.throws(()=>run({requests:-1})))
