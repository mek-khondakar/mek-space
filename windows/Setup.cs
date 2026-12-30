using System;
using System.Drawing;
using System.IO;
using System.Threading.Tasks;
using System.Windows.Forms;

internal sealed class Setup : Form {
    readonly Color muted = Color.FromArgb(183,199,226);
    readonly TextBox folder = new TextBox();
    readonly Label status = new Label();
    readonly Button browse = new Button(), install = new Button(), copy = new Button();
    bool busy, done;

    void Caption(string text,int y,int height,float size,Color color,bool bold=false) {
        Controls.Add(new Label {Text=text,Left=30,Top=y,Width=510,Height=height,
            Font=new Font("Segoe UI",size,bold?FontStyle.Bold:FontStyle.Regular), ForeColor=color});
    }
    void ButtonStyle(Button b,string label,int x,int y,int w,bool primary) {
        b.SetBounds(x,y,w,38);
        b.Text=label;
        b.FlatStyle=FlatStyle.Flat;
        b.FlatAppearance.BorderSize=0;
        b.BackColor=primary ? Color.FromArgb(110,230,212) : Color.FromArgb(48,65,96);
        b.ForeColor=primary ? BackColor : Color.White;
        b.Cursor=Cursors.Hand;
        Controls.Add(b);
    }
    public Setup() {
        Text="MEK Space Updater";
        Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        Font=new Font("Segoe UI",10);
        AutoScaleMode=AutoScaleMode.Dpi;
        AutoScaleDimensions=new SizeF(96,96);
        BackColor=Color.FromArgb(15,24,45);
        ForeColor=Color.White;
        ClientSize=new Size(572,476);
        StartPosition=FormStartPosition.CenterScreen;
        FormBorderStyle=FormBorderStyle.FixedDialog;
        MaximizeBox=false;
        Caption("MEK SPACE     /     WINDOWS 10 + 11",26,24,9,Color.Turquoise,true);
        Caption("Set up one-click updates",56,49,21,Color.White,true);
        Caption("Already using MEK Space? Choose the exact folder loaded in Chrome. Export your dashboard backup first. For a new install, keep the default path.",113,70,10,muted);
        Caption("EXTENSION FOLDER",191,25,9,muted,true);
        folder.SetBounds(30,224,402,30);
        folder.Text=Host.Target();
        folder.ReadOnly=true;
        Controls.Add(folder);
        ButtonStyle(browse,"Browse…",442,217,99,false);
        browse.Click+=(s,e)=>{
            using(var dialog = new FolderBrowserDialog { Description="Select the dedicated MEK Space folder containing manifest.json", ShowNewFolderButton=false }) {
                if(dialog.ShowDialog()==DialogResult.OK) folder.Text=dialog.SelectedPath;
            }
        };
        status.SetBounds(30,275,512,117);
        status.ForeColor=muted;
        status.Text="Setup downloads a verified copy from GitHub and registers a helper for your Windows account. The current folder, if present, will be kept alongside it as a backup. Only extension files go into the new folder.";
        Controls.Add(status);
        ButtonStyle(copy,"Copy path",30,406,125,false);
        copy.Click+=(s,e)=>{try { Clipboard.SetText(folder.Text); } catch { folder.SelectAll();folder.Focus(); }};
        ButtonStyle(install,"Install updater",365,406,176,true);
        install.Click+=Install;
        FormClosing+=(s,e)=>{ if(busy && e.CloseReason==CloseReason.UserClosing) e.Cancel=true; };
    }
    async void Install(object sender,EventArgs e) {
        if(done) { Close(); return; }
        string target=folder.Text;
        bool existing=Directory.Exists(target);
        busy=true;
        browse.Enabled=install.Enabled=false;
        try {
            var progress=new Progress<string>(message=>{if(busy)status.Text=message;});
            string version=await Task.Run(()=>Host.Install(target,null,true,((IProgress<string>)progress).Report));
            done=true;
            status.ForeColor=Color.Turquoise;
            status.Text="Installed MEK Space v"+version+". Open chrome://extensions/ and "+
                (existing ? "click Reload on MEK Space. If it is not loaded, use Developer mode → Load unpacked and select the folder above." :
                "enable Developer mode. Click Load unpacked and select the folder above using Copy path.")+
                " Then open Settings → Software updates → Connect updater in MEK Space.";
            install.Text="Finish";
        } catch(Exception ex) {
            status.ForeColor=Color.LightSalmon;
            status.Text="Setup could not finish. "+ex.Message+" Check your folder and connection, then try again.";
            browse.Enabled=true;
            install.Text="Try again";
        } finally { busy=false; install.Enabled=true; }
    }
}
