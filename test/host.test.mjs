import assert from 'node:assert/strict'
import test from 'node:test'
import { Config } from '../index.js'

test('Config declares a live sidebar-entry switch defaulting to true', { skip: Config === undefined && 'DSH installation roots are not discoverable in this shell' }, () => {
  assert.equal(typeof Config, 'function', 'the Host must expose schemastery Config when it is resolvable')
  const defaults = Config({})
  assert.equal(defaults.showSidebarEntry.get(), true)
  const hidden = Config({ showSidebarEntry: false })
  assert.equal(hidden.showSidebarEntry.get(), false)
  assert.equal(Config({ showSidebarEntry: true }).showSidebarEntry.get(), true)
})

test('Config keeps the field volatile so writes apply without remounting the plugin', { skip: Config === undefined && 'DSH installation roots are not discoverable in this shell' }, () => {
  const field = Config.dict.showSidebarEntry
  assert.equal(field.meta.volatile, true)
  assert.equal(field.meta.default, true)
  const json = Config.toJSON()
  assert.equal(json.refs['2'].meta.volatile, true)
  assert.equal(json.refs['2'].meta.default, true)
})
