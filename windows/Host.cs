using Microsoft.Win32;
using System;
using System.IO;
using System.Linq;
using System.Text;
using System.Runtime.Serialization;
using System.Threading;
using System.Reflection;
using System.Windows.Forms;

[assembly: AssemblyTitle("MEK Space Updater")]
[assembly: AssemblyProduct("MEK Space Updater")]
[assembly: AssemblyCompany("MD Emran Khondakar")]
[assembly: AssemblyVersion("1.0.0.0")]

[DataContract] internal class Registration {
    [DataMember] public string name = "com.mekkhondakar.mekspace";
    [DataMember] public string description = "MEK Space signed extension updates";
    [DataMember] public string type = "stdio";
    [DataMember] public string path;
    [DataMember] public string[] allowed_origins;
}
[DataContract] internal class Request {
    [DataMember] public string action;
    [DataMember] public string version;
}
[DataContract] internal class Reply {
    [DataMember] public bool ok;
    [DataMember] public string version;
    [DataMember] public string code;
}
internal static class Host {
    internal static readonly string Home = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"MEK Space");
    internal static readonly string DefaultFolder = Path.Combine(Home,"Extension");
    const string HostName = "com.mekkhondakar.mekspace";
    static readonly string ProgramPath = Path.Combine(Home,"MEK Space Updater.exe");
    static readonly string Configuration = Path.Combine(Home,"target.txt");
    static readonly string RegistrationFile = Path.Combine(Home,HostName + ".json");
    static readonly string Journal = Path.Combine(Home,"pending.txt");

    // Chromium GenerateIdForPath uses the UTF-16 Windows path and an uppercase drive letter.
    internal static string Origin(string folder) {
        var normalized = Char.ToUpperInvariant(folder[0]) + folder.Substring(1);
        string digest = Package.Hash(Encoding.Unicode.GetBytes(normalized)).Substring(0,32);
        return "chrome-extension://" + new string(digest.Select(c => (char)('a' + Convert.ToInt32(c.ToString(),16))).ToArray()) + "/";
    }
    internal static Registration Config(string folder) {
        return new Registration { path=ProgramPath, allowed_origins=new[]{Origin(folder)} };
    }
    static void Register(string target) {
        Directory.CreateDirectory(Home);
        string running = Assembly.GetExecutingAssembly().Location;
        if (!String.Equals(running,ProgramPath,StringComparison.OrdinalIgnoreCase)) File.Copy(running,ProgramPath,true);
        File.WriteAllBytes(RegistrationFile,Package.Json(Config(target)));
        File.WriteAllText(Configuration,target,Package.Utf8);
        using(var key = Registry.CurrentUser.CreateSubKey(@"Software\Google\Chrome\NativeMessagingHosts\" + HostName))
            key.SetValue("",RegistrationFile,RegistryValueKind.String);
    }
    internal static string Target() {
        return File.Exists(Configuration) ? File.ReadAllText(Configuration,Package.Utf8) : DefaultFolder;
    }
    static void CheckFolder(string folder) {
        Package.Require(folder.Length < 175 && Path.IsPathRooted(folder) && folder.Length > 3 &&
            folder[1] == ':' && Path.GetFullPath(folder) == folder && new DriveInfo(folder.Substring(0,3)).DriveType == DriveType.Fixed,
            "Choose a short, local folder on a fixed drive.");
        Package.Require(!Home.StartsWith(folder + "\\",StringComparison.OrdinalIgnoreCase) &&
            !String.Equals(folder,Home,StringComparison.OrdinalIgnoreCase) &&
            !Assembly.GetExecutingAssembly().Location.StartsWith(folder+"\\",StringComparison.OrdinalIgnoreCase),
            "Run the installer outside the extension folder.");
        for(var dir = new DirectoryInfo(folder); dir != null; dir = dir.Parent)
            if(dir.Exists) Package.Require((dir.Attributes & FileAttributes.ReparsePoint)==0,"Linked folders are not supported.");
        if(Directory.Exists(folder)) {
            Package.Installed(folder);
            foreach(string dir in Directory.GetDirectories(folder)) {
                string name = Path.GetFileName(dir);
                Package.Require(new[]{"assets","fonts","icons","logos","tests","docs","windows","_metadata"}.Contains(name),
                    "Use a dedicated MEK Space folder, not a source checkout or shared directory.");
            }
        } else Package.Require(folder == DefaultFolder, "The original folder is missing. Restore its backup first.");
    }
    // Restore an interrupted directory swap before the next operation.
    static void Recover() {
        if(!File.Exists(Journal)) return;
        string[] rows = File.ReadAllLines(Journal);
        if(rows.Length != 2) return;
        string folder = rows[0], backup = rows[1];
        Guid id;
        string prefix = folder+".mek-backup-";
        Package.Require(backup.StartsWith(prefix,StringComparison.Ordinal) && Guid.TryParseExact(backup.Substring(prefix.Length),"N",out id),"Invalid recovery record.");
        if(!Directory.Exists(folder) && Directory.Exists(backup)) {
            Package.Installed(backup);
            Directory.Move(backup,folder);
        }
        File.WriteAllText(Journal,"");
    }
    internal static string Install(string folder, string expected, bool setup, Action<string> status) {
        Recover();
        CheckFolder(folder);
        bool exists = Directory.Exists(folder);
        Package.Require(setup || exists,"Run setup again.");
        string current = exists ? Package.Installed(folder).version : null;
        if(!setup && current == expected) return current; // retry a completed swap if Chrome did not reload
        status("Downloading the release from GitHub…");
        var bytes = Package.Download();
        status("Checking the signature and verifying files…");
        string id = Guid.NewGuid().ToString("N");
        string stage = folder+".mek-stage-"+id, backup = folder+".mek-backup-"+id;
        var version = Package.Stage(bytes,stage,expected,current,setup);
        status("Installing verified files…");
        Directory.CreateDirectory(Home);
        File.WriteAllLines(Journal,new[]{folder,backup},Package.Utf8);
        Package.Swap(folder,stage,backup,Directory.Move);
        File.WriteAllText(Journal,"");
        if(setup) Register(folder);
        return version;
    }
    internal static Request Receive(Stream input) {
        using(var reader = new BinaryReader(input,Package.Utf8,true)) {
            int size=reader.ReadInt32();
            Package.Require(size>0 && size<=1024,"Invalid request length.");
            var bytes=reader.ReadBytes(size);
            Package.Require(bytes.Length==size,"Truncated message.");
            var req = Package.Parse<Request>(bytes);
            Package.Require(req.action=="status" || req.action=="update","Unsupported action.");
            if(req.action=="update") Package.Number(req.version);
            return req;
        }
    }
    internal static void Send(Stream output, Reply reply) {
        using(var writer = new BinaryWriter(output,Package.Utf8,true)) {
            byte[] bytes=Package.Json(reply);
            writer.Write(bytes.Length);
            writer.Write(bytes);
            writer.Flush();
        }
    }
    static Reply Run(string origin) {
        var reply = new Reply {code="setup"};
        try {
            string folder=Target();
            Package.Require(File.Exists(Configuration) && origin==Origin(folder),"Unregistered extension.");
            var req=Receive(Console.OpenStandardInput());
            Recover();
            CheckFolder(folder);
            reply.code="install";
            reply.version = req.action=="status" ? Package.Installed(folder).version : Install(folder,req.version,false,s=>{});
            reply.ok=true;
            reply.code="ok";
        } catch(System.Net.WebException) { reply.code="network"; }
          catch(InvalidDataException) { reply.code="verify"; }
          catch(UnauthorizedAccessException) { reply.code="locked"; }
          catch(IOException) { reply.code="locked"; }
          catch(Exception) { reply.code="failed"; }
        return reply;
    }
    [STAThread] static void Main(string[] args) {
        using (var gate = new Mutex(false,@"Local\MEKSpaceUpdateLock")) {
            bool owned;
            try { owned=gate.WaitOne(0); } catch(AbandonedMutexException) { owned=true; }
            try {
                if(args.Length>0) {
                    if(args[0].StartsWith("chrome-extension://",StringComparison.Ordinal)) {
                        try { Send(Console.OpenStandardOutput(),owned ? Run(args[0]) : new Reply{code="busy"}); }
                        catch(IOException) { }
                    }
                    return;
                }
                Application.EnableVisualStyles();
                Application.SetCompatibleTextRenderingDefault(false);
                if(!owned) { MessageBox.Show("An update is already running.","MEK Space"); return; }
                try { Recover(); Application.Run(new Setup()); }
                catch(Exception ex) { MessageBox.Show(ex.Message,"MEK Space setup"); }
            } finally { if(owned) gate.ReleaseMutex(); }
        }
    }
}
