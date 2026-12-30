using System;
using System.Collections.Generic;
using System.IO;
using System.IO.Compression;
using System.Linq;
using System.Net;
using System.Runtime.Serialization;
using System.Runtime.Serialization.Json;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;

[DataContract] internal class Envelope {
    [DataMember] public string payload;
    [DataMember] public string signature;
}
[DataContract] internal class Entry {
    [DataMember] public string name;
    [DataMember] public string sha256;
}
[DataContract] internal class Release {
    [DataMember] public string format;
    [DataMember] public string version;
    [DataMember] public Entry[] files;
}
[DataContract] internal class OverridePage {
    [DataMember] public string newtab;
}
[DataContract] internal class Manifest {
    [DataMember] public string name;
    [DataMember] public string version;
    [DataMember] public string key;
    [DataMember] public int manifest_version;
    [DataMember] public OverridePage chrome_url_overrides;
}
internal static class Package {
    internal const string Source = "https://codeload.github.com/mek-khondakar/mek-space/zip/refs/heads/main";
    const string Prefix = "mek-space-main/";
    const int MB = 1024 * 1024;
    internal static readonly Encoding Utf8 = new UTF8Encoding(false,true);

    internal static T Parse<T>(byte[] bytes) {
        using (var stream = new MemoryStream(bytes))
            return (T)new DataContractJsonSerializer(typeof(T)).ReadObject(stream);
    }
    internal static byte[] Json<T>(T data) {
        using(var stream = new MemoryStream()) {
            new DataContractJsonSerializer(typeof(T)).WriteObject(stream,data);
            return stream.ToArray();
        }
    }
    internal static void Require(bool ok, string reason) {
        if (!ok) throw new InvalidDataException(reason);
    }
    internal static string Hash(byte[] data) {
        using(var sha = SHA256.Create())
            return BitConverter.ToString(sha.ComputeHash(data)).Replace("-","").ToLowerInvariant();
    }
    internal static Version Number(string value) {
        Require(value != null && Regex.IsMatch(value, @"\A(?:0|[1-9]\d{0,4})(?:\.(?:0|[1-9]\d{0,4})){2,3}\z"), "Invalid version.");
        var v = new Version(value);
        Require(Math.Max(Math.Max(v.Major,v.Minor),Math.Max(v.Build,v.Revision)) <= 65535, "Invalid version.");
        return new Version(v.Major,v.Minor,v.Build,Math.Max(0,v.Revision));
    }
    internal static Manifest Installed(string folder) {
        var path = Path.Combine(folder, "manifest.json");
        Require(File.Exists(path) && new FileInfo(path).Length <= 65536, "Choose the MEK Space folder containing manifest.json.");
        var item = Parse<Manifest>(File.ReadAllBytes(path));
        Require(item != null && item.name == "MEK Space — New Tab" && item.manifest_version == 3 &&
            item.chrome_url_overrides != null && item.chrome_url_overrides.newtab == "index.html" &&
            String.IsNullOrEmpty(item.key) && File.Exists(Path.Combine(folder,"index.html")), "This is not a supported MEK Space installation.");
        Number(item.version);
        return item;
    }
    static byte[] Read(Stream stream, int max) {
        using(var mem = new MemoryStream()) {
            byte[] buf = new byte[65536];
            int n;
            while ((n = stream.Read(buf,0,buf.Length)) > 0) {
                Require(mem.Length + n <= max, "Package exceeds the size limit.");
                mem.Write(buf,0,n);
            }
            return mem.ToArray();
        }
    }
    static byte[] Get(ZipArchive zip, string name, int max) {
        var entry = zip.GetEntry(Prefix + name);
        Require(entry != null && entry.Length <= max, "Missing or oversized file: " + name);
        using(var stream = entry.Open()) return Read(stream,max);
    }
    internal static byte[] Download() {
        ServicePointManager.SecurityProtocol = SecurityProtocolType.Tls12;
        var request = (HttpWebRequest)WebRequest.Create(Source);
        request.UserAgent = "MEK-Space-Updater/1.0";
        request.AllowAutoRedirect = false;
        request.Timeout = 45000;
        request.ReadWriteTimeout = 45000;
        using (var response = (HttpWebResponse)request.GetResponse()) {
            Require(response.StatusCode == HttpStatusCode.OK, "GitHub download failed.");
            using(var s = response.GetResponseStream()) return Read(s,24*MB);
        }
    }
    internal static bool SafePath(string n) {
        return n != null && n.Length < 120 &&
            Regex.IsMatch(n, @"\A(?:(?:assets|fonts|icons|logos)/)?[A-Za-z0-9_-]+\.(?:js|html|css|png|jpg|ttf|txt|json)\z") &&
            !Regex.IsMatch(n, @"(?:^|/)(?:CON|PRN|AUX|NUL|COM[0-9]|LPT[0-9])\.",RegexOptions.IgnoreCase|RegexOptions.CultureInvariant);
    }
    // Only signed runtime entries are materialized. Never extract the repository as a whole.
    internal static string Stage(byte[] archive, string stage, string expected, string current, bool setup) {
        using(var zip = new ZipArchive(new MemoryStream(archive),ZipArchiveMode.Read)) {
            Require(zip.Entries.Count <= 1000, "Too many archive entries.");
            var env = Parse<Envelope>(Get(zip,"windows/release.json",128*1024));
            byte[] payload = Convert.FromBase64String(env.payload);
            using(var rsa = new RSACryptoServiceProvider(new CspParameters(24) { Flags = CspProviderFlags.CreateEphemeralKey })) {
                rsa.PersistKeyInCsp = false;
                rsa.ImportParameters(new RSAParameters { Modulus = Convert.FromBase64String(ReleaseKey.Modulus), Exponent = new byte[]{1,0,1} });
                Require(rsa.VerifyData(payload, "SHA256", Convert.FromBase64String(env.signature)), "Invalid release signature.");
            }
            var r = Parse<Release>(payload);
            Require(r.format == "mek-space-v1" && r.files.Length <= 300 && Number(r.version) >= Number("4.4.0"), "Unsupported release.");
            Require(expected == null || r.version == expected, "Version changed. Check again.");
            if (current != null) Require(setup ? Number(r.version) >= Number(current) : Number(r.version) > Number(current), "Refusing an older or repeated release.");
            var seen = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            int total = 0;
            var verified = new Dictionary<string,byte[]>();
            foreach(var file in r.files) {
                Require(SafePath(file.name) && seen.Add(file.name), "Invalid or duplicate file.");
                var bytes = Get(zip,file.name,8*MB);
                total += bytes.Length;
                Require(total <= 32*MB && Hash(bytes)==file.sha256, "File verification failed: " + file.name);
                verified.Add(file.name,bytes);
            }
            foreach(string name in new[]{"manifest.json","index.html","update.json","background.js","app.js","update.js","i18n.js","style.css"})
                Require(verified.ContainsKey(name),"Incomplete package.");
            Require(!Directory.Exists(stage) && !File.Exists(stage),"Staging folder already exists.");
            Directory.CreateDirectory(stage);
            foreach(var file in verified) {
                string path = Path.Combine(stage,file.Key.Replace('/',Path.DirectorySeparatorChar));
                Directory.CreateDirectory(Path.GetDirectoryName(path));
                using(var output = new FileStream(path,FileMode.CreateNew,FileAccess.Write,FileShare.None)) {
                    output.Write(file.Value,0,file.Value.Length);
                    output.Flush(true);
                }
            }
            Require(Installed(stage).version == r.version && Parse<Release>(verified["update.json"]).version == r.version, "Release versions disagree.");
            return r.version;
        }
    }
    // A sibling rename keeps Chrome's unpacked path stable. Leave the complete original as a backup.
    internal static void Swap(string target, string stage, string backup, Action<string,string> move) {
        bool existing = Directory.Exists(target);
        if (existing) move(target,backup);
        try {
            move(stage,target);
            Installed(target);
        } catch {
            if (Directory.Exists(target) && !Directory.Exists(stage)) Directory.Move(target,stage);
            if (existing && !Directory.Exists(target)) Directory.Move(backup,target);
            throw;
        }
    }
}
