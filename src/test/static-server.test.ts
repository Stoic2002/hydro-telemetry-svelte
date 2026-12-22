import { spawn, type ChildProcess } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { get, type IncomingHttpHeaders } from 'node:http';
import { createServer, type AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { brotliDecompressSync, gunzipSync } from 'node:zlib';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

/**
 * `deploy/static-server.ts` memakai API Bun, sedangkan vitest berjalan di Node,
 * jadi yang diuji proses sungguhannya. `node:http` dipakai karena `fetch`
 * membongkar kompresi diam-diam.
 */

const SCRIPT = 'export const isi = 1;\n'.repeat(200);

let server: ChildProcess;
let rootDir: string;
let port: number;

function request(pathname: string, encoding = 'gzip, deflate, br') {
	return new Promise<{ status?: number; headers: IncomingHttpHeaders; body: Buffer }>(
		(resolve, reject) => {
			get(
				{ host: '127.0.0.1', port, path: pathname, headers: { 'accept-encoding': encoding } },
				(response) => {
					const chunks: Buffer[] = [];
					response.on('data', (chunk: Buffer) => chunks.push(chunk));
					response.on('end', () =>
						resolve({
							status: response.statusCode,
							headers: response.headers,
							body: Buffer.concat(chunks)
						})
					);
				}
			).on('error', reject);
		}
	);
}

function freePort(): Promise<number> {
	return new Promise((resolve) => {
		const probe = createServer().listen(0, '127.0.0.1', () => {
			const { port: free } = probe.address() as AddressInfo;
			probe.close(() => resolve(free));
		});
	});
}

beforeAll(async () => {
	rootDir = await mkdtemp(path.join(tmpdir(), 'static-server-'));
	await mkdir(path.join(rootDir, '_app/immutable'), { recursive: true });
	await writeFile(path.join(rootDir, 'index.html'), '<!doctype html><title>SPA</title>');
	await writeFile(path.join(rootDir, '_app/version.json'), '{"version":"1"}');
	await writeFile(path.join(rootDir, '_app/immutable/a.js'), SCRIPT);
	await writeFile(path.join(rootDir, '_app/immutable/a.avif'), Buffer.alloc(4096));

	port = await freePort();
	server = spawn('bun', ['deploy/static-server.ts', '--dir', rootDir, '--port', String(port)]);
	await new Promise<void>((resolve, reject) => {
		server.stdout?.once('data', () => resolve());
		server.once('error', reject);
		server.once('exit', (code) => reject(new Error(`Server berhenti dengan kode ${code}`)));
	});
}, 20_000);

afterAll(async () => {
	server?.kill();
	await rm(rootDir, { recursive: true, force: true });
});

describe('static-server', () => {
	it('mengompresi berkas teks sesuai yang diterima browser', async () => {
		const brotli = await request('/_app/immutable/a.js');
		expect(brotli.headers['content-encoding']).toBe('br');
		expect(brotli.headers.vary).toBe('Accept-Encoding');
		expect(brotli.headers['cache-control']).toContain('immutable');
		expect(brotliDecompressSync(brotli.body).toString()).toBe(SCRIPT);

		const gzip = await request('/_app/immutable/a.js', 'gzip, br;q=0');
		expect(gzip.headers['content-encoding']).toBe('gzip');
		expect(gunzipSync(gzip.body).toString()).toBe(SCRIPT);

		const plain = await request('/_app/immutable/a.js', 'identity');
		expect(plain.headers['content-encoding']).toBeUndefined();
		expect(plain.body.toString()).toBe(SCRIPT);
	});

	it('tidak mengompresi ulang gambar', async () => {
		const image = await request('/_app/immutable/a.avif');
		expect(image.headers['content-encoding']).toBeUndefined();
		expect(image.body).toHaveLength(4096);
	});

	it('berkas yang dibangun ulang tidak disajikan dari salinan lama', async () => {
		const file = path.join(rootDir, '_app/immutable/b.js');
		await writeFile(file, SCRIPT);
		await request('/_app/immutable/b.js');
		await writeFile(file, `${SCRIPT}// baru`);
		const response = await request('/_app/immutable/b.js');
		expect(brotliDecompressSync(response.body).toString()).toBe(`${SCRIPT}// baru`);
	});

	it('aset build yang hilang 404 tanpa cache, rute aplikasi tetap index.html', async () => {
		const missing = await request('/_app/immutable/hilang.js');
		expect(missing.status).toBe(404);
		expect(missing.headers['cache-control']).toBe('no-store');

		const route = await request('/dashboard/overview');
		expect(route.status).toBe(200);
		expect(route.headers['content-type']).toContain('text/html');
	});

	it('penanda versi rilis tidak di-cache', async () => {
		const version = await request('/_app/version.json');
		expect(version.headers['cache-control']).toContain('no-store');
	});
});
