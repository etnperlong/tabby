#!/usr/bin/env node
import sh from 'shelljs'
import path from 'node:path'
import fs from 'node:fs'
import log from 'npmlog'
import * as childProcess from 'child_process'
import * as semver from 'semver'

import * as url from 'url'
const __dirname = url.fileURLToPath(new URL('.', import.meta.url))

// Derive version using the same logic as vars.mjs but without requiring keygenConfig
let version = childProcess.execSync('git describe --tags', { encoding: 'utf-8' })
version = version.substring(1).trim()
version = version.replace('-', '-c')
if (version.includes('-c')) {
    version = semver.inc(version, 'prepatch').replace('-0', `-nightly.${process.env.REV ?? 0}`)
}

// Each entry: { name: output dir name, dir: source directory }
// 'web' is the source dir for tabby-web-container (built by the root yarn build)
const packages = [
    { name: 'tabby-community-color-schemes', dir: 'tabby-community-color-schemes' },
    { name: 'tabby-core',                    dir: 'tabby-core' },
    { name: 'tabby-serial',                  dir: 'tabby-serial' },
    { name: 'tabby-settings',               dir: 'tabby-settings' },
    { name: 'tabby-ssh',                     dir: 'tabby-ssh' },
    { name: 'tabby-telnet',                  dir: 'tabby-telnet' },
    { name: 'tabby-terminal',               dir: 'tabby-terminal' },
    { name: 'tabby-web',                     dir: 'tabby-web' },
    { name: 'tabby-web-container',           dir: 'web' },
    { name: 'tabby-web-demo',               dir: 'tabby-web-demo' },
]

const root = path.resolve(__dirname, '..')
const outBase = path.join(root, 'app-dist', version)

log.info('build-web-packages', `version: ${version}`)
log.info('build-web-packages', `output:  ${outBase}`)

// Optionally trigger a full build first (pass --build to enable)
if (process.argv.includes('--build')) {
    log.info('build', 'running yarn build at project root...')
    sh.cd(root)
    sh.exec('yarn build', { fatal: true })
}

for (const { name, dir } of packages) {
    const pkgDir = path.join(root, dir)

    if (!fs.existsSync(pkgDir)) {
        log.warn('skip', `${name} (${dir}) — directory not found, skipping`)
        continue
    }

    // Copy artifacts
    const destDir = path.join(outBase, name)
    sh.mkdir('-p', destDir)

    // dist/
    const distSrc = path.join(pkgDir, 'dist')
    if (fs.existsSync(distSrc)) {
        sh.cp('-r', distSrc, destDir)
    } else {
        log.warn('copy', `${name}/dist not found, skipping`)
    }

    // package.json — copy and update version to match the release version
    const pkgJsonSrc = path.join(pkgDir, 'package.json')
    if (fs.existsSync(pkgJsonSrc)) {
        const pkgJson = JSON.parse(fs.readFileSync(pkgJsonSrc, 'utf-8'))
        pkgJson.version = version
        fs.writeFileSync(path.join(destDir, 'package.json'), JSON.stringify(pkgJson, null, 2) + '\n')
    }

    // typings/ (optional)
    const typingsSrc = path.join(pkgDir, 'typings')
    if (fs.existsSync(typingsSrc)) {
        sh.cp('-r', typingsSrc, destDir)
    }

    log.info('done', `${name} → ${destDir}`)
}

log.info('build-web-packages', 'all packages built and copied successfully')
