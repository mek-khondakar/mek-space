using System;
using System.IO;
using System.IO.Compression;
using System.Linq;
using System.Text;

internal static class Tests {
    static int passed;
    static void Check(bool ok,string name) {
        if(!ok) throw new Exception(name);
        Console.WriteLine("PASS "+name); passed++;
    }
    static void Reject(Action f,string name) {
        try { f(); } catch(InvalidDataException) { Check(true,name);return; }
        throw new Exception("Accepted "+name);
    }
    static byte[] Archive(string corrupt) {
        using(var stream=new MemoryStream()) {
            using(var zip=new ZipArchive(stream,ZipArchiveMode.Create,true)) {
                var signed=File.ReadAllBytes("windows/release.json");
                var env=Package.Parse<Envelope>(signed);
                var r=Package.Parse<Release>(Convert.FromBase64String(env.payload));
                if(corrupt=="signature"){
                    env.signature=Convert.ToBase64String(new byte[384]);
                    signed=Package.Json(env);
                }
                using(var entry=zip.CreateEntry("mek-space-main/windows/release.json").Open())
                    entry.Write(signed,0,signed.Length);
                foreach(var item in r.files) {
                    var data=File.ReadAllBytes(item.name);
                    if(corrupt==item.name) data[0]^=1;
                    using(var entry=zip.CreateEntry("mek-space-main/"+item.name).Open())
                        entry.Write(data,0,data.Length);
                }
                zip.CreateEntry("mek-space-main/../untrusted.exe");
            }
            return stream.ToArray();
        }
    }
    static void Main() {
        string root=Path.Combine(Path.GetTempPath(),Guid.NewGuid().ToString("N"));
        Directory.CreateDirectory(root);
        string target=Path.Combine(root,"target"),stage=target+".stage",backup=target+".backup";
        string v=Package.Installed(".").version;
        byte[] zip=Archive("");
        Check(Package.Stage(zip,target,v,null,true)==v,"signed bootstrap");
        Check(!File.Exists(Path.Combine(root,"untrusted.exe")),"unsigned ZIP entry ignored");
        Reject(()=>Package.Stage(Archive("signature"),stage,v,null,true),"invalid signature");
        Reject(()=>Package.Stage(Archive("app.js"),stage,v,null,true),"altered JS");
        Reject(()=>Package.Stage(zip,stage,"1.0.0",null,true),"unexpected version");
        Reject(()=>Package.Stage(zip,stage,v,v,false),"same version");
        Reject(()=>Package.Stage(zip,stage,v,"99.0.0",false),"downgrade");
        Check(!Directory.Exists(stage),"no writes before verification");
        Check(new[]{"../x.js","C:/x.js","a\\b.js","x.exe","CON.js","logos/aux.png","test:stream.js"}.All(n=>!Package.SafePath(n)),"blocked unsafe paths");
        Check(Package.Stage(zip,stage,v,"4.3.0",false)==v,"upgrade permitted");
        File.WriteAllText(Path.Combine(target,"old.txt"),"old");
        try {
            Package.Swap(target,stage,backup,(a,b)=>{if(a==stage) throw new IOException("test");Directory.Move(a,b);});
        } catch(IOException) { }
        Check(File.Exists(Path.Combine(target,"old.txt")) && Directory.Exists(stage),"rollback after swap failure");
        Package.Swap(target,stage,backup,Directory.Move);
        Check(File.Exists(Path.Combine(backup,"old.txt")) && Package.Installed(target).version==v,"side-by-side backup");
        var reg=Package.Parse<Registration>(Package.Json(Host.Config(@"c:\MEK Space")));
        Check(reg.allowed_origins.Length==1 && reg.allowed_origins[0]==Host.Origin(@"C:\MEK Space") &&
              reg.allowed_origins[0]!=Host.Origin(@"C:\Other") && reg.name=="com.mekkhondakar.mekspace","origin binding");
        using(var stream=new MemoryStream()) {
            var data=Package.Json(new Request{action="update",version=v});
            var writer=new BinaryWriter(stream);
            writer.Write(data.Length);writer.Write(data);writer.Flush();stream.Position=0;
            Check(Host.Receive(stream).version==v,"native request");
        }
        using(var stream=new MemoryStream()) {
            Host.Send(stream,new Reply{ok=true,version=v});
            stream.Position=0;var reader=new BinaryReader(stream);
            Check(Package.Parse<Reply>(reader.ReadBytes(reader.ReadInt32())).ok,"native reply");
        }
        Reject(()=>Host.Receive(new MemoryStream(BitConverter.GetBytes(1025))),"oversized request");
        Console.WriteLine(passed+" updater checks passed.");
    }
}
