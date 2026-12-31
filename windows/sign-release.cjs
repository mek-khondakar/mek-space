"use strict";
// Run from the repository root. The key must live outside the repository.
const fs = require("node:fs"), path = require("node:path"), crypto = require("node:crypto");
const root = path.resolve(__dirname, "..");
const read = name => fs.readFileSync(path.join(root, name));
const manifest = JSON.parse(read("manifest.json"));
const version = manifest.version;
const display = manifest.version_name;
if (!display || JSON.parse(read("update.json")).version_name !== display ||
    !read("update.js").includes('DISPLAY="' + display + '"')) throw Error("Public release names disagree");
if (JSON.parse(read("update.json")).version !== version ||
    !read("update.js").includes('CURRENT="' + version + '"') ||
    !read("index.html").includes("MEK Space · v" + display))
  throw Error("Align all release versions before signing");
const names = fs.readdirSync(root).filter(name => /\.(js|html|css|png|json)$/.test(name) && !/^package/.test(name));
for (const dir of ["assets", "icons", "logos", "fonts"]) {
  for (const name of fs.readdirSync(path.join(root, dir))) names.push(dir + "/" + name);
}
const files = names.sort().map(name => {
  if (!/^(?:(?:assets|fonts|icons|logos)\/)?[a-zA-Z0-9_-]+\.(?:js|html|css|png|jpg|ttf|txt|json)$/.test(name)) throw Error(name);
  return {name, sha256:crypto.createHash("sha256").update(read(name)).digest("hex")};
});
const bytes = Buffer.from(JSON.stringify({format:"mek-space-v1", version, files}));
const pub = read("windows/public-key.pem");
const modulus = Buffer.from(crypto.createPublicKey(pub).export({format:"jwk"}).n, "base64url");
if (!read("windows/ReleaseKey.cs").includes(modulus.toString("base64"))) throw Error("Key mismatch");
const output = "windows/release.json";
if (process.argv[2] === "--verify") {
  const envelope = JSON.parse(read(output));
  if (envelope.payload !== bytes.toString("base64") ||
      !crypto.verify("sha256", bytes, pub, Buffer.from(envelope.signature, "base64"))) throw Error("Unsigned or changed files");
} else {
  const key = fs.realpathSync(process.argv[2]);
  if (key.startsWith(root + path.sep)) throw Error("Keep the private key outside the repository");
  const signature = crypto.sign("sha256", bytes, fs.readFileSync(key));
  if (!crypto.verify("sha256", bytes, pub, signature)) throw Error("Wrong signing key");
  fs.writeFileSync(path.join(root, output), JSON.stringify({payload:bytes.toString("base64"), signature:signature.toString("base64")}) + "\n");
}
console.log("Verified MEK Space", version, files.length, "runtime files");
