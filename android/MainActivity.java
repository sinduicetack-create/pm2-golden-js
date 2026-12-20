
package tw.pm2golden.personal;

import android.app.Activity;
import android.content.Intent;
import android.content.res.AssetFileDescriptor;
import android.content.res.AssetManager;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.*;
import android.widget.Toast;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;
import java.util.regex.*;

public final class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private static final String START = "https://" + HOST + "/index.html";
    private static final int IMPORT = 81, EXPORT = 82;
    private static final int SAVE_LIMIT = 2 * 1024 * 1024;
    private static final Pattern SAFE = Pattern.compile("/media/(?:index\\.json|@NE/\\d{1,7}-\\d{1,7}|(?:[A-Z0-9_]+/){1,3}[A-Z0-9_]+\\.(?:DAT|WAV|BMP))");
    private static final Pattern RANGE = Pattern.compile("bytes=(\\d*)-(\\d*)");
    private WebView web;
    private ValueCallback<Uri[]> choosing;
    private byte[] pendingSave;

    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        web = new WebView(this);
        setContentView(web);
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setMediaPlaybackRequiresUserGesture(true);
        settings.setBlockNetworkLoads(true);
        web.addJavascriptInterface(new SaveBridge(), "AndroidSave");
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) { return true; }
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                final Uri u = request.getUrl();
                if (!"https".equals(u.getScheme()) || !HOST.equals(u.getEncodedAuthority())) return empty(403,"Forbidden");
                final String path = u.getPath();
                if (!"/index.html".equals(path) && (path==null || !SAFE.matcher(path).matches())) return empty(404,"Not Found");
                if (!"GET".equals(request.getMethod())) return empty(405,"Method Not Allowed");
                try { return asset(path,request.getRequestHeaders()); }
                catch (IOException unavailable) { return empty(404,"Not Found"); }
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView w, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (choosing!=null) choosing.onReceiveValue(null);
                choosing=callback;
                Intent intent=new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
                try { startActivityForResult(intent,IMPORT); }
                catch (RuntimeException e) { choosing.onReceiveValue(null); choosing=null; message("無法開啟存檔選擇器"); }
                return true;
            }
        });
        web.loadUrl(START);
    }
    private static WebResourceResponse empty(int status,String reason){
        return new WebResourceResponse("text/plain","UTF-8",status,reason,new HashMap<>(),new ByteArrayInputStream(new byte[0]));
    }
    private WebResourceResponse asset(String path, Map<String,String> request) throws IOException {
        String name=path.substring(1);
        String mime=path.endsWith(".WAV")?"audio/wav":path.endsWith(".json")?"application/json":
            path.endsWith(".html")?"text/html":path.endsWith(".BMP")?"image/bmp":"application/octet-stream";
        String encoding=path.endsWith(".html")||path.endsWith(".json")?"UTF-8":null;
        Map<String,String> headers=new HashMap<>();
        headers.put("X-Content-Type-Options","nosniff");
        headers.put("Cache-Control","no-store");
        if (path.endsWith(".html")) {
            headers.put("Content-Security-Policy","default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src 'self' blob: data:; media-src 'self' blob:; connect-src 'self'; base-uri 'none'; form-action 'none'");
        }
        if (!path.endsWith(".WAV")) return new WebResourceResponse(mime,encoding,200,"OK",headers,getAssets().open(name,AssetManager.ACCESS_STREAMING));
        String range=null;
        for (Map.Entry<String,String> e:request.entrySet()) if ("Range".equalsIgnoreCase(e.getKey())) range=e.getValue();
        try (AssetFileDescriptor file=getAssets().openFd(name)) {
            long size=file.getLength(), first=0, last=size-1;
            if (range!=null) {
                Matcher match=RANGE.matcher(range);
                if (!match.matches()||(match.group(1).isEmpty()&&match.group(2).isEmpty())) return unsatisfied(size);
                try {
                    if (match.group(1).isEmpty()) first=Math.max(0,size-Long.parseLong(match.group(2)));
                    else {
                        first=Long.parseLong(match.group(1));
                        if (!match.group(2).isEmpty()) last=Math.min(last,Long.parseLong(match.group(2)));
                    }
                } catch (NumberFormatException e){return unsatisfied(size);}
                if(first>=size||last<first)return unsatisfied(size);
                headers.put("Content-Range","bytes "+first+"-"+last+"/"+size);
            }
            headers.put("Accept-Ranges","bytes");
            headers.put("Content-Length",Long.toString(last-first+1));
            InputStream in=getAssets().open(name,AssetManager.ACCESS_RANDOM);
            for(long at=0;at<first;){
                long step=in.skip(first-at);
                if(step<=0){if(in.read()<0){in.close();throw new EOFException();}step=1;}
                at+=step;
            }
            return new WebResourceResponse(mime,null,range==null?200:206,range==null?"OK":"Partial Content",headers,new Bounded(in,last-first+1));
        }
    }
    private static WebResourceResponse unsatisfied(long size) {
        Map<String,String> headers=new HashMap<>();headers.put("Content-Range","bytes */"+size);
        return new WebResourceResponse("text/plain","UTF-8",416,"Range Not Satisfiable",headers,new ByteArrayInputStream(new byte[0]));
    }
    private static final class Bounded extends FilterInputStream {
        long left;
        Bounded(InputStream in,long count){super(in);left=count;}
        @Override public int read() throws IOException{if(left==0)return -1;int b=super.read();if(b>=0)left--;return b;}
        @Override public int read(byte[] b,int o,int n) throws IOException{
            if(n==0)return 0;if(left==0)return -1;int r=super.read(b,o,(int)Math.min(n,left));if(r>0)left-=r;return r;
        }
        @Override public long skip(long n) throws IOException{long skipped=super.skip(Math.min(left,n));left-=skipped;return skipped;}
        @Override public int available() throws IOException{return (int)Math.min(left,super.available());}
    }
    public final class SaveBridge {
        @JavascriptInterface public void exportSave(String json) {
            if(json==null||json.length()>SAVE_LIMIT)return;
            byte[] bytes=json.getBytes(StandardCharsets.UTF_8);
            if(bytes.length>SAVE_LIMIT)return;
            runOnUiThread(()->{
                if(pendingSave!=null||!START.equals(web.getUrl()))return;
                pendingSave=bytes;
                Intent intent=new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                    .setType("application/json").putExtra(Intent.EXTRA_TITLE,"PM2-save.json");
                try{startActivityForResult(intent,EXPORT);}
                catch(RuntimeException e){pendingSave=null;message("無法開啟存檔匯出");}
            });
        }
    }
    @Override protected void onActivityResult(int code,int result,Intent data) {
        super.onActivityResult(code,result,data);
        Uri dest=result==RESULT_OK&&data!=null?data.getData():null;
        if(code==IMPORT&&choosing!=null){
            choosing.onReceiveValue(dest!=null&&"content".equals(dest.getScheme())?new Uri[]{dest}:null);
            choosing=null;
        }else if(code==EXPORT){
            byte[] bytes=pendingSave;pendingSave=null;
            if(bytes==null||dest==null||!"content".equals(dest.getScheme()))return;
            new Thread(()->{
                try(OutputStream out=getContentResolver().openOutputStream(dest,"wt")){
                    if(out==null)throw new IOException();
                    out.write(bytes);runOnUiThread(()->message("已匯出存檔"));
                }catch(IOException e){runOnUiThread(()->message("無法寫入存檔"));}
            }).start();
        }
    }
    private void message(String text){Toast.makeText(this,text,Toast.LENGTH_SHORT).show();}
    @Override protected void onPause(){super.onPause();if(web!=null)web.onPause();}
    @Override protected void onResume(){super.onResume();if(web!=null)web.onResume();}
    @Override protected void onDestroy(){if(web!=null){web.removeJavascriptInterface("AndroidSave");web.destroy();}super.onDestroy();}
}
