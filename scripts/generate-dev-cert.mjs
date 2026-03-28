import fs from "fs";
import path from "path";
import selfsigned from "selfsigned";

const rootDir = process.cwd();
const certDir = path.join(rootDir, "securecomm-api", "certs");
const keyPath = path.join(certDir, "localhost-key.pem");
const certPath = path.join(certDir, "localhost-cert.pem");
const force = process.argv.includes("--force");

if (!fs.existsSync(certDir)) {
  fs.mkdirSync(certDir, { recursive: true });
}

if (!force && fs.existsSync(keyPath) && fs.existsSync(certPath)) {
  console.log("TLS dev certificate already exists.");
  console.log(`Key:  ${keyPath}`);
  console.log(`Cert: ${certPath}`);
  process.exit(0);
}

const attrs = [{ name: "commonName", value: "localhost" }];
const extensions = [
  {
    name: "subjectAltName",
    altNames: [
      { type: 2, value: "localhost" },
      { type: 7, ip: "127.0.0.1" },
    ],
  },
];

const pems = await selfsigned.generate(attrs, {
  algorithm: "sha256",
  days: 365,
  keySize: 2048,
  extensions,
});

fs.writeFileSync(keyPath, pems.private, "utf8");
fs.writeFileSync(certPath, pems.cert, "utf8");

console.log("Generated local TLS development certificate.");
console.log(`Key:  ${keyPath}`);
console.log(`Cert: ${certPath}`);
