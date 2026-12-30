import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
const client = readFileSync(join(root, 'client.js'), 'utf8')

test('the client module registers under the package name', () => {
  const id = /window\.__ModuleLoader__\.load\(\{\s*id:\s*'([^']+)'/.exec(client)?.[1]
  assert.equal(id, pkg.name, 'client module id must equal package.json name, or the host serves it under a key the browser never asks for')
})

test('the client config card key equals the package name', () => {
  const key = /const PACKAGE = '([^']+)'/.exec(client)?.[1]
  assert.equal(key, pkg.name, 'the plugins.bundle.config slot is keyed by the bundle package name')
})

test('the bundle patch inserts the package by its own name', () => {
  const patch = readFileSync(join(root, 'cordis.patch.yml'), 'utf8')
  assert.match(patch, new RegExp(`name:\\s*'?${pkg.name.replace('/', '\\/')}'?\\s*$`, 'm'))
})
